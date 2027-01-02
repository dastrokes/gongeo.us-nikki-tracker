import manifest from '~~/shared/data/makeupStudio.json'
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
  type StudioSlot,
} from '~~/shared/utils/makeupStudioAssets'
import type { LocationQuery } from 'vue-router'

export function studioSetLabel(label: string, locale: string) {
  return locale.startsWith('en') ? label.replace(/: Makeup$/, '') : label
}

export const studioSetIds = manifest.sets
export const studioTones = manifest.tones
// The first hairstyle is the default. Names are h1, h2, … and never reused.
export const studioHairs = manifest.hairs
// The first color is the hairstyles' own. Share links hold the position in this
// list, so new colors go at the end.
export const studioHairColors = [
  { id: 'pink', swatch: '#e498a8' },
  ...manifest.hairColors,
]
const defaultHairColor = studioHairColors[0]!.id
export const isStudioHairColor = (id: unknown): id is string =>
  studioHairColors.some((color) => color.id === id)
// Shares the names other colors already have.
const newColorNames = [
  'black',
  'dark_brown',
  'light_brown',
  'blonde',
  'silver',
  'orange',
  'navy',
]
export const studioHairColorName =
  (t: (key: string) => string) => (id: string) =>
    t((newColorNames.includes(id) ? 'studio.hair_colors.' : 'color.') + id)
const defaultHair = studioHairs[0]!.id
const hairItemOf = (id: string) =>
  studioHairs.find((hair) => hair.id === id)!.item
export const isStudioHair = (id: unknown): id is string =>
  studioHairs.some((hair) => hair.id === id)
const bounds: Record<string, number[]> = manifest.layers
function rectOf(key: string) {
  const values = bounds[key]
  if (!values || values.length !== 4) throw new Error('Invalid layer: ' + key)
  return values as [number, number, number, number]
}

const effects: Record<
  string,
  { rect: number[]; light: boolean; hover: boolean }
> = manifest.effects

function availableSlot(id: number, type?: string) {
  return studioSlots.find(
    (slot) => slot === type && studioLayerPath(slot, id, '01', true) in bounds
  )
}
export type StudioPieces = Record<StudioSlot, number>
export type StudioLook = {
  pieces: StudioPieces
  hair: string
  hairColor: string
  tone: string
  frame: (typeof studioFrames)[number]
}
export const naturalPieces = (): StudioPieces => ({
  baseMakeup: 0,
  eyebrows: 0,
  eyelashes: 0,
  contactLenses: 0,
  lips: 0,
})

export const studioToneItems: Record<string, number> = {
  '01': 1020860042,
  '04': 1023860042,
  '03': 1022860042,
  '02': 1021860042,
}

export function lookbookStudioLook(
  ids: number[],
  index: CatalogLocalIndex
): StudioLook | null {
  const pieces = naturalPieces()
  const apply = (id: number) => {
    const slot = availableSlot(id, index.makeupById.get(id)?.type)
    if (slot) pieces[slot] = id
  }
  // Individual pieces override any set included in the code.
  for (const id of ids) index.makeupItemsById.get(id)?.forEach(apply)
  ids.forEach(apply)
  if (!Object.values(pieces).some(Boolean)) return null
  return {
    pieces,
    frame: 'face',
    tone:
      studioTones.find((tone) => ids.includes(studioToneItems[tone]!)) ?? '01',
    hair:
      studioHairs.find((hair) => ids.includes(hair.item))?.id ?? defaultHair,
    hairColor: defaultHairColor,
  }
}

export function makeupStudioLink(id: number, index: CatalogLocalIndex | null) {
  const path = '/vanity'
  if (studioSetIds.includes(id)) return { path, query: { set: id } }
  const slot = availableSlot(id, index?.makeupById.get(id)?.type)
  if (slot) return { path, query: { [slot]: id } }
  return null
}

