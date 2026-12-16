const itemShopCatalog = shallowRef<ItemShopCatalog | null>(null)
let itemShopCatalogLoadPromise: Promise<ItemShopCatalog> | null = null

const isItemShopCatalog = (value: unknown): value is ItemShopCatalog => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false

  const record = value as Record<string, unknown>
  return (
    record.schemaVersion === 1 &&
    !!record.items &&
    typeof record.items === 'object' &&
    !Array.isArray(record.items)
  )
}

export const useItemShopCatalog = () => {
  const load = async () => {
    if (itemShopCatalog.value) return itemShopCatalog.value
    if (itemShopCatalogLoadPromise) return itemShopCatalogLoadPromise

    itemShopCatalogLoadPromise = (async () => {
      const manifest = await useCatalogManifest().load()
      const file = manifest.files?.shops
      if (!file?.path) {
        throw new Error('Item shop catalog file is unavailable')
      }

      const payload = await $fetch<unknown>(file.path)
      if (!isItemShopCatalog(payload)) {
        throw new Error('Item shop catalog payload is malformed')
      }

      itemShopCatalog.value = payload
      return payload
    })()

    try {
      return await itemShopCatalogLoadPromise
    } finally {
      itemShopCatalogLoadPromise = null
    }
  }

  return {
    catalog: readonly(itemShopCatalog),
    load,
  }
}
