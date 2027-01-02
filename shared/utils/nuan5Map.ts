// Game units per nuan5.pro map unit, from the game's terrain table.
const NUAN5_MAP_SCALE = 45

export type Nuan5PinCategory = 'sketch-chest' | 'quest' | 'display-match'

/**
 * Opens the details of the marker at this spot. nuan5.pro picks the language
 * from the browser, so the link has no locale. A category picks one
 * pin among several at the same spot, and opens nothing if it has none there.
 */
export const createNuan5MapUrl = (
  location: ItemSketchChestLocation,
  category?: Nuan5PinCategory
) => {
  const y = (-location.lat / NUAN5_MAP_SCALE).toFixed(6)
  const x = (location.lng / NUAN5_MAP_SCALE).toFixed(6)
  return `https://nuan5.pro/map/${location.mapId}#pos-pt:${y}:${x}${category ? `:${category}` : ''}`
}
