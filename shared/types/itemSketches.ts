export interface ItemSketchChestLocation {
  spawnerId: number
  /** nuan5.pro map ID. */
  mapId: number
  /** Pear-Pal world ID; missing where Pear-Pal has no matching map. */
  worldId?: string
  /** Game position measured from the map's terrain origin, shared by both maps. */
  lat: number
  lng: number
}

export interface ItemSketchCatalogEntry {
  designId: number
  chestReward: boolean
  chestLocations: ItemSketchChestLocation[]
}

export interface ItemSketchCatalog {
  schemaVersion: 1
  items: Record<string, ItemSketchCatalogEntry>
}
