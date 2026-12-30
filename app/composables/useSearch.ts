import type Fuse from 'fuse.js'
import type { FuseResult } from 'fuse.js'

type FuseConstructor = (typeof import('fuse.js'))['default']

const isFullMakeup = (id: string) => getItemEntitySlugType(id) !== 'makeup'

export const getSearchPortraitType = (result: SearchResult) => {
  if (result.type === 'outfit') return 'outfit'
  if (result.type === 'makeup' && isFullMakeup(result.id)) return 'fullMakeup'
  return 'item'
}

export const useSearch = () => {
  const { t, locale } = useI18n()
  const localePath = useLocalePath()
  const { activeRegionScope } = useWardrobeSettings()
  const catalogIndex = useCatalogIndex()
  const isChineseLocale = computed(() => locale.value === 'zh')

  const searchIndex = ref<SearchIndex>({
    abilities: new Map(),
    items: new Map(),
    makeups: new Map(),
    outfits: new Map(),
    banners: new Map(),
  })

  const fuseInstance = ref<Fuse<SearchResult> | null>(null)
  const fuseConstructor = shallowRef<FuseConstructor | null>(null)
  const isIndexBuilt = ref(false)
  let buildIndexPromise: Promise<void> | null = null
  let fuseLoadPromise: Promise<void> | null = null
  const {
    ensurePinyinLoaded,
    getChineseSearchMeta,
    buildAbilitySearchNames,
    getOutfitSearchAliases,
    getSearchKeys,
    getSearchThreshold,
  } = useSearchFields(() => isChineseLocale.value)

  const searchOptions: SearchOptions = {
    threshold: getSearchThreshold(),
    keys: ['name'],
    includeScore: true,
    includeMatches: true,
    minMatchCharLength: 1,
    ignoreDiacritics: true,
  }

  const ensureFuseLoaded = async () => {
    if (import.meta.server || fuseConstructor.value) {
      return
    }

    if (!fuseLoadPromise) {
      fuseLoadPromise = import('fuse.js')
        .then(({ default: Fuse }) => {
          fuseConstructor.value = Fuse
        })
        .finally(() => {
          fuseLoadPromise = null
        })
    }

    await fuseLoadPromise
  }

  const getLocalizedBannerName = (
    bannerId: string
  ): { en: string; [key: string]: string } => {
    const key = `banner.${bannerId}.name`
    return {
      en: t(key, {}, { locale: 'en' }),
      [locale.value]: t(key),
    }
  }

  const getLocalizedOutfitName = (
    outfitId: string
  ): { en: string; [key: string]: string } => {
    const key = `outfit.${outfitId}.name`
    return {
      en: t(key, {}, { locale: 'en' }),
      [locale.value]: t(key),
    }
  }

  const getLocalizedItemName = (id: string, domain: 'item' | 'makeup') => {
    const key = `${domain}.${id}.name`
    const enName = t(key, {}, { locale: 'en' })
    if (!enName || enName === key) return ''

    const name = t(key)
    return name && name !== key ? name : enName
  }

  const createSearchResult = (
    payload: Omit<SearchResult, 'pinyin' | 'pinyinInitials'>
  ): SearchResult => ({
    ...payload,
    ...getChineseSearchMeta([
      payload.name,
      ...(payload.searchAliases ?? []),
      ...(payload.searchAbilityAliases ?? []),
    ]),
  })

  const buildSearchIndex = async () => {
    if (import.meta.server || isIndexBuilt.value) return

    if (!buildIndexPromise) {
      buildIndexPromise = (async () => {
        searchOptions.keys = getSearchKeys()
        searchOptions.threshold = getSearchThreshold()

        await ensureFuseLoaded()
        if (isChineseLocale.value) {
          await ensurePinyinLoaded()
        }
        const { BANNER_DATA } = await import('~~/data/banners')
        // Names stay searchable when the ability data is unavailable
        await catalogIndex.load(['abilities']).catch(() => undefined)
        const abilityNames = buildAbilitySearchNames(
          catalogIndex.index.value?.abilities,
          t,
          locale.value
        )

        const abilities = new Map<string, SearchResult>()
        const banners = new Map<string, SearchResult>()
        const outfits = new Map<string, SearchResult>()
        const items = new Map<string, SearchResult>()
        const makeups = new Map<string, SearchResult>()

        // Index ability types, which open the filtered outfit list
        for (const { id, name, aliases } of abilityNames.types) {
          abilities.set(
            String(id),
            createSearchResult({
              id: String(id),
              type: 'ability',
              name,
              ...(aliases.length > 0 ? { searchAliases: aliases } : {}),
              route: localePath({
                path: '/outfits',
                query: { ability: String(id) },
              }),
            })
          )
        }

        // Index banners
        Object.entries(BANNER_DATA)
          .reverse()
          .forEach(([id, banner]) => {
            const name = getLocalizedBannerName(id)
            // Banner types 1 and 2 are 5-star, type 3 is 4-star
            const quality = banner.bannerType === 3 ? 4 : 5
            banners.set(
              id,
              createSearchResult({
                id,
                type: 'banner',
                name: name[locale.value] || name.en,
                quality,
                route: localePath(getBannerDetailPath(id)),
              })
            )
          })

        // Index all outfits from the catalog slug map, including variations
        const allOutfitIds = getOutfitSlugIds()
        for (const outfitId of allOutfitIds) {
          const name = getLocalizedOutfitName(outfitId)
          const searchAliases = getOutfitSearchAliases(locale.value, outfitId)
          const searchAbilityAliases =
            abilityNames.byOutfitId.get(Number(outfitId)) ?? []

          // Only add if the outfit has a valid localized name
          if (name.en && name.en !== `outfit.${outfitId}.name`) {
            outfits.set(
              outfitId,
              createSearchResult({
                id: outfitId,
                type: 'outfit',
                name: name[locale.value] || name.en,
                ...(searchAliases.length > 0 ? { searchAliases } : {}),
                ...(searchAbilityAliases.length > 0
                  ? { searchAbilityAliases }
                  : {}),
                route: localePath(getOutfitDetailPath(outfitId)),
              })
            )
          }
        }

        // Index all items from the catalog slug map, including variations
        const allItemIds = getItemSlugIds()
        for (const itemId of allItemIds) {
          const name = getLocalizedItemName(itemId, 'item')

          if (name) {
            items.set(
              itemId,
              createSearchResult({
                id: itemId,
                type: 'item',
                name,
                route: localePath(getItemEntityDetailPath(itemId)),
              })
            )
          }
        }

        // Full sets have makeup names, while individual pieces use item names.
        for (const makeupId of getMakeupSlugIds()) {
          const domain = isFullMakeup(makeupId) ? 'makeup' : 'item'
          const name = getLocalizedItemName(makeupId, domain)

          if (name) {
            makeups.set(
              makeupId,
              createSearchResult({
                id: makeupId,
                type: 'makeup',
                name,
                route: localePath(getMakeupDetailPath(makeupId)),
              })
            )
          }
        }

        searchIndex.value = { abilities, banners, outfits, items, makeups }

        // Create Fuse instance with all searchable items
        const allSearchableItems = [
          ...Array.from(abilities.values()),
          ...Array.from(banners.values()),
          ...Array.from(outfits.values()),
          ...Array.from(items.values()),
          ...Array.from(makeups.values()),
        ]

        const Fuse = fuseConstructor.value
        if (!Fuse) return

        fuseInstance.value = new Fuse(allSearchableItems, searchOptions)
        isIndexBuilt.value = true
      })().finally(() => {
        buildIndexPromise = null
      })
    }

    await buildIndexPromise
  }

  const toSearchResult = (result: FuseResult<SearchResult>): SearchResult => {
    const aliasMatch = result.matches?.find(
      (match) =>
        (match.key === 'searchAliases' ||
          match.key === 'searchAbilityAliases') &&
        match.refIndex !== undefined
    )
    const aliases =
      aliasMatch?.key === 'searchAbilityAliases'
        ? result.item.searchAbilityAliases
        : result.item.searchAliases

    return {
      ...result.item,
      matchedAlias:
        aliasMatch?.refIndex !== undefined
          ? aliases?.[aliasMatch.refIndex]
          : undefined,
    }
  }

  const withoutDiacritics = (value: string) =>
    value.normalize('NFKD').replace(/\p{M}/gu, '')

  const getEntityPriority = (result: SearchResult, query: string) => {
    const matchPriority = (name: string) =>
      getSearchMatchPriority(withoutDiacritics(name), query)

    // Keep named abilities ahead of the outfits that share their name.
    if (result.type === 'ability') {
      const names = [result.name, ...(result.searchAliases ?? [])]
      if (names.some((name) => matchPriority(name) < 2)) return 0
    }
    if (matchPriority(result.name) === 0) return 1

    // Show the matching set before outfit variations fill the suggestion list.
    if (result.type === 'makeup' && isFullMakeup(result.id)) {
      const setName = result.name.split(/[:：·・]/, 1)[0]
      if (setName && matchPriority(setName) === 0) return 2
    }
    return 3
  }

  const searchEntities = (query: string, limit?: number): SearchResult[] => {
    // Only run on client side
    if (import.meta.server) return []

    const normalizedQuery = query.trim()

    if (
      !fuseInstance.value ||
      !normalizedQuery ||
      normalizedQuery.length < searchOptions.minMatchCharLength
    ) {
      return []
    }

    const priorityQuery = withoutDiacritics(normalizedQuery)
    const searchResults = fuseInstance.value
      .search(normalizedQuery)
      .map(toSearchResult)
      .filter(
        (result) =>
          (result.type !== 'item' && result.type !== 'makeup') ||
          isCatalogEntryAvailableInScope(
            result.type,
            Number(result.id),
            activeRegionScope.value
          )
      )
      .sort(
        (left, right) =>
          getEntityPriority(left, priorityQuery) -
          getEntityPriority(right, priorityQuery)
      )

    return limit === undefined ? searchResults : searchResults.slice(0, limit)
  }

  const search = (query: string): SearchCategory[] => {
    const searchResults = searchEntities(query)

    // Group results by type with fixed limits
    const itemResults = searchResults
      .filter((r) => r.type === 'item')
      .slice(0, 10)
    const outfitResults = searchResults
      .filter((r) => r.type === 'outfit')
      .slice(0, 5)
    const bannerResults = searchResults
      .filter((r) => r.type === 'banner')
      .slice(0, 5)
    const makeupResults = searchResults
      .filter((r) => r.type === 'makeup')
      .slice(0, 10)

    const categories: SearchCategory[] = []

    if (outfitResults.length > 0) {
      categories.push({
        type: 'outfit',
        label: t('common.outfits'),
        results: outfitResults,
      })
    }

    if (itemResults.length > 0) {
      categories.push({
        type: 'item',
        label: t('common.items'),
        results: itemResults,
      })
    }

    if (bannerResults.length > 0) {
      categories.push({
        type: 'banner',
        label: t('common.banners'),
        results: bannerResults,
      })
    }

    if (makeupResults.length > 0) {
      categories.push({
        type: 'makeup',
        label: t('common.makeups'),
        results: makeupResults,
      })
    }

    return categories
  }

  const clearSearchIndex = () => {
    searchIndex.value.abilities.clear()
    searchIndex.value.items.clear()
    searchIndex.value.outfits.clear()
    searchIndex.value.banners.clear()
    searchIndex.value.makeups.clear()
    fuseInstance.value = null
    isIndexBuilt.value = false
  }

  // Rebuild index when locale changes
  watch(locale, () => {
    if (isIndexBuilt.value) {
      clearSearchIndex()
    }
  })

  // Cleanup on unmount
  onUnmounted(() => {
    clearSearchIndex()
  })

  return {
    searchIndex: readonly(searchIndex),
    isIndexBuilt: readonly(isIndexBuilt),
    buildSearchIndex,
    search,
    searchEntities,
    searchOptions,
  }
}
