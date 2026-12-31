import manifest from '~~/shared/data/makeupStudio.json'
import {
  studioBasePath,
  studioColorPath,
  studioHairFolder,
  studioLayerPath,
  studioSetPath,
  studioSetRect,
  studioSlots,
  type StudioSlot,
} from '~~/shared/utils/makeupStudioAssets'
import type { LocationQuery } from 'vue-router'

export function studioSetLabel(label: string, locale: string) {
  return locale.startsWith('en') ? label.replace(/: Makeup$/, '') : label
}

export const studioSetIds = manifest.sets
export const studioTones = manifest.tones
type StudioHair = { id: string; item: number; bangs: boolean; folder?: string }
// The first hairstyle is the default. Names are h1, h2, … and never reused.
const { hairs } = manifest as typeof manifest & {
  hairs?: StudioHair[]
}
// The original portrait predates hairstyle folders and uses unprefixed layer paths.
export const studioHairs: StudioHair[] = hairs ?? [
  { id: 'h2', item: 1020109042, bangs: true },
]
const assetKey = (key: string) => (hairs ? key : key.replace(/^h2\//, ''))
const defaultHair = studioHairs[0]!.id
export const studioFolderOf = (id: string) =>
  studioHairFolder(studioHairs.find((hair) => hair.id === id)!)
export const isStudioHair = (id: unknown): id is string =>
  studioHairs.some((hair) => hair.id === id)
const bounds: Record<string, number[]> = manifest.layers

function availableSlot(id: number, type?: string) {
  return studioSlots.find(
    (slot) =>
      slot === type &&
      assetKey(studioLayerPath(slot, id, '01', studioFolderOf(defaultHair))) in
        bounds
  )
}
export type StudioPieces = Record<StudioSlot, number>
export type StudioLook = {
  pieces: StudioPieces
  hair: string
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

export const studioToneInfo: Record<string, { id: number; color: string }> = {
  '01': { id: 1020860042, color: '#f0d3ca' },
  '04': { id: 1023860042, color: '#f8e4e2' },
  '03': { id: 1022860042, color: '#c08d63' },
  '02': { id: 1021860042, color: '#74503f' },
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
      studioTones.find((tone) => ids.includes(studioToneInfo[tone]!.id)) ??
      '01',
    hair:
      studioHairs.find((hair) => ids.includes(hair.item))?.id ?? defaultHair,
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
      tone:
        typeof q.tone === 'string' && studioTones.includes(q.tone)
          ? q.tone
          : '01',
      frame: q.frame === 'eyes' || q.frame === 'full' ? q.frame : 'face',
    }
    for (const field of ['hair', 'tone', 'frame'] as const) {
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

export function studioComposition(
  look: StudioLook,
  url: StudioLayerUrl,
  thumbnail?: StudioSlot
) {
  const { tone, pieces, frame } = look
  const folder = studioFolderOf(look.hair)
  const rect = (key: string) => {
    const values = bounds[key]
    if (!values || values.length !== 4) throw new Error('Invalid layer: ' + key)
    return values as [number, number, number, number]
  }
  const source = (slot: StudioSlot) =>
    assetKey(studioLayerPath(slot, pieces[slot], tone, folder))
  const baseKey = assetKey(studioBasePath(folder, tone))
  const keys = [baseKey]
  if (pieces.baseMakeup) keys.push(source('baseMakeup'))
  if (pieces.lips) keys.push(source('lips'))
  keys.push(source('contactLenses'), source('eyelashes'), source('eyebrows'))
  const [, , width, height] = rect(baseKey)
  // Thumbnails reuse the main portrait's base and unchanged layers. Whole faces
  // are shown much smaller than close-ups, so request a quarter-size overlay.
  const divisor = thumbnail === 'baseMakeup' ? 4 : 2
  const layers = keys.map((key) => {
    const [x, y, w, h] = rect(key)
    return {
      src: url(
        key,
        thumbnail && key === source(thumbnail)
          ? Math.ceil(w / divisor)
          : undefined
      ),
      slot: studioSlots.find((slot) => pieces[slot] && source(slot) === key),
      rect: [x, y, w, h] as const,
      style: placeOnPortrait([x, y, w, h], width, height),
    }
  })
  const lens = source('contactLenses')
  const colors: string[] = []
  for (let i = 2; studioColorPath(lens, i) in bounds; i++)
    colors.push(url(studioColorPath(lens, i)))
  // Frame coordinates belong to the plate, never to a selected skin or piece.
  const view = frame === 'eyes' ? [242, 405, 700, 875] : manifest.views[frame]
  const [left, top, viewWidth, viewHeight] = view as [
    number,
    number,
    number,
    number,
  ]
  return {
    pieces,
    layers,
    // A lens that changes color by itself: its layer and its further colors.
    lens: {
      id: pieces.contactLenses,
      layer: keys.indexOf(lens),
      colors,
    },
    frame,
    key: keys.join('|'),
    width,
    height,
    left,
    top,
    viewWidth,
    viewHeight,
  }
}

// A set in the grid is one finished picture instead of its layers.
export function studioSetThumbnail(
  look: StudioLook,
  set: number,
  url: StudioLayerUrl
): ReturnType<typeof studioComposition> {
  const scene = studioComposition(look, url)
  const key = studioSetPath(set, look.tone, studioFolderOf(look.hair))
  const layer = {
    src: url(key),
    slot: undefined,
    rect: studioSetRect,
    style: placeOnPortrait(studioSetRect, scene.width, scene.height),
  }
  return { ...scene, key, layers: [layer] }
}

export type StudioLayerUrl = (key: string, width?: number) => string

// Version 2 stores tone, frame, five unsigned item IDs in a stable slot order
// and the hairstyle number. Version 1 links have no hairstyle.
const linkSlots = [
  'baseMakeup',
  'eyebrows',
  'eyelashes',
  'contactLenses',
  'lips',
] as const
export const studioFrames = ['full', 'face', 'eyes'] as const
function encodeLook(look: StudioLook) {
  const bytes = new Uint8Array(24)
  bytes.set([2, Number(look.tone), studioFrames.indexOf(look.frame)])
  bytes[23] = Number(look.hair.slice(1))
  const view = new DataView(bytes.buffer)
  linkSlots.forEach((slot, i) => view.setUint32(3 + i * 4, look.pieces[slot]))
  return toBase64Url(bytes)
}
function decodeLook(
  value: LocationQuery[string] | undefined
): LocationQuery | undefined {
  if (typeof value !== 'string' || !/^[-_a-zA-Z0-9]{31,32}$/.test(value)) return
  const bytes = fromBase64Url(value)
  const frame = studioFrames[bytes[2]!]
  const version = bytes.length - 22
  if (bytes[0] !== version || !frame || toBase64Url(bytes) !== value) return
  const view = new DataView(bytes.buffer)
  const result: LocationQuery = {
    tone: String(bytes[1]).padStart(2, '0'),
    frame,
  }
  if (version === 2) result.hair = 'h' + bytes[23]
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
  const load = async (src: string) => {
    const cached = decoded.get(src)
    if (cached) return cached
    const image = new Image()
    image.src = src
    await image.decode()
    return image
  }
  const [images, lensImages] = await Promise.all([
    Promise.all(scene.layers.map(({ src }) => load(src))),
    // The lens simply keeps its first color when another is missing.
    Promise.all(scene.lens.colors.map(load)).catch(() => []),
  ])
  const lensSince =
    previous?.lens.id === scene.lens.id ? previous.lensSince : performance.now()
  return { ...scene, images, lensImages, lensSince }
}
