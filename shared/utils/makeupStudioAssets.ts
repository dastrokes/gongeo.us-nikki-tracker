// The importer and the preview use the same relative paths, without extensions.
export const studioSlots = [
  'baseMakeup',
  'eyebrows',
  'eyelashes',
  'contactLenses',
  'lips',
] as const
export type StudioSlot = (typeof studioSlots)[number]

// Browsers and the CDN keep a picture for a long time, so a published file is never
// replaced: redrawn pictures go to a folder with a new name.
const folders: Record<StudioSlot, string> = {
  baseMakeup: 'pieces/face',
  eyebrows: 'pieces/brows',
  eyelashes: 'pieces/lashes',
  contactLenses: 'pieces/lenses',
  lips: 'pieces/lips',
}

// The portrait. The bare face and the hair reach past its sides, with the sky behind
// them: their places can start left of 0 and end right of its width.
export const studioPortraitSize = [1200, 1562] as const

// The face without hair. Every hairstyle lies over it.
export const studioBasePath = (tone: string) => 'pieces/skin/' + tone

// What a hairstyle darkens on the face, multiplied with it. It is the same in every color.
export const studioShadowPath = (hairItem: number, tone: string) =>
  'hair/' + hairItem + '/shadow-' + tone

// A hairstyle in one color, for every skin tone.
export const studioHairPath = (hairItem: number, color: string) =>
  'hair/' + hairItem + '/' + color

// A lens that changes color by itself has one more layer per further color (2, 3, …).
export const studioColorPath = (path: string, color: number) =>
  path + '-' + color

// The particles of a piece (petals, sparkles, streaks of light): an animation over the
// finished portrait, a small one for the grid, and a picture that stands still. The
// animations are finished files, so their paths keep the extension. Two lenses were
// drawn again with their sparkles at the eye corners.
const redrawnEffects = [1020840349, 1025840349]
export const studioEffectPath = (
  id: number,
  part: 'loop.webp' | 'hover.webp' | 'still'
) =>
  'pieces/effects/' +
  id +
  (redrawnEffects.includes(id) ? '/eye-corners/' : '/') +
  part

// The face with a complete set as one small picture, for the grid of sets. Like the
// base it has no hair: every hairstyle lies over it.
export const studioSetPath = (set: number, tone: string) =>
  'sets/' + tone + '/' + set
// Its place on the portrait: the grid's crop of whole faces plus a small margin.
export const studioSetRect = [66, 392, 1060, 1060] as const
// 320 pixels cover the largest tile, a third of a phone's width.
export const studioSetSize = 320

// Lashes are drawn once for tones 01 and 04 without face makeup and once for all else.
const bareTones = ['01', '04']
export function studioLayerPath(
  slot: StudioSlot,
  id: number,
  tone: string,
  hasFaceMakeup: boolean
) {
  const variant =
    slot !== 'eyelashes'
      ? tone
      : bareTones.includes(tone) && !hasFaceMakeup
        ? 'bare'
        : 'makeup'
  return folders[slot] + '/' + (id || 'natural') + '/' + variant
}
