// From the tracker root: node scripts/import-makeup-studio.mjs <rendered-site>
// Read the Wardrobe PNG masters and placement data without modifying the renderer.
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { decodeCatalogPartPayload } from '../app/utils/catalogCompactFormat.ts'
import {
  studioLayerPath,
  studioSlots,
} from '../shared/utils/makeupStudioAssets.ts'

const site = process.argv[2]
if (!site) throw new Error('Provide the rendered site directory')
const source = join(site, 'masters')
const dest = 'public/images/makeups'
const read = async (path) => JSON.parse(await readFile(path, 'utf8'))
const { files } = await read('public/catalog/index.json')
const catalog = async (key) =>
  decodeCatalogPartPayload(key, await read(join('public', files[key].path)))
const types = new Map(
  (await catalog('makeups')).map((row) => [row.id, row.type])
)
const members = await catalog('makeupItems')
const input = await read(join(site, 'layers.json'))
const { tones, views } = input
for (const frame of ['full', 'face']) {
  const view = views?.[frame]
  if (
    !view ||
    view.length !== 4 ||
    !view.every(Number.isFinite) ||
    view[2] * 5 !== view[3] * 4
  )
    throw new Error('Invalid view: ' + frame)
}
if (!tones.includes('01') || !tones.every((t) => /^\d{2}$/.test(t)))
  throw new Error('Invalid skin tones')
const slots = {
  F: 'baseMakeup',
  M: 'eyebrows',
  J: 'eyelashes',
  E: 'contactLenses',
  L: 'lips',
}
const layers = {}
const images = new Map()
const pieces = new Map()
for (const [key, rect] of Object.entries(input.layers)) {
  const match = /^(?:B|([FMJEL])_(plain|\d+))(?:@(\d{2}))?$/.exec(key)
  if (
    !match ||
    !Array.isArray(rect) ||
    rect.length !== 4 ||
    !rect.every(Number.isFinite) ||
    rect[2] <= 0 ||
    rect[3] <= 0
  )
    throw new Error('Invalid layer: ' + key)
  const [, code, raw, tone] = match
  const slot = slots[code]
  const tinted = slot !== 'eyebrows' && slot !== 'eyelashes'
  if (tinted ? !tones.includes(tone) : !!tone)
    throw new Error('Unexpected tone: ' + key)
  let id = 0
  if (raw && raw !== 'plain') {
    const entry = Number(raw)
    const ids =
      types.get(entry) === 'fullMakeup' ? (members[entry] ?? []) : [entry]
    const matches = ids.filter((item) => types.get(item) === slot)
    if (matches.length !== 1)
      throw new Error('Cannot resolve catalog item: ' + key)
    id = matches[0]
    pieces.set(id, slot)
  } else if (slot === 'baseMakeup' || slot === 'lips')
    throw new Error('Unexpected natural layer: ' + key)
  const path = slot ? studioLayerPath(slot, id, tone) : 'base/' + tone
  const file = join(source, key + '.png')
  if (
    images.has(path) &&
    (!(await readFile(images.get(path))).equals(await readFile(file)) ||
      String(layers[path]) !== String(rect))
  )
    throw new Error('Conflicting layers: ' + path)
  images.set(path, file)
  layers[path] = rect
}

for (const tone of tones) {
  const required = ['base/' + tone]
  for (const slot of ['eyebrows', 'eyelashes', 'contactLenses'])
    required.push(studioLayerPath(slot, 0, tone))
  for (const [id, slot] of pieces)
    required.push(studioLayerPath(slot, id, tone))
  for (const key of required)
    if (!images.has(key)) throw new Error('Missing layer: ' + key)
}

// Item availability is independent of set membership. Offer a set only when
// the catalog supplies exactly one available piece for every slot.
const candidates = new Set([
  ...Object.keys(input.sets).map(Number),
  ...Object.keys(members).map(Number),
])
const sets = Array.from(candidates).filter(
  (id) =>
    types.get(id) === 'fullMakeup' &&
    studioSlots.every(
      (slot) =>
        members[id]?.filter((piece) => pieces.get(piece) === slot).length === 1
    )
)
for (const [path, original] of images) {
  const file = join(dest, path + '.png')
  await mkdir(dirname(file), { recursive: true })
  await copyFile(original, file)
}
await writeFile(
  'shared/data/makeupStudio.json',
  JSON.stringify({ sets, tones, views, layers }) + '\n'
)
console.log(
  `Imported ${images.size} layers for ${pieces.size} pieces and ${sets.length} complete sets.`
)
