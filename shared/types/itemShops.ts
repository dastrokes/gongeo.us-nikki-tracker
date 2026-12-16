/** NPC dress shops selling each item, keyed by item ID. */
export interface ItemShopCatalog {
  schemaVersion: 1
  items: Record<string, number[]>
}