export function studioCatalog(index: CatalogLocalIndex) {
  const sets = new Map<number, StudioPieces>()
  const items = new Map<number, StudioSlot>()
  for (const { id, type } of index.makeups) {
    const slot = availableSlot(id, type)
    if (slot) items.set(id, slot)
  }
  if (!items.size) throw new Error('No matching makeup items')
  for (const id of studioSetIds) {
    const pieces = naturalPieces()
    for (const piece of index.makeupItemsById.get(id) ?? []) {
      const slot = items.get(piece)
      if (slot) pieces[slot] = piece
    }
    if (!studioSlots.every((slot) => pieces[slot])) continue
    sets.set(id, pieces)
  }
  const idsFor = (slot: StudioSlot | 'fullMakeup') =>
    slot === 'fullMakeup'
      ? Array.from(sets.keys())
      : Array.from(items.keys()).filter((id) => items.get(id) === slot)
  const match = (pieces: StudioPieces) =>
    Array.from(sets).find(([, set]) =>
      studioSlots.every((slot) => set[slot] === pieces[slot])
    )?.[0]
  const parse = (input: LocationQuery) => {
    const decoded = decodeLook(input.look)
    const q = decoded ?? input
    const requested = typeof q.set === 'string' ? Number(q.set) : NaN
    const mixed = studioSlots.some((slot) => slot in q)
    const pieces = {
      ...(mixed ? naturalPieces() : (sets.get(requested) ?? naturalPieces())),
    }
    let invalid =
      ('look' in input && !decoded) || ('set' in q && !sets.has(requested))
    for (const slot of studioSlots) {
      if (!(slot in q)) continue
      const id = Number(q[slot])
      if (
        typeof q[slot] === 'string' &&
        (q[slot] === '0' || items.get(id) === slot)
      )
        pieces[slot] = id
      else invalid = true
    }
    const look: StudioLook = {
      pieces,
      hair: isStudioHair(q.hair) ? q.hair : defaultHair,
      hairColor: isStudioHairColor(q.hairColor)
        ? q.hairColor
        : defaultHairColor,
      tone:
        typeof q.tone === 'string' && studioTones.includes(q.tone)
          ? q.tone
          : '01',
      frame: q.frame === 'eyes' || q.frame === 'full' ? q.frame : 'face',
    }
    for (const field of ['hair', 'hairColor', 'tone', 'frame'] as const) {
      if (field in q && q[field] !== look[field]) invalid = true
    }
    return { look, invalid }
  }
  const query = (look: StudioLook) => ({ look: encodeLook(look) })
  return { sets, idsFor, match, parse, query }
}

type Rect = readonly [number, number, number, number]
const placeOnPortrait = (
  [x, y, w, h]: Rect,
  width: number,
  height: number
) => ({
  left: (x * 100) / width + '%',
  top: (y * 100) / height + '%',
  width: (w * 100) / width + '%',
  height: (h * 100) / height + '%',
})

// Particles float in front of everything, the hair included, and look the same on
// every skin tone. Light is stored on black and added to the portrait.
function studioEffects(
  pieces: StudioPieces,
  url: StudioLayerUrl,
  width: number,
  height: number,
  divisor = 1
) {
  return (['baseMakeup', 'contactLenses'] as const).flatMap((slot) => {
    const id = pieces[slot]
    const effect = effects[id]
    if (!effect) return []
    const rect = effect.rect as [number, number, number, number]
    const blend = effect.light ? ('screen' as const) : undefined
    return {
      id,
      still: url(
        studioEffectPath(id, 'still'),
        divisor > 1 ? Math.ceil(rect[2] / divisor) : undefined
      ),
      loop: url(studioEffectPath(id, 'loop.webp')),
      hover: effect.hover ? url(studioEffectPath(id, 'hover.webp')) : undefined,
      rect,
      blend,
      style: {
        ...placeOnPortrait(rect, width, height),
        mixBlendMode: blend,
      },
    }
  })
}

