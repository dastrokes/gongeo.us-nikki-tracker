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

export const studioBasePath = (hair: string, tone: string) =>
  hair + '/base/' + tone

export function studioLayerPath(
  slot: StudioSlot,
  id: number,
  tone: string,
  hair: string
) {
  const folder = hairSlots.includes(slot) ? hair + '/' : ''
  const path = folder + studioFolders[slot] + '/' + (id || 'natural')
  return slot === 'eyebrows' || slot === 'eyelashes' ? path : path + '/' + tone
}
