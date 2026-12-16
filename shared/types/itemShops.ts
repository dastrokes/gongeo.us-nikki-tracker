/** NPC dress shops selling each item, keyed by item ID. */
export interface ItemShopCatalog {
  schemaVersion: 1
  items: Record<string, number[]>
  /** Pear-Pal map locations of shops, keyed by store ID. */
  stores?: Record<string, { locations: ItemSketchChestLocation[] }>
}