export function studioComposition(
  look: StudioLook,
  url: StudioLayerUrl,
  thumbnail?: StudioSlot
) {
  const { tone, pieces, frame } = look
  const source = (slot: StudioSlot) =>
    studioLayerPath(slot, pieces[slot], tone, !!pieces.baseMakeup)
  const baseKey = studioBasePath(tone)
  const keys = [baseKey]
  if (pieces.baseMakeup) keys.push(source('baseMakeup'))
  if (pieces.lips) keys.push(source('lips'))
  keys.push(source('contactLenses'), source('eyelashes'), source('eyebrows'))
  const hairItem = hairItemOf(look.hair)
  const shadowKey = studioShadowPath(hairItem, tone)
  keys.push(shadowKey, studioHairPath(hairItem, look.hairColor))
  const [, , width, height] = rectOf(baseKey)
  // Thumbnails reuse the main portrait's base and unchanged layers. Whole faces
  // are shown much smaller than close-ups, so request a quarter-size overlay.
  const divisor = thumbnail === 'baseMakeup' ? 4 : 2
  const layers = keys.map((key) => {
    const [x, y, w, h] = rectOf(key)
    const blend = key === shadowKey ? ('multiply' as const) : undefined
    return {
      src: url(
        key,
        thumbnail && key === source(thumbnail)
          ? Math.ceil(w / divisor)
          : undefined
      ),
      slot: studioSlots.find((slot) => pieces[slot] && source(slot) === key),
      rect: [x, y, w, h] as const,
      blend,
      style: {
        ...placeOnPortrait([x, y, w, h], width, height),
        mixBlendMode: blend,
      },
    }
  })
  const lens = source('contactLenses')
  const colors: string[] = []
  for (let i = 2; studioColorPath(lens, i) in bounds; i++)
    colors.push(url(studioColorPath(lens, i)))
  return {
    pieces,
    layers,
    // A lens that changes color by itself: its layer and its further colors.
    lens: {
      id: pieces.contactLenses,
      layer: keys.indexOf(lens),
      colors,
    },
    effects: studioEffects(
      pieces,
      url,
      width,
      height,
      thumbnail ? divisor : undefined
    ),
    frame,
    key: keys.join('|'),
    width,
    height,
  }
}

// A set in the grid is one finished picture of the face under the hair, which is the
// same file for every tile.
export function studioSetThumbnail(
  look: StudioLook,
  set: number,
  url: StudioLayerUrl
): ReturnType<typeof studioComposition> {
  const scene = studioComposition(look, url)
  const item = hairItemOf(look.hair)
  const keys = [
    studioSetPath(set, look.tone),
    studioShadowPath(item, look.tone),
    studioHairPath(item, look.hairColor),
  ]
  const face = {
    src: url(keys[0]!),
    slot: undefined,
    rect: studioSetRect,
    blend: undefined,
    style: {
      ...placeOnPortrait(studioSetRect, scene.width, scene.height),
      mixBlendMode: undefined,
    },
  }
  const hair = scene.layers.slice(-2).map((layer, i) => ({
    ...layer,
    // As sharp as the face under it.
    src: url(
      keys[i + 1]!,
      Math.ceil((layer.rect[2] * studioSetSize) / studioSetRect[2])
    ),
  }))
  return {
    ...scene,
    key: keys.join('|'),
    layers: [face, ...hair],
    effects: studioEffects(look.pieces, url, scene.width, scene.height, 4),
  }
}

export type StudioLayerUrl = (key: string, width?: number) => string

