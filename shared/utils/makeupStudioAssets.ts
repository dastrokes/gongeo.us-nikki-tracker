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

export function studioLayerPath(slot: StudioSlot, id: number, tone: string) {
  const path = studioFolders[slot] + '/' + (id || 'natural')
  return slot === 'eyebrows' || slot === 'eyelashes' ? path : path + '/' + tone
}
