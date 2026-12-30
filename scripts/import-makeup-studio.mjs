// From the tracker root: node scripts/import-makeup-studio.mjs <renderer>/data/makeup
// Read the Wardrobe PNG masters and placement data without modifying the renderer.
// hairs.json there lists the hairstyles and which of them supplies the shared layers;
// each hairstyle has its own folder with masters and layers.json.
// Also stacks the layers of every complete set into one small picture for the grid.
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import sharp from 'sharp'
import { decodeCatalogPartPayload } from '../app/utils/catalogCompactFormat.ts'
import {
  studioBasePath,
  studioColorPath,
  studioHairFolder,
  studioLayerPath,
  studioSetPath,
  studioSetRect,
  studioSlots,
} from '../shared/utils/makeupStudioAssets.ts'

const site = process.argv[2]
if (!site) throw new Error('Provide the rendered site directory')
const dest = 'public/images/makeups'
const read = async (path) => JSON.parse(await readFile(path, 'utf8'))
const { files } = await read('public/catalog/index.json')
const catalog = async (key) =>
  decodeCatalogPartPayload(key, await read(join('public', files[key].path)))
const types = new Map(
  (await catalog('makeups')).map((row) => [row.id, row.type])
)
const members = await catalog('makeupItems')
const config = await read(join(site, 'hairs.json'))
const hairNames = Object.keys(config.hairs).sort(
  (a, b) => (b === config.default) - (a === config.default)
)
if (
  !config.hairs[config.default] ||
  !hairNames.every((name) => /^h[1-9]\d?$/.test(name))
)
  throw new Error('Invalid hairstyles')
// Folder of a hairstyle's own files on the site (hairs.json: folder)
const folderOf = (name) => studioHairFolder({ id: name, ...config.hairs[name] })
const folders = hairNames.map(folderOf)
if (
  new Set(folders).size !== folders.length ||
  !folders.every((name) => /^\d{2}$/.test(name))
)
  throw new Error('Invalid hairstyle folders')
const inputs = new Map()
for (const name of hairNames)
  inputs.set(name, await read(join(site, name, 'layers.json')))
const input = inputs.get(config.default)
const { tones, views } = input
for (const [name, other] of inputs)
  for (const field of ['tones', 'views', 'sets'])
    if (JSON.stringify(other[field]) !== JSON.stringify(input[field]))
      throw new Error('Hairstyles differ in ' + field + ': ' + name)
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
const colors = []
const entries = hairNames.flatMap((name) =>
  Object.entries(inputs.get(name).layers)
    .filter(([key]) => (config.shared[key[0]] ?? name) === name)
    .map(([key, rect]) => [name, key, rect])
)
for (const [hair, key, rect] of entries) {
  const match = /^(?:B|([FMJEL])_(plain|\d+)(?:_([2-9]))?)(?:@(\d{2}))?$/.exec(
    key
  )
  if (
    !match ||
    !Array.isArray(rect) ||
    rect.length !== 4 ||
    !rect.every(Number.isFinite) ||
    rect[2] <= 0 ||
    rect[3] <= 0
  )
    throw new Error('Invalid layer: ' + key)
  const [, code, raw, color, tone] = match
  const slot = slots[code]
  if (color && slot !== 'contactLenses')
    throw new Error('Unexpected color: ' + key)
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
  const first = slot
    ? studioLayerPath(slot, id, tone, folderOf(hair))
    : studioBasePath(folderOf(hair), tone)
  const path = color ? studioColorPath(first, color) : first
  if (color) colors.push([first, Number(color), String(rect)])
  const file = join(site, hair, 'masters', key + '.png')
  if (
    images.has(path) &&
    (!(await readFile(images.get(path))).equals(await readFile(file)) ||
      String(layers[path]) !== String(rect))
  )
    throw new Error('Conflicting layers: ' + path)
  images.set(path, file)
  layers[path] = rect
}

// The colors of one lens fade into each other, so they need the same place and no gaps.
for (const [first, color, rect] of colors)
  if (
    String(layers[first]) !== rect ||
    !images.has(color > 2 ? studioColorPath(first, color - 1) : first)
  )
    throw new Error('Incomplete lens colors: ' + first)

for (const hair of hairNames)
  for (const tone of tones) {
    const required = [studioBasePath(folderOf(hair), tone)]
    for (const slot of ['eyebrows', 'eyelashes', 'contactLenses'])
      required.push(studioLayerPath(slot, 0, tone, folderOf(hair)))
    for (const [id, slot] of pieces)
      required.push(studioLayerPath(slot, id, tone, folderOf(hair)))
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

// 320 pixels cover the largest tile, a third of a phone's width.
const thumbnailSize = 320
async function makeThumbnail([id, tone, folder]) {
  // The same order as studioComposition.
  const stack = ['baseMakeup', 'lips', 'contactLenses', 'eyelashes', 'eyebrows']
  const base = studioBasePath(folder, tone)
  const portrait = await sharp(images.get(base))
    .composite(
      stack.map((slot) => {
        const piece = members[id].find((item) => pieces.get(item) === slot)
        const path = studioLayerPath(slot, piece, tone, folder)
        const [left, top] = layers[path]
        return { input: images.get(path), left, top }
      })
    )
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const [left, top, width, height] = studioSetRect
  const file = join(dest, studioSetPath(id, tone, folder) + '.png')
  await mkdir(dirname(file), { recursive: true })
  await sharp(portrait.data, { raw: portrait.info })
    .extract({ left, top, width, height })
    .resize(thumbnailSize)
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toFile(file)
}
const thumbnails = sets.flatMap((id) =>
  tones.flatMap((tone) => folders.map((folder) => [id, tone, folder]))
)
const { length: thumbnailCount } = thumbnails
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (thumbnails.length) await makeThumbnail(thumbnails.pop())
  })
)
await writeFile(
  'shared/data/makeupStudio.json',
  JSON.stringify({
    sets,
    tones,
    views,
    hairs: hairNames.map((id) => ({ id, ...config.hairs[id] })),
    layers,
  }) + '\n'
)
console.log(
  `Imported ${images.size} layers for ${pieces.size} pieces, ${sets.length} complete sets and ${hairNames.length} hairstyles, and made ${thumbnailCount} thumbnails.`
)
