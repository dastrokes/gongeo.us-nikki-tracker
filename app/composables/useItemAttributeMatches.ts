export type ItemAttributeMatchesResponse = {
  ids: number[]
  total: number
  revision: string
}

export type ItemAttributeMatchStatus = 'idle' | 'loading' | 'ready' | 'error'

const itemAttributeMatchStatus = ref<ItemAttributeMatchStatus>('idle')
const itemAttributeMatchError = ref<Error | null>(null)

const appendAttributeMatchFilterParam = (
  params: Record<string, string>,
  key: 'type' | 'category' | 'subcategory',
  value: string | null | undefined
) => {
  if (!value || value === 'all') return
  params[key] = value
}

const buildItemAttributeMatchParams = (filters: Record<string, unknown>) => {
  const type =
    typeof filters.type === 'string' && filters.type !== 'all'
      ? filters.type
      : null
  const taxonomy = normalizeItemSearchTaxonomyFilterSelection({
    itemType: type,
    category: typeof filters.category === 'string' ? filters.category : null,
    subcategory:
      typeof filters.subcategory === 'string' ? filters.subcategory : null,
  })
  const params: Record<string, string> = {}

  appendAttributeMatchFilterParam(params, 'type', type)
  appendAttributeMatchFilterParam(params, 'category', taxonomy.category)
  appendAttributeMatchFilterParam(params, 'subcategory', taxonomy.subcategory)

  Object.assign(
    params,
    buildItemSearchAdvancedFilterQuery(
      filters as ItemSearchAdvancedFilters,
      type,
      getItemSearchCompendiumAdvancedFields(type)
    )
  )

  return params
}

// The listing, its facets and the tier list can ask for the same filters at
// once. In the browser, share one request per parameter set and reuse the
// answer briefly, so toggling a filter back does not refetch. On the server
// the module is shared by every request, so nothing is cached there.
const ATTRIBUTE_MATCH_CACHE_LIMIT = 20
const ATTRIBUTE_MATCH_CACHE_TTL_MS = 5 * 60 * 1000
const attributeMatchRequests = new Map<
  string,
  { request: Promise<number[]>; expiresAt: number }
>()

const requestItemAttributeMatchingIds = (params: Record<string, string>) => {
  const fetchIds = async () => {
    const response = await $fetch<ItemAttributeMatchesResponse>(
      getDataApiUrl('/items/attributes'),
      { params }
    )
    return response.ids
  }

  if (!import.meta.client) return fetchIds()

  const key = JSON.stringify(
    Object.keys(params)
      .sort()
      .map((name) => [name, params[name]])
  )
  const now = Date.now()
  const existing = attributeMatchRequests.get(key)
  if (existing && existing.expiresAt > now) return existing.request

  const request = fetchIds()
  const entry = { request, expiresAt: now + ATTRIBUTE_MATCH_CACHE_TTL_MS }
  request.catch(() => {
    if (attributeMatchRequests.get(key) === entry) {
      attributeMatchRequests.delete(key)
    }
  })

  // Re-insert so the Map's order stays oldest-first for eviction.
  attributeMatchRequests.delete(key)
  attributeMatchRequests.set(key, entry)
  if (attributeMatchRequests.size > ATTRIBUTE_MATCH_CACHE_LIMIT) {
    const oldest = attributeMatchRequests.keys().next().value
    if (oldest !== undefined) attributeMatchRequests.delete(oldest)
  }
  return request
}

const fetchItemAttributeMatchingIds = async (
  filters: Record<string, unknown>
) => {
  itemAttributeMatchStatus.value = 'loading'
  itemAttributeMatchError.value = null

  try {
    const ids = await requestItemAttributeMatchingIds(
      buildItemAttributeMatchParams(filters)
    )

    itemAttributeMatchStatus.value = 'ready'
    return ids
  } catch (e) {
    const normalizedError = toError(e, 'Failed to fetch item attribute matches')
    itemAttributeMatchStatus.value = 'error'
    itemAttributeMatchError.value = normalizedError
    throw normalizedError
  }
}

export const useItemAttributeMatches = (): {
  status: Ref<ItemAttributeMatchStatus>
  error: Ref<Error | null>
  fetchMatchingIds: (filters: Record<string, unknown>) => Promise<number[]>
} => ({
  status: itemAttributeMatchStatus,
  error: itemAttributeMatchError,
  fetchMatchingIds: fetchItemAttributeMatchingIds,
})
