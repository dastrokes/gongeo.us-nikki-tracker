const PEARPAL_MAP_HOSTS = {
  cn: 'https://myl.nuanpaper.com',
  global: 'https://pearpal.infoldgames.com',
} as const

// Pear-Pal map catalog filters.
export const PEARPAL_CHEST_CATALOG_ID = '16'
export const PEARPAL_CLOTHING_STORE_CATALOG_ID = '104'

export const createPearpalMapUrl = (
  location: ItemSketchChestLocation,
  regionScope: 'cn' | 'global',
  catalogId: string = PEARPAL_CHEST_CATALOG_ID
) => {
  const url = new URL('/tools/map', PEARPAL_MAP_HOSTS[regionScope])
  url.searchParams.set('lat', String(location.lat))
  url.searchParams.set('lng', String(location.lng))
  url.searchParams.set('selectedCatalogIds', catalogId)
  if (location.worldId) url.searchParams.set('worldId', location.worldId)
  url.searchParams.set('zoom', '9')
  return url.toString()
}
