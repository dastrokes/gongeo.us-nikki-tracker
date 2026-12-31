// The importer and the preview use the same relative paths, without extensions.
export const studioFolders = {
  baseMakeup: 'face',
  eyebrows: 'brows',
  eyelashes: 'lashes',
  contactLenses: 'lenses',
  lips: 'lips',
} as const

export type StudioSlot = keyof typeof studioFolders
export const studioSlots = Object.keys(studioFolders) as StudioSlot[]

// Lips, lenses and lashes look the same under every hairstyle. Face and brow
// layers hold the strands and shadows over them, so each hairstyle has its own.
const hairSlots: StudioSlot[] = ['baseMakeup', 'eyebrows']

// The files of a hairstyle move to a new folder when they are redrawn, so that no
// cache serves an old picture. Its id stays, because links and share codes hold it.
export const studioHairFolder = (hair: { id: string; folder?: string }) =>
  hair.folder ?? hair.id

export const studioBasePath = (folder: string, tone: string) =>
  folder + '/base/' + tone

// What a hair color changes on the portrait: light to add in the upper half of the
// picture, light to take away in the lower half. It fits any makeup.
export const studioHairColorPath = (
  folder: string,
  color: string,
  tone: string
) => folder + '/hair/' + color + '/' + tone

// A lens that changes color by itself has one more layer per further color (2, 3, …).
export const studioColorPath = (path: string, color: number) =>
  path + '-' + color

// A complete set as one small picture, for the grid of sets.
export const studioSetPath = (set: number, tone: string, hairFolder: string) =>
  hairFolder + '/sets/' + set + '/' + tone
// Its place on the portrait: the grid's crop of whole faces plus a small margin.
export const studioSetRect = [66, 392, 1060, 1060] as const

export function studioLayerPath(
  slot: StudioSlot,
  id: number,
  tone: string,
  hairFolder: string
) {
  const folder = hairSlots.includes(slot) ? hairFolder + '/' : ''
  const path = folder + studioFolders[slot] + '/' + (id || 'natural')
  return slot === 'eyebrows' || slot === 'eyelashes' ? path : path + '/' + tone
}
