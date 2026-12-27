import manifest from '~~/shared/data/makeupStudio.json'
import {
  studioLayerPath,
  studioSlots,
  type StudioSlot,
} from '~~/shared/utils/makeupStudioAssets'
import type { LocationQuery } from 'vue-router'

export function studioSetLabel(label: string, locale: string) {
  return locale.startsWith('en') ? label.replace(/: Makeup$/, '') : label
}

export const studioSetIds = manifest.sets
export const studioTones = manifest.tones
const bounds: Record<string, number[]> = manifest.layers

function availableSlot(id: number, type?: string) {
  return studioSlots.find(
    (slot) => slot === type && studioLayerPath(slot, id, '01') in bounds
  )
}
export type StudioPieces = Record<StudioSlot, number>
export type StudioLook = {
  pieces: StudioPieces
  tone: string
  frame: 'full' | 'face' | 'eyes'
}
export const naturalPieces = (): StudioPieces => ({
  baseMakeup: 0,
  eyebrows: 0,
  eyelashes: 0,
  contactLenses: 0,
  lips: 0,
})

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
      tone:
        typeof q.tone === 'string' && studioTones.includes(q.tone)
          ? q.tone
          : '01',
      frame: q.frame === 'eyes' || q.frame === 'full' ? q.frame : 'face',
    }
    for (const field of ['tone', 'frame'] as const) {
      if (field in q && q[field] !== look[field]) invalid = true
    }
    return { look, invalid }
  }
  const query = (look: StudioLook) => ({ look: encodeLook(look) })
  return { sets, idsFor, match, parse, query }
}

export function studioComposition(
  look: StudioLook,
  url: StudioLayerUrl,
  thumbnail?: StudioSlot | 'fullMakeup'
) {
  const { tone, pieces, frame } = look
  const rect = (key: string) => {
    const values = bounds[key]
    if (!values || values.length !== 4) throw new Error('Invalid layer: ' + key)
    return values as [number, number, number, number]
  }
  const source = (slot: StudioSlot) => studioLayerPath(slot, pieces[slot], tone)
  const baseKey = 'base/' + tone
  const keys = [baseKey]
  if (pieces.baseMakeup) keys.push(source('baseMakeup'))
  if (pieces.lips) keys.push(source('lips'))
  keys.push(source('contactLenses'), source('eyelashes'), source('eyebrows'))
  const [, , width, height] = rect(baseKey)
  // Reuse the main portrait's base and unchanged layers. Whole faces are
  // shown much smaller than close-ups, so request a quarter-size overlay.
  const divisor =
    thumbnail === 'fullMakeup' || thumbnail === 'baseMakeup' ? 4 : 2
  const layers = keys.map((key) => {
    const [x, y, w, h] = rect(key)
    return {
      src: url(
        key,
        thumbnail &&
          key !== baseKey &&
          (thumbnail === 'fullMakeup' || key === source(thumbnail))
          ? Math.ceil(w / divisor)
          : undefined
      ),
      rect: [x, y, w, h] as const,
      style: {
        left: (x * 100) / width + '%',
        top: (y * 100) / height + '%',
        width: (w * 100) / width + '%',
        height: (h * 100) / height + '%',
      },
    }
  })
  // Frame coordinates belong to the plate, never to a selected skin or piece.
  const view = frame === 'eyes' ? [242, 405, 700, 875] : manifest.views[frame]
  const [left, top, viewWidth, viewHeight] = view as [
    number,
    number,
    number,
    number,
  ]
  return {
    layers,
    key: keys.join('|'),
    width,
    height,
    left,
    top,
    viewWidth,
    viewHeight,
    transform:
      'scale(' +
      width / viewWidth +
      ') translate(' +
      (-left * 100) / width +
      '%,' +
      (-top * 100) / height +
      '%)',
  }
}

export type StudioLayerUrl = (key: string, width?: number) => string

// Version 1 stores tone, frame and five unsigned item IDs in a stable slot order.
const linkSlots = [
  'baseMakeup',
  'eyebrows',
  'eyelashes',
  'contactLenses',
  'lips',
] as const
const frames = ['full', 'face', 'eyes'] as const
function encodeLook(look: StudioLook) {
  const bytes = new Uint8Array(23)
  bytes.set([1, Number(look.tone), frames.indexOf(look.frame)])
  const view = new DataView(bytes.buffer)
  linkSlots.forEach((slot, i) => view.setUint32(3 + i * 4, look.pieces[slot]))
  return toBase64Url(bytes)
}
function decodeLook(
  value: LocationQuery[string] | undefined
): LocationQuery | undefined {
  if (typeof value !== 'string' || !/^[-_a-zA-Z0-9]{31}$/.test(value)) return
  const bytes = fromBase64Url(value)
  const frame = frames[bytes[2]!]
  if (bytes[0] !== 1 || !frame || toBase64Url(bytes) !== value) return
  const view = new DataView(bytes.buffer)
  const result: LocationQuery = {
    tone: String(bytes[1]).padStart(2, '0'),
    frame,
  }
  linkSlots.forEach((slot, i) => {
    result[slot] = String(view.getUint32(3 + i * 4))
  })
  return result
}
