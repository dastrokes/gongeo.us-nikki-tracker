// From the tracker root: node scripts/import-makeup-studio.mjs <renderer>/data/makeup
// Reads the PNG masters and their places without modifying the renderer. split/ there holds
// face makeup, fitted lashes and brows, wide/ the face without hair and every hairstyle
// with its shadow, which reach past the portrait (tools/makeup/split.mjs); lips, lenses and the lashes for a bare face come from the
// hairstyle that hairs.json names for them.
// effects/ holds the animated particles of some pieces (tools/makeup/README.md).
// Also stacks the layers of every complete set, without hair, into one small picture
// for the grid.
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import sharp from 'sharp'
import { decodeCatalogPartPayload } from '../app/utils/catalogCompactFormat.ts'
import {
  studioBasePath,
  studioColorPath,
  studioEffectPath,
  studioHairPath,
  studioLayerPath,
  studioSetPath,
  studioSetRect,
  studioSetSize,
  studioShadowPath,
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
const hairs = hairNames.map((id) => ({
  id,
  item: config.hairs[id].item,
}))
const itemOf = new Map(hairs.map(({ id, item }) => [id, item]))
const split = await read(join(site, 'split', 'layers.json'))
const wide = await read(join(site, 'wide', 'layers.json'))
const { tones } = split
const { colors } = await read(join(site, 'dyes', 'site.json'))
const hairColors = colors.map(({ id, swatch }) => ({ id, swatch }))
const colorIds = ['pink', ...hairColors.map(({ id }) => id)]
if (!tones.includes('01') || !tones.every((t) => /^\d{2}$/.test(t)))
  throw new Error('Invalid skin tones')

const layers = {}
const images = new Map()
const pieces = new Map()
const lensColors = []
async function add(path, folder, key, rect) {
  if (
    !Array.isArray(rect) ||
    rect.length !== 4 ||
    !rect.every(Number.isFinite) ||
    rect[2] <= 0 ||
    rect[3] <= 0
  )
    throw new Error('Invalid layer: ' + key)
  const file = join(site, folder, 'masters', key + '.png')
  if (
    images.has(path) &&
    (!(await readFile(images.get(path))).equals(await readFile(file)) ||
      String(layers[path]) !== String(rect))
  )
    throw new Error('Conflicting layers: ' + path)
  images.set(path, file)
  layers[path] = rect
}
// The catalog item a layer shows. Some are named after the set they belong to.
function resolve(key, raw, slot) {
  if (raw === 'plain') {
    if (slot === 'baseMakeup' || slot === 'lips')
      throw new Error('Unexpected natural layer: ' + key)
    return 0
  }
  const entry = Number(raw)
  const ids =
    types.get(entry) === 'fullMakeup' ? (members[entry] ?? []) : [entry]
  const matches = ids.filter((item) => types.get(item) === slot)
  if (matches.length !== 1)
    throw new Error('Cannot resolve catalog item: ' + key)
  pieces.set(matches[0], slot)
  return matches[0]
}

const splitSlots = { F: 'baseMakeup', M: 'eyebrows' }
const isWide = (key) => /^[BHS][@_]/.test(key)
for (const [key, rect] of [
  ...Object.entries(split.layers).filter(([key]) => !isWide(key)),
  ...Object.entries(wide.layers),
]) {
  const [, code, name, tone] = /^([A-Z]\d?)(?:_(.+?))?(?:@(\d{2}))?$/.exec(key)
  let path
  if (code === 'B') path = studioBasePath(tone)
  else if (code === 'S') path = studioShadowPath(itemOf.get(name), tone)
  else if (code === 'H') {
    const [, hair, color] = /^(h\d+)_(.+)$/.exec(name)
    if (!itemOf.has(hair) || !colorIds.includes(color))
      throw new Error('Unexpected hair: ' + key)
    path = studioHairPath(itemOf.get(hair), color)
  } else if (code === 'J2')
    path = studioLayerPath(
      'eyelashes',
      resolve(key, name, 'eyelashes'),
      '01',
      true
    )
  else if (splitSlots[code] && tones.includes(tone)) {
    const slot = splitSlots[code]
    path = studioLayerPath(slot, resolve(key, name, slot), tone, true)
  } else throw new Error('Unexpected layer: ' + key)
  await add(path, isWide(key) ? 'wide' : 'split', key, rect)
}
const sharedSlots = { J: 'eyelashes', E: 'contactLenses', L: 'lips' }
for (const [code, slot] of Object.entries(sharedSlots)) {
  const hair = config.shared[code]
  const input = await read(join(site, hair, 'layers.json'))
  for (const [key, rect] of Object.entries(input.layers)) {
    if (key[0] !== code) continue
    const match = /^[JEL]_(plain|\d+)(?:_([2-9]))?(?:@(\d{2}))?$/.exec(key)
    if (!match) throw new Error('Invalid layer: ' + key)
    const [, raw, color, tone] = match
    if (color && slot !== 'contactLenses')
      throw new Error('Unexpected color: ' + key)
    if (slot === 'eyelashes' ? tone : !tones.includes(tone))
      throw new Error('Unexpected tone: ' + key)
    const first = studioLayerPath(
      slot,
      resolve(key, raw, slot),
      tone ?? '01',
      false
    )
    if (color) lensColors.push([first, Number(color), String(rect)])
    await add(color ? studioColorPath(first, color) : first, hair, key, rect)
  }
}

// The colors of one lens fade into each other, so they need the same place and no gaps.
for (const [first, color, rect] of lensColors)
  if (
    String(layers[first]) !== rect ||
    !images.has(color > 2 ? studioColorPath(first, color - 1) : first)
  )
    throw new Error('Incomplete lens colors: ' + first)

const required = []
for (const tone of tones) {
  required.push(studioBasePath(tone))
  for (const { item } of hairs) required.push(studioShadowPath(item, tone))
  const all = ['eyebrows', 'eyelashes', 'contactLenses'].map((slot) => [
    0,
    slot,
  ])
  for (const [id, slot] of [...all, ...pieces])
    for (const hasFaceMakeup of [false, true])
      required.push(studioLayerPath(slot, id, tone, hasFaceMakeup))
}
for (const { item } of hairs)
  for (const color of colorIds) required.push(studioHairPath(item, color))
for (const key of required)
  if (!images.has(key)) throw new Error('Missing layer: ' + key)

// Particles that the site lays over the portrait. An animation keeps its own format.
const effects = await read(join(site, 'effects', 'effects.json'))
const effectFiles = []
for (const [id, { hover }] of Object.entries(effects)) {
  if (!['baseMakeup', 'contactLenses'].includes(pieces.get(Number(id))))
    throw new Error('Unexpected effect: ' + id)
  const parts = ['loop.webp', 'still', ...(hover ? ['hover.webp'] : [])]
  for (const part of parts) {
    const name = part === 'still' ? part + '.png' : part
    const path = studioEffectPath(Number(id), part) + name.slice(part.length)
    effectFiles.push([join(site, 'effects', id, name), join(dest, path)])
  }
}

// Item availability is independent of set membership. Offer a set only when
// the catalog supplies exactly one available piece for every slot.
const candidates = new Set([
  ...Object.keys(split.sets).map(Number),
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

for (const [original, file] of effectFiles) {
  await mkdir(dirname(file), { recursive: true })
  await copyFile(original, file)
}

async function makeThumbnail([id, tone]) {
  // The same order as studioComposition.
  const stack = ['baseMakeup', 'lips', 'contactLenses', 'eyelashes', 'eyebrows']
  const paths = stack.map((slot) => {
    const piece = members[id].find((item) => pieces.get(item) === slot)
    return studioLayerPath(slot, piece, tone, true)
  })
  const base = studioBasePath(tone)
  const [baseLeft, baseTop] = layers[base]
  const portrait = await sharp(images.get(base))
    .composite(
      paths.map((path) => {
        const [left, top] = layers[path]
        return {
          input: images.get(path),
          left: left - baseLeft,
          top: top - baseTop,
        }
      })
    )
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const [left, top, width, height] = studioSetRect
  const file = join(dest, studioSetPath(id, tone) + '.png')
  await mkdir(dirname(file), { recursive: true })
  await sharp(portrait.data, { raw: portrait.info })
    .extract({ left: left - baseLeft, top: top - baseTop, width, height })
    .resize(studioSetSize)
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toFile(file)
}
const thumbnails = sets.flatMap((id) => tones.map((tone) => [id, tone]))
const { length: thumbnailCount } = thumbnails
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (thumbnails.length) await makeThumbnail(thumbnails.pop())
  })
)
await writeFile(
  'shared/data/makeupStudio.json',
  JSON.stringify({ sets, tones, hairs, hairColors, layers, effects }) + '\n'
)
console.log(
  `Imported ${images.size} layers for ${pieces.size} pieces, ${sets.length} complete sets and ${hairs.length} hairstyles in ${colorIds.length} colors, ${Object.keys(effects).length} effects, and made ${thumbnailCount} thumbnails.`
)