// Version 2 stores tone, frame, five unsigned item IDs in a stable slot order
// and the hairstyle number. Version 1 links have no hairstyle. Version 3 adds the
// hair color and is only used for dyed hair.
const linkSlots = [
  'baseMakeup',
  'eyebrows',
  'eyelashes',
  'contactLenses',
  'lips',
] as const
export const studioFrames = ['full', 'face', 'eyes'] as const
function encodeLook(look: StudioLook) {
  const color = studioHairColors.findIndex(({ id }) => id === look.hairColor)
  const version = color > 0 ? 3 : 2
  const bytes = new Uint8Array(22 + version)
  bytes.set([version, Number(look.tone), studioFrames.indexOf(look.frame)])
  bytes[23] = Number(look.hair.slice(1))
  if (color > 0) bytes[24] = color
  const view = new DataView(bytes.buffer)
  linkSlots.forEach((slot, i) => view.setUint32(3 + i * 4, look.pieces[slot]))
  return toBase64Url(bytes)
}
function decodeLook(
  value: LocationQuery[string] | undefined
): LocationQuery | undefined {
  if (typeof value !== 'string' || !/^[-_a-zA-Z0-9]{31,34}$/.test(value)) return
  const bytes = fromBase64Url(value)
  const frame = studioFrames[bytes[2]!]
  const version = bytes.length - 22
  if (
    version > 3 ||
    bytes[0] !== version ||
    !frame ||
    toBase64Url(bytes) !== value
  )
    return
  const view = new DataView(bytes.buffer)
  const result: LocationQuery = {
    tone: String(bytes[1]).padStart(2, '0'),
    frame,
  }
  if (version >= 2) result.hair = 'h' + bytes[23]
  // An unknown color opens in pink with a note that something is unavailable.
  if (version === 3)
    result.hairColor = studioHairColors[bytes[24]!]?.id ?? 'unknown'
  linkSlots.forEach((slot, i) => {
    result[slot] = String(view.getUint32(3 + i * 4))
  })
  return result
}

export type StudioPortrait = ReturnType<typeof studioComposition> & {
  images: HTMLImageElement[]
  /** Empty when the lens keeps one color or its other colors failed to load. */
  lensImages: HTMLImageElement[]
  /** When the lens was put on (performance.now()): it starts with its first color. */
  lensSince: number
}

/** The bare portrait in small, as the picture of a hairstyle in a color. */
export function studioHairPicture(
  hair: string,
  look: Pick<StudioLook, 'tone' | 'hairColor'>,
  url: StudioLayerUrl
) {
  const item = hairItemOf(hair)
  const base = studioBasePath(look.tone)
  const shadow = studioShadowPath(item, look.tone)
  const [, , width] = rectOf(base)
  return {
    width,
    layers: [base, shadow, studioHairPath(item, look.hairColor)].map((key) => {
      const rect = rectOf(key)
      return {
        // 160 pixels across the whole portrait
        src: url(key, Math.ceil((rect[2] * 160) / width)),
        rect,
        blend: key === shadow ? ('multiply' as const) : undefined,
      }
    }),
  }
}
export type StudioHairPicture = ReturnType<typeof studioHairPicture>

/** Stacks the layers of a portrait. */
export function drawStudioLayers(
  ctx: CanvasRenderingContext2D,
  { layers }: { layers: { rect: Rect; blend?: GlobalCompositeOperation }[] },
  images: CanvasImageSource[]
) {
  layers.forEach(({ rect, blend }, i) => {
    ctx.globalCompositeOperation = blend ?? 'source-over'
    ctx.drawImage(images[i]!, ...rect)
  })
  ctx.globalCompositeOperation = 'source-over'
}

export async function loadStudioImage(src: string) {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

export async function loadStudioPortrait(
  scene: ReturnType<typeof studioComposition>,
  previous?: StudioPortrait
): Promise<StudioPortrait> {
  const decoded = new Map(
    previous && [
      ...previous.layers.map(
        ({ src }, i) => [src, previous.images[i]!] as const
      ),
      ...previous.lensImages.map(
        (image, i) => [previous.lens.colors[i]!, image] as const
      ),
    ]
  )
  const load = async (src: string) => decoded.get(src) ?? loadStudioImage(src)
  const [images, lensImages] = await Promise.all([
    Promise.all(scene.layers.map(({ src }) => load(src))),
    // The lens simply keeps its first color when another is missing.
    Promise.all(scene.lens.colors.map(load)).catch(() => []),
  ])
  const lensSince =
    previous?.lens.id === scene.lens.id ? previous.lensSince : performance.now()
  return {
    ...scene,
    images,
    lensImages,
    lensSince,
  }
}
