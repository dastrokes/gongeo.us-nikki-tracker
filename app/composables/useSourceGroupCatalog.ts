const sourceGroupsReady = ref(false)
// True once loading has finished, whether or not it succeeded.
const sourceGroupsSettled = ref(false)
let sourceGroupsLoadPromise: Promise<void> | null = null

const isSourceGroupCatalog = (
  value: unknown
): value is { schemaVersion: 1; subgroups: Record<string, number[]> } => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  return (
    record.schemaVersion === 1 &&
    !!record.subgroups &&
    typeof record.subgroups === 'object' &&
    !Array.isArray(record.subgroups)
  )
}

/**
 * Loads the members of source sub-categories for listing filters and source
 * tags. `ready` turns true once they are registered, so listings can filter
 * again; `settled` turns true when loading ends, even if it failed.
 */
export const useSourceGroupCatalog = () => {
  const load = async () => {
    if (sourceGroupsReady.value) return
    sourceGroupsLoadPromise ??= (async () => {
      const manifest = await useCatalogManifest().load()
      const file = manifest.files?.sourceGroups
      if (!file?.path) {
        throw new Error('Source group catalog file is unavailable')
      }
      const payload = await $fetch<unknown>(file.path)
      if (!isSourceGroupCatalog(payload)) {
        throw new Error('Source group catalog payload is malformed')
      }
      setSourceGroupMembers(payload.subgroups)
      sourceGroupsReady.value = true
    })()

    try {
      await sourceGroupsLoadPromise
    } finally {
      sourceGroupsLoadPromise = null
      sourceGroupsSettled.value = true
    }
  }

  if (import.meta.client) {
    void load().catch((error) => {
      console.warn(
        `Failed to load source group catalog: ${toErrorMessage(error)}`
      )
    })
  }

  return {
    ready: readonly(sourceGroupsReady),
    settled: readonly(sourceGroupsSettled),
    load,
  }
}
