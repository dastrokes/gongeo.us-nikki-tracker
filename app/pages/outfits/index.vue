<template>
  <CompendiumListingPage
    v-model:page="currentPage"
    v-model:batch-scope="batchScope"
    :heading="t('navigation.outfit')"
    :entries="entries"
    :total-count="totalItems"
    :loading="loading"
    :refreshing="isListingPending"
    :error="error"
    :wardrobe-error="wardrobeError"
    :grid-key="cacheKey"
    :entry-count-labels="entryCountLabels"
    :edit-mode="editMode"
    :wardrobe-ready="isWardrobeReady"
    :tierlist-disabled="isTierlistDisabled"
    :selected-count="selectedOutfitIds.size"
    :show-clear-filters="hasFilters"
    :secondary-filter-count="secondaryFilterCount"
    :mark-owned-menu-options="batchVariationMarkOptions"
    has-custom-image-export
    @toggle-edit-mode="toggleEditMode"
    @open-tierlist="goToTierlist"
    @export-image="openOutfitExport"
    @retry="retryFetch"
    @retry-wardrobe-mode="retryWardrobeMode"
    @clear-filters="clearFilters"
    @mark-owned="applyBatchOwnership(true)"
    @mark-owned-menu-select="applyBatchVariantOwnership"
    @mark-unowned="applyBatchOwnership(false)"
    @clear-selection="clearSelection"
  >
    <template #section>
      <n-select
        :value="compendiumSection"
        :options="compendiumSectionOptions"
        :consistent-menu-width="false"
        :aria-label="t('navigation.compendium')"
        :render-label="renderCompendiumSectionOptionLabel"
        size="small"
        class="w-14 self-start"
        :show-checkmark="false"
        :clearable="false"
        @update:value="handleCompendiumSectionChange"
      />
    </template>

    <template #filter-controls>
      <CompendiumQualityFilter
        v-model:value="qualityFilter"
        class="col-span-2"
        :quality-options="outfitQualityOptions"
        :unavailable-qualities="outfitUnavailableQualities"
      />

      <n-select
        :value="wardrobeFilter"
        :options="wardrobeFilterOptions"
        :aria-label="t('compendium.ownership_placeholder')"
        :render-label="renderWardrobeFilterOptionLabel"
        size="small"
        class="w-full self-start sm:w-32"
        :consistent-menu-width="false"
        :show-checkmark="false"
        :clearable="wardrobeFilter !== 'all'"
        :class="{ 'compendium-filter-default': wardrobeFilter === 'all' }"
        :disabled="!isWardrobeReady"
        @update:value="(value) => (wardrobeFilter = value ?? 'all')"
      />

      <CatalogVariationToggle
        v-model:value="variationFilter"
        :unavailable-options="outfitUnavailableVariations"
      />

      <n-tree-select
        :value="isMounted ? abilityFilter : null"
        :options="abilityTreeOptions"
        :render-label="renderListingSourceTreeLabel"
        :aria-label="t('compendium.filter_ability')"
        size="small"
        class="w-full self-start sm:w-40"
        :consistent-menu-width="false"
        clearable
        filterable
        :show-checkmark="false"
        :placeholder="t('compendium.filter_ability')"
        @update:value="(value) => (abilityFilter = value)"
      />
    </template>

    <template #filter-row>
      <div class="grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <n-select
          v-model:value="versionFilter"
          :options="versionOptions"
          :render-label="renderVersionOptionLabel"
          size="small"
          class="min-w-0"
          clearable
          filterable
          :show-checkmark="false"
          :placeholder="t('compendium.filter_version')"
        />

        <n-select
          v-model:value="styleFilter"
          :options="styleOptions"
          size="small"
          class="min-w-0"
          clearable
          :show-checkmark="false"
          :placeholder="t('compendium.filter_style')"
        />

        <n-select
          v-model:value="labelFilter"
          :options="labelOptions"
          size="small"
          class="min-w-0"
          clearable
          filterable
          :show-checkmark="false"
          :placeholder="t('compendium.filter_label')"
        />

        <n-tree-select
          v-model:value="sourceTreeFilter"
          :options="sourceTreeOptions"
          :render-label="renderListingSourceTreeLabel"
          size="small"
          class="min-w-0"
          clearable
          filterable
          :show-checkmark="false"
          :placeholder="t('compendium.filter_obtain')"
        />
      </div>
    </template>

    <template #entry="{ entry, index }">
      <component
        :is="editMode ? 'div' : NuxtLinkLocaleComponent"
        :to="editMode ? undefined : getOutfitDetailPath(entry.id)"
        class="group relative block cursor-pointer rounded-lg focus-visible:ring-2 focus-visible:ring-rose-500/70 focus-visible:ring-offset-2 focus-visible:outline-hidden dark:focus-visible:ring-offset-slate-950"
        :class="getListingCardAnimationClass(index)"
        :style="getListingCardAnimationStyle(index)"
        :aria-label="entry.name"
        @click="editMode && handleOutfitCardClick(entry.id, $event)"
      >
        <OutfitCard
          :outfit-id="entry.id"
          :quality="entry.quality"
          :name="entry.name"
          :style-key="entry.styleKey"
          :size="outfitCardSize"
          :show-info="true"
          :meta="
            editMode
              ? 'edit'
              : !hideOwnershipStatus && getVisibleOutfitWardrobeStatus(entry)
                ? 'status'
                : 'default'
          "
          :loading="getListingImageLoading(index)"
          :fetchpriority="getListingImageFetchPriority(index)"
          class="transition-shadow duration-300 group-hover:shadow-xl"
          :style="
            isOutfitBatchSelected(entry.id)
              ? getQualityRingStyle(entry.quality)
              : undefined
          "
        />

        <div
          v-if="editMode"
          class="absolute"
          :class="overlayCornerClasses['top-left']"
        >
          <n-checkbox
            :checked="isOutfitBatchSelected(entry.id)"
            :theme-overrides="getWardrobeSelectionCheckboxTheme(entry.quality)"
            :aria-label="t('common.select')"
            @click.stop
            @update:checked="
              (checked) => updateOutfitSelection(entry.id, checked)
            "
          />
        </div>

        <div
          v-if="
            entry.progress &&
            !hideOwnershipStatus &&
            getVisibleOutfitWardrobeStatus(entry)
          "
          class="absolute"
          :class="overlayCornerClasses.wardrobe"
          @click.stop
        >
          <WardrobeStatusBadge
            :marking="isOutfitToggleLoading(entry.id)"
            :status="getOutfitWardrobeDisplayStatus(entry)"
            :owned="entry.progress.owned"
            :total="entry.progress.total"
            :quality="entry.quality"
            :evo-level="
              variationFilter === 'base'
                ? getOutfitEvoLevel(entry.itemIds, entry.quality)
                : null
            "
            :glow-up-owned="
              variationFilter === 'base' &&
              isOutfitGlowUpOwned(entry.itemIds, entry.quality)
            "
          />
        </div>

        <div
          v-if="wardrobeInitialized && editMode"
          class="absolute"
          :class="overlayCornerClasses['top-right']"
          @click.stop
        >
          <WardrobeOwnedButton
            :owned="Boolean(getVisibleOutfitWardrobeStatus(entry))"
            :disabled="!isWardrobeReady"
            :loading="isOutfitToggleLoading(entry.id)"
            :quality="entry.quality"
            :evo-level="
              variationFilter === 'base'
                ? getOutfitEvoLevel(entry.itemIds, entry.quality)
                : null
            "
            variant="overlay"
            :ownership-tier="getOwnershipTier('outfit', entry.id)"
            :menu-options="getOutfitVariationMarkOptions(entry)"
            @toggle="toggleVisibleOutfitOwned(entry.id)"
            @menu-select="(key) => markVisibleOutfitVariantOwned(entry.id, key)"
          />
        </div>
      </component>
    </template>
    <template #footer>
      <LazyOutfitCollectionExportDialog
        v-if="outfitExportOpen"
        v-model:show="outfitExportOpen"
        :filters="outfitExportFilters"
        :versions="outfitExportVersions"
        :snapshot="outfitExportSnapshot"
        :wardrobe-empty="isWardrobeReady && totalOwnedEntries === 0"
        :loading="outfitExportLoading"
        :load-error="outfitExportLoadError"
        @retry="prepareOutfitExport"
        @edit="editFromOutfitExport"
        @update:filters="updateOutfitExportFilters"
      />
    </template>
  </CompendiumListingPage>
</template>

<script setup lang="ts">
  import {
    Tshirt,
    ListAlt,
    PaintBrush,
    Paw,
    Box,
    CheckCircle,
    Adjust,
    TimesCircle,
    DotCircle,
  } from '@vicons/fa'
  import { NIcon } from 'naive-ui'
  import type { DropdownOption, SelectOption, TreeSelectOption } from 'naive-ui'
  import type {
    OutfitCollectionPosterFilters,
    OutfitCollectionPosterSnapshot,
  } from '~/utils/outfitCollectionPoster'

  definePageMeta({
    key: 'outfits-listing',
  })

  const { t, te, locale, getLocaleMessage } = useI18n()
  const dialog = useDialog()
  const message = useMessage()
  const localePath = useLocalePath()
  const NuxtLinkLocaleComponent = resolveComponent('NuxtLinkLocale')
  const route = useRoute()

  const routeSeoFilter = computed(() =>
    getSeoListRouteFilter(route.path, 'outfits')
  )
  const routeQualityFilter = computed(() =>
    routeSeoFilter.value?.kind === 'quality'
      ? Number(routeSeoFilter.value.value)
      : null
  )
  const routeVersionFilter = computed(() =>
    routeSeoFilter.value?.kind === 'version'
      ? String(routeSeoFilter.value.value)
      : null
  )
  const routeStyleFilter = computed(() =>
    routeSeoFilter.value?.kind === 'style'
      ? String(routeSeoFilter.value.value)
      : null
  )
  const routeLabelFilter = computed(() =>
    routeSeoFilter.value?.kind === 'tag'
      ? String(routeSeoFilter.value.value)
      : null
  )
  const routeSourceFilter = computed(() =>
    routeSeoFilter.value?.kind === 'source'
      ? String(routeSeoFilter.value.value)
      : null
  )

  type WardrobeVariantMarkKey =
    | VariantType
    | 'complete-set'
    | 'unmark-all'
    | 'mark-current-owned'
    | 'unmark-current'
  type WardrobeVariantMarkDividerKey = 'divider-glowup' | 'divider-bulk'
  type WardrobeVariantMarkOption = DropdownOption & {
    key: WardrobeVariantMarkKey | WardrobeVariantMarkDividerKey
  }

  type OutfitListingPrimaryFilter =
    'quality' | 'version' | 'style' | 'label' | 'source' | null
  type CompendiumSection = 'outfits' | 'items' | 'momo' | 'makeups' | 'props'
  type IconSelectOption = SelectOption & { icon: Component }
  type BuildListingQueryOptions = {
    primaryFilter?: OutfitListingPrimaryFilter
    includePage?: boolean
  }

  const messages = computed(
    () => getLocaleMessage(locale.value) as Record<string, string>
  )
  const availableVersions = computed(() =>
    getExactVersionsFromLocaleMessages(messages.value)
  )
  const availableVersionFilters = computed(() => [
    ...getVersionFilters(availableVersions.value),
    LISTING_MISSING_FILTER_VALUE,
  ])
  const availableObtains = computed(() =>
    getLocaleMessageNumericIds(messages.value, 'obtain')
  )
  const outfitApplicableSources = shallowRef<Set<string> | null>(null)
  const outfitApplicableSourceDetails = shallowRef<Set<string> | null>(null)

  const allObtainOptions = computed(() => [
    ...createObtainFilterOptions(availableObtains.value, t, {
      includeGroup: isObtainGroupVisibleInOutfits,
      fallbackLabel: (id) => `Obtain ${id}`,
    }),
    ...(SHOW_LISTING_MISSING_FILTER_OPTIONS
      ? [
          {
            label: t('compendium.missing_value'),
            value: LISTING_MISSING_FILTER_VALUE,
          },
        ]
      : []),
  ])
  const sourceTreeOptions = computed<TreeSelectOption[]>(() =>
    decorateListingSourceTreeOptions(
      createSourceTreeFilterOptions(allObtainOptions.value, t, 'outfit'),
      outfitApplicableSources.value,
      outfitApplicableSourceDetails.value
    )
  )

  const availableObtainValues = computed(() =>
    Array.from(
      new Set([
        ...allObtainOptions.value.map((option) => option.value as string),
        LISTING_MISSING_FILTER_VALUE,
      ])
    )
  )

  const availableStyles = STYLE_DEFINITIONS.map((style) => style.key)
  const availableLabels = TAG_DEFINITIONS.map((tag) => tag.key)

  const resolveStyle = (value?: string | null) => {
    if (!value) return null
    if (isListingMissingFilterValue(value)) return value
    const normalized = normalizeTraitKey(value)
    if (normalized === 'all') return null
    if (availableStyles.includes(normalized)) return normalized
    return null
  }

  const resolveLabel = (value?: string | null) => {
    if (!value) return null
    if (isListingMissingFilterValue(value)) return value
    const normalized = normalizeTraitKey(value)
    if (normalized === 'all') return null
    if (availableLabels.includes(normalized)) return normalized
    return null
  }

  const resolveVersion = (value?: string | null) =>
    resolveVersionFilter(value, availableVersionFilters.value)

  const resolveObtain = (value?: string | null) =>
    resolveObtainFilterValue(value, availableObtainValues.value)

  const resolveQuality = (value?: string | number | null) => {
    if (value === null || value === undefined || value === '') return null
    const parsed =
      typeof value === 'number' && Number.isFinite(value)
        ? value
        : Number(value)
    return resolveSeoOutfitQualitySlug(parsed) !== null ? parsed : null
  }
  type CatalogVariationFilter =
    'base' | 'all' | 'glowup' | 'evo1' | 'evo2' | 'evo3' | 'all-evos'

  const variationFilterValues = new Set<CatalogVariationFilter>([
    'base',
    'all',
    'glowup',
    'evo1',
    'evo2',
    'evo3',
    'all-evos',
  ])
  const resolveVariationFilter = (
    value?: string | null
  ): CatalogVariationFilter => {
    if (value === 'show' || value === 'true' || value === '1') return 'all'
    return variationFilterValues.has(value as CatalogVariationFilter)
      ? (value as CatalogVariationFilter)
      : 'base'
  }
  const resolveRouteQualityFilter = () =>
    routeQualityFilter.value ??
    resolveQuality(route.query.quality?.toString() ?? null)
  const qualityFilter = ref<number | null>(resolveRouteQualityFilter())
  const resolveRouteVersionFilter = () =>
    resolveVersion(routeVersionFilter.value ?? route.query.version?.toString())
  const resolveRouteStyleFilter = () =>
    resolveStyle(routeStyleFilter.value ?? route.query.style?.toString())
  const resolveRouteLabelFilter = () =>
    resolveLabel(routeLabelFilter.value ?? route.query.label?.toString())
  const resolveRouteSourceFilter = () =>
    routeSourceFilter.value ??
    resolveObtain(
      (route.query.source ?? route.query.obtain)?.toString() ?? null
    )
  const resolveRouteSourceDetailFilter = (source: string | null) =>
    resolveSourceDetailFilterValue(
      route.query.sourceDetail?.toString() ?? null,
      source,
      'outfit'
    )
  const versionFilter = ref<string | null>(resolveRouteVersionFilter())
  const styleFilter = ref<string | null>(resolveRouteStyleFilter())
  const labelFilter = ref<string | null>(resolveRouteLabelFilter())
  const obtainFilter = ref<string | null>(resolveRouteSourceFilter())
  const { ready: sourceGroupsReady } = useSourceGroupCatalog()
  const sourceDetailFilter = ref<string | null>(
    resolveRouteSourceDetailFilter(obtainFilter.value)
  )
  const sourceTreeFilter = computed({
    get: () =>
      getSourceTreeFilterValue(
        obtainFilter.value,
        sourceDetailFilter.value,
        'outfit'
      ),
    set: (value: string | null) => {
      const next = parseSourceTreeFilterValue(value, 'outfit')
      obtainFilter.value = resolveObtain(next.source)
      sourceDetailFilter.value = next.sourceDetail
    },
  })
  const resolveRouteAbilityFilter = () =>
    resolveAbilityFilterValue(route.query.ability?.toString(), te)
  const abilityFilter = ref<string | null>(resolveRouteAbilityFilter())
  const variationFilter = ref<CatalogVariationFilter>(
    resolveVariationFilter(route.query.variations?.toString() ?? null)
  )
  const activeSourceLabel = computed(() => {
    if (isListingMissingFilterValue(obtainFilter.value)) {
      return t('compendium.missing_value')
    }
    const labelKey = resolveObtainGroupLabelKey(obtainFilter.value)
    if (!labelKey) return null
    const translated = t(labelKey)
    return translated !== labelKey ? translated : null
  })
  const getVersionFilterLabel = (version?: string | null) =>
    version ? formatVersionFilterLabel(version, t) : null
  const getQualityFilterLabel = (quality?: number | null) =>
    quality ? formatQualityLabel(quality, t) : null
  const getSourceFilterLabel = (source?: string | null) => {
    if (!source) return null
    if (isListingMissingFilterValue(source)) {
      return t('compendium.missing_value')
    }
    const labelKey = resolveObtainGroupLabelKey(source)
    if (!labelKey) return source
    const translated = t(labelKey)
    if (translated !== labelKey) return translated
    return labelKey.startsWith('obtain.') ? source : labelKey
  }
  const getSourceDetailFilterLabel = (sourceDetail?: string | null) => {
    if (!sourceDetail) return null
    const detail = getSourceDetails('outfit').find(
      (entry) => entry.key === sourceDetail
    )
    return detail ? t(detail.labelKey) : null
  }
  const getStyleFilterLabel = (style?: string | null) => {
    if (!style) return null
    if (isListingMissingFilterValue(style)) {
      return t('compendium.missing_value')
    }
    const definition = STYLE_BY_KEY.get(style)
    return definition ? t(definition.i18nKey) : null
  }
  const getTagFilterLabel = (tag?: string | null) => {
    if (!tag) return null
    if (isListingMissingFilterValue(tag)) {
      return t('compendium.missing_value')
    }
    const definition = TAG_BY_KEY.get(tag)
    return definition ? t(definition.i18nKey) : null
  }
  const getAbilityFilterLabel = (ability?: string | null) =>
    ability ? t(getAbilityFilterLabelKey(ability)) : null
  const activeListFilterLabel = computed(
    () =>
      getQualityFilterLabel(qualityFilter.value) ??
      getVersionFilterLabel(versionFilter.value) ??
      getStyleFilterLabel(styleFilter.value) ??
      getTagFilterLabel(labelFilter.value) ??
      getAbilityFilterLabel(abilityFilter.value) ??
      getSourceDetailFilterLabel(sourceDetailFilter.value) ??
      activeSourceLabel.value ??
      getSourceFilterLabel(obtainFilter.value)
  )
  const pageTitle = computed(() => {
    const title = activeListFilterLabel.value
      ? `${t('navigation.outfit')} - ${activeListFilterLabel.value}`
      : t('navigation.outfit')
    return `${title} - ${t('meta.game_title')} - ${t('navigation.title')}`
  })
  const description = computed(() => {
    const baseDescription = t('meta.description.outfits')
    return activeListFilterLabel.value
      ? `${activeListFilterLabel.value} - ${baseDescription}`
      : baseDescription
  })

  useSeoMeta({
    title: () => pageTitle.value,
    description: () => description.value,
    ogTitle: () => pageTitle.value,
    ogDescription: () => description.value,
    twitterTitle: () => pageTitle.value,
    twitterDescription: () => description.value,
  })

  const currentPage = ref(normalizeCatalogListingPage(route.query.page))
  const {
    viewMode,
    pageSize,
    outfitCardSize,
    overlayCornerClasses,
    hideOwnershipStatus,
    preferencesReady,
  } = provideCompendiumListingView({ currentPage })
  type OutfitWardrobeFilter = 'all' | WardrobeOutfitStatus
  type BatchScope = 'selected' | 'page' | 'all'
  const resolveWardrobeFilter = (
    value?: string | null
  ): OutfitWardrobeFilter => {
    if (value === 'owned' || value === 'partial' || value === 'missing') {
      return value
    }
    return 'all'
  }
  const wardrobeFilter = ref<OutfitWardrobeFilter>(
    resolveWardrobeFilter(route.query.wardrobe?.toString() ?? null)
  )
  const editMode = useListingEditMode()
  const batchScope = ref<BatchScope>('selected')
  const selectedOutfitIds = ref<Set<number>>(new Set())
  const togglingOutfitIds = ref<Set<number>>(new Set())
  const catalogIndex = useCatalogIndex()
  const { activeSlot } = useProfileSlots()
  const outfitExportOpen = ref(false)
  const outfitExportLoading = ref(false)
  const outfitExportLoadError = ref(false)
  const outfitExportFilters = ref<OutfitCollectionPosterFilters>({
    sourcePreset: 'current',
    version: null,
    ownership: 'owned',
  })
  const outfitExportVersions = computed(() => {
    const majorVersions = getMajorVersionFilters(availableVersions.value)
    const listingVersion = versionFilter.value
    return listingVersion && !majorVersions.includes(listingVersion)
      ? [listingVersion, ...majorVersions]
      : majorVersions
  })
  const outfitExportSnapshot =
    shallowRef<OutfitCollectionPosterSnapshot | null>(null)
  let outfitExportRequest = 0
  await catalogIndex
    .load(['items', 'outfits', 'outfitItems', 'abilities'])
    .catch(() => undefined)
  const {
    initialized: wardrobeInitialized,
    ownedItemIds,
    totalOwnedEntries,
    error: storageError,
    canMutate: isWardrobeReady,
    mutationVersion: wardrobeMutationVersion,
    init: initWardrobe,
    retry: retryWardrobeStorage,
    getOutfitProgress,
    getOwnershipTier,
    markOutfitOwned,
  } = useWardrobe()
  const ownedItemIdSet = computed(() => new Set(ownedItemIds.value))
  const { activeRegionScope } = useWardrobeSettings()
  const wardrobeModeError = ref<Error | null>(null)
  const wardrobeError = computed(() =>
    wardrobeFilter.value !== 'all' || editMode.value
      ? (storageError.value ?? wardrobeModeError.value)
      : wardrobeModeError.value
  )
  const secondaryFilterCount = computed(
    () =>
      [
        versionFilter.value,
        styleFilter.value,
        labelFilter.value,
        sourceTreeFilter.value,
      ].filter((value) => value !== null).length
  )

  const hasFilters = computed(
    () =>
      qualityFilter.value !== null ||
      versionFilter.value !== null ||
      styleFilter.value !== null ||
      labelFilter.value !== null ||
      obtainFilter.value !== null ||
      sourceDetailFilter.value !== null ||
      abilityFilter.value !== null ||
      variationFilter.value !== 'base' ||
      wardrobeFilter.value !== 'all'
  )
  const selectionFilterKey = computed(() =>
    JSON.stringify({
      quality: qualityFilter.value,
      version: versionFilter.value,
      style: styleFilter.value,
      label: labelFilter.value,
      obtain: obtainFilter.value,
      sourceDetail: sourceDetailFilter.value,
      ability: abilityFilter.value,
      variations: variationFilter.value,
      wardrobe: wardrobeFilter.value,
    })
  )

  const cacheKey = computed(
    () =>
      `outfits-${qualityFilter.value ?? 'all'}-${styleFilter.value ?? 'all'}-${
        labelFilter.value ?? 'all'
      }-${versionFilter.value ?? 'all'}-${obtainFilter.value ?? 'all'}-${
        sourceDetailFilter.value ?? 'all'
      }-${abilityFilter.value ?? 'all'}-${sourceGroupsReady.value}-${
        variationFilter.value
      }-${wardrobeFilter.value}-${activeRegionScope.value}-${getListingWardrobeCacheKey(
        wardrobeFilter.value,
        wardrobeMutationVersion.value
      )}-${currentPage.value}-${pageSize.value}-${viewMode.value}`
  )
  const buildOutfitFetchFilters = () => ({
    quality: qualityFilter.value,
    version: versionFilter.value,
    style: styleFilter.value,
    label: labelFilter.value,
    source: obtainFilter.value,
    sourceDetail: sourceDetailFilter.value,
    ability: abilityFilter.value,
    variations: variationFilter.value,
  })

  const catalogListingQuery = computed(() => ({
    entity: 'outfit' as const,
    filters: buildOutfitFetchFilters(),
    page: currentPage.value,
    pageSize: pageSize.value,
    ownershipMode: wardrobeFilter.value,
    regionScope: activeRegionScope.value,
  }))

  const {
    data: compendiumData,
    pending: isListingPending,
    status: requestStatus,
    error,
    refresh: loadData,
    fetchMatchingIds: fetchMatchingOutfitIds,
    fetchOutfitRelations,
  } = await useCatalogListing<OutfitListEntry>({
    key: cacheKey,
    query: catalogListingQuery,
    wardrobe: {
      initialized: wardrobeInitialized,
      storageError,
      ownedItemIds,
      init: initWardrobe,
      getOutfitProgress,
    },
    onWardrobeModeError: (nextError) => {
      wardrobeModeError.value = nextError
    },
  })

  const outfitFacetKey = computed(() =>
    JSON.stringify({
      ...buildOutfitFetchFilters(),
      wardrobe: wardrobeFilter.value,
      wardrobeReady: wardrobeInitialized.value,
      wardrobeVersion: wardrobeMutationVersion.value,
      region: activeRegionScope.value,
      sourceGroups: sourceGroupsReady.value,
    })
  )
  const { entriesByFilter: outfitFacetEntries, ready: outfitFacetsReady } =
    await useCatalogListingFacets({
      key: () => outfitFacetKey.value,
      query: () => ({
        entity: 'outfit',
        filters: buildOutfitFetchFilters(),
        page: 1,
        pageSize: Number.MAX_SAFE_INTEGER,
        ownershipMode: wardrobeInitialized.value ? wardrobeFilter.value : 'all',
        regionScope: activeRegionScope.value,
        wardrobe: { getOutfitProgress },
      }),
      filterKeys: [
        'quality',
        'version',
        'style',
        'label',
        'source',
        'sourceDetail',
        'ability',
        'variations',
        'ownershipMode',
      ],
    })

  const getOutfitFacetEntries = (filter: string) =>
    outfitFacetEntries.value[filter] ?? []
  watchEffect(() => {
    if (!outfitFacetsReady.value) {
      outfitApplicableSources.value = null
      outfitApplicableSourceDetails.value = null
      return
    }

    const candidates = allObtainOptions.value.map(
      (option) => option.value as string
    )
    const entries = getOutfitFacetEntries('source')
    outfitApplicableSources.value = new Set(
      candidates.filter((value) =>
        hasCatalogSourceFacetValue(entries, value, 'outfit')
      )
    )
    const detailEntries = getOutfitFacetEntries('sourceDetail')
    outfitApplicableSourceDetails.value = new Set(
      getSourceDetails('outfit')
        .filter((detail) =>
          detailEntries.some((entry) =>
            matchesSourceDetailFilter(
              entry,
              { source: detail.source, sourceDetail: detail.key },
              'outfit'
            )
          )
        )
        .map((detail) => `${detail.source}:${detail.key}`)
    )
  })
  // The server has no ability data, so it renders the dropdown empty
  const isMounted = useMounted()
  const abilityTreeOptions = computed(() =>
    buildAbilityTreeOptions({
      index: catalogIndex.index.value,
      facetEntries: outfitFacetsReady.value
        ? getOutfitFacetEntries('ability')
        : null,
      t,
    })
  )
  const outfitQualityOptions = computed(() => {
    return [8, 5, 4, 3]
  })
  const outfitUnavailableQualities = computed(() =>
    outfitFacetsReady.value
      ? outfitQualityOptions.value.filter(
          (quality) =>
            !hasCatalogQualityFacetValue(
              getOutfitFacetEntries('quality'),
              quality
            )
        )
      : []
  )
  const outfitUnavailableVariations = computed(() =>
    outfitFacetsReady.value
      ? (
          ['base', 'all', 'evo1', 'evo2', 'evo3', 'all-evos', 'glowup'] as const
        ).filter(
          (value) =>
            !hasCatalogVariationFacetValue(
              getOutfitFacetEntries('variations'),
              value,
              'outfit'
            )
        )
      : []
  )

  const entries = computed(() => {
    const data = (compendiumData.value?.data || []) as OutfitListEntry[]
    const outfitItems =
      (
        compendiumData.value as {
          wardrobeOutfitItems?: Record<string, number[]>
        } | null
      )?.wardrobeOutfitItems ?? {}

    return data.map((entry) => ({
      id: entry.id,
      quality: entry.quality,
      name: t(`outfit.${entry.id}.name`),
      styleKey: entry.style ? resolveStyleKeyFromI18nKey(entry.style) : null,
      itemIds: outfitItems[entry.id] ?? [],
      progress: outfitItems[entry.id]
        ? getOutfitProgress(outfitItems[entry.id]!)
        : null,
    }))
  })
  useCompendiumBrowseSource({
    entity: 'outfit',
    pageIds: () => entries.value.map((entry) => entry.id),
    fetchIds: () => fetchMatchingOutfitIds(),
  })
  const loading = computed(() =>
    isListingInitialLoading({
      error: error.value,
      entryCount: entries.value.length,
      pending: isListingPending.value,
      status: requestStatus.value,
    })
  )
  const entryCountLabels = computed(() => ({
    singular: t('common.outfit'),
    plural: t('common.outfits'),
  }))
  const totalItems = computed(() => compendiumData.value?.total || 0)
  const wardrobeFilterOptions = computed<IconSelectOption[]>(() => [
    {
      label: t('common.all'),
      value: 'all',
      icon: DotCircle,
    },
    ...(['owned', 'partial', 'missing'] as const).map((value) => ({
      label: t(
        value === 'partial'
          ? 'wardrobe.filters.partial'
          : `wardrobe.status.${value}`
      ),
      value,
      icon:
        value === 'owned'
          ? CheckCircle
          : value === 'partial'
            ? Adjust
            : TimesCircle,
      class: listingFacetOptionClass(
        !outfitFacetsReady.value ||
          !wardrobeInitialized.value ||
          getOutfitFacetEntries('ownershipMode').some((entry) => {
            const itemIds = filterCatalogIdsByRegionScope(
              'item',
              catalogIndex.index.value?.outfitItemsById.get(entry.id) ?? [],
              activeRegionScope.value
            )
            const status = getOutfitProgress(itemIds).status
            return value === 'owned'
              ? status === 'owned' || status === 'partial'
              : status === value
          })
      ),
    })),
  ])
  const renderWardrobeFilterOptionLabel = (option: SelectOption) => {
    const { icon } = option as IconSelectOption
    return h('div', { class: 'flex items-center gap-2' }, [
      h(NIcon, { size: 16 }, { default: () => h(icon) }),
      h('span', null, String(option.label ?? '')),
    ])
  }
  const TIER_ENTRY_LIMIT = 200
  const isTierlistDisabled = computed(
    () =>
      editMode.value ||
      loading.value ||
      !!error.value ||
      totalItems.value > TIER_ENTRY_LIMIT
  )

  const currentListingPath = computed(() => {
    const qualitySlug = resolveSeoOutfitQualitySlug(qualityFilter.value)
    if (qualitySlug) {
      return {
        path: `/outfits/quality/${qualitySlug}`,
        primaryFilter: 'quality' as OutfitListingPrimaryFilter,
      }
    }

    const versionSlug = resolveSeoVersionSlug(versionFilter.value)
    if (versionSlug) {
      return {
        path: `/outfits/version/${versionSlug}`,
        primaryFilter: 'version' as OutfitListingPrimaryFilter,
      }
    }

    const styleSlug = resolveSeoStyleSlug(styleFilter.value)
    if (styleSlug) {
      return {
        path: `/outfits/style/${styleSlug}`,
        primaryFilter: 'style' as OutfitListingPrimaryFilter,
      }
    }

    const labelSlug = resolveSeoTagSlug(labelFilter.value)
    if (labelSlug) {
      return {
        path: `/outfits/tag/${labelSlug}`,
        primaryFilter: 'label' as OutfitListingPrimaryFilter,
      }
    }

    const sourceSlug = resolveSeoOutfitSourceSlug(obtainFilter.value)
    if (sourceSlug) {
      return {
        path: `/outfits/source/${sourceSlug}`,
        primaryFilter: 'source' as OutfitListingPrimaryFilter,
      }
    }

    return {
      path: '/outfits',
      primaryFilter: null,
    }
  })
  const compendiumSection = 'outfits' as const
  const compendiumSectionOptions = computed<IconSelectOption[]>(() => [
    { label: t('common.outfits'), value: 'outfits', icon: Tshirt },
    { label: t('common.items'), value: 'items', icon: ListAlt },
    { label: t('common.makeups'), value: 'makeups', icon: PaintBrush },
    { label: t('common.momo'), value: 'momo', icon: Paw },
    { label: t('common.props'), value: 'props', icon: Box },
  ])
  const renderCompendiumSectionOptionLabel = (option: SelectOption) => {
    const { icon } = option as IconSelectOption
    return h('div', { class: 'flex items-center gap-2' }, [
      h(NIcon, { size: 16 }, { default: () => h(icon) }),
      h('span', null, String(option.label ?? '')),
    ])
  }

  const buildListingQuery = ({
    primaryFilter = null,
    includePage = true,
  }: BuildListingQueryOptions = {}) => ({
    ...(primaryFilter !== 'quality' &&
      qualityFilter.value && { quality: qualityFilter.value }),
    ...(primaryFilter !== 'version' &&
      versionFilter.value && { version: versionFilter.value }),
    ...(primaryFilter !== 'style' &&
      styleFilter.value && { style: styleFilter.value }),
    ...(primaryFilter !== 'label' &&
      labelFilter.value && { label: labelFilter.value }),
    ...(primaryFilter !== 'source' &&
      obtainFilter.value && { source: obtainFilter.value }),
    ...(sourceDetailFilter.value && {
      sourceDetail: sourceDetailFilter.value,
    }),
    ...(abilityFilter.value && { ability: abilityFilter.value }),
    ...(variationFilter.value !== 'base' && {
      variations: variationFilter.value,
    }),
    ...(wardrobeFilter.value !== 'all' && { wardrobe: wardrobeFilter.value }),
    ...(includePage && currentPage.value > 1 && { page: currentPage.value }),
  })
  const buildMakeupListingQuery = ({
    includePage = true,
  }: {
    includePage?: boolean
  } = {}) => ({
    ...(qualityFilter.value !== null && { quality: qualityFilter.value }),
    ...(versionFilter.value && { version: versionFilter.value }),
    ...(styleFilter.value && { style: styleFilter.value }),
    ...(obtainFilter.value && { source: obtainFilter.value }),
    ...(sourceDetailFilter.value && {
      sourceDetail: sourceDetailFilter.value,
    }),
    ...(variationFilter.value !== 'base' && {
      variations: variationFilter.value,
    }),
    ...(wardrobeFilter.value !== 'all' && { wardrobe: wardrobeFilter.value }),
    ...(includePage && currentPage.value > 1 && { page: currentPage.value }),
  })

  const buildTierlistQuery = () => ({
    mode: 'outfits',
    ...(qualityFilter.value !== null && { quality: qualityFilter.value }),
    ...(versionFilter.value && { version: versionFilter.value }),
    ...(styleFilter.value && { style: styleFilter.value }),
    ...(labelFilter.value && { label: labelFilter.value }),
    ...(obtainFilter.value && { source: obtainFilter.value }),
    ...(sourceDetailFilter.value && {
      sourceDetail: sourceDetailFilter.value,
    }),
    ...(variationFilter.value !== 'base' && {
      variations: variationFilter.value,
    }),
    ...(wardrobeFilter.value !== 'all' && { wardrobe: wardrobeFilter.value }),
    ...(abilityFilter.value && { ability: abilityFilter.value }),
  })

  const goToTierlist = () => {
    if (isTierlistDisabled.value) return

    navigateTo(
      localePath({
        path: '/tierlist',
        query: buildTierlistQuery(),
      })
    )
  }

  const toggleEditMode = () => {
    editMode.value = !editMode.value
    if (!editMode.value) {
      clearSelection()
    }
  }

  const editFromOutfitExport = () => {
    outfitExportOpen.value = false
    editMode.value = true
  }

  const isOutfitBatchSelected = (outfitId: number) =>
    batchScope.value === 'selected'
      ? selectedOutfitIds.value.has(outfitId)
      : true

  const materializeVisibleOutfitSelection = () => {
    selectedOutfitIds.value = new Set(entries.value.map((entry) => entry.id))
    batchScope.value = 'selected'
  }

  const updateOutfitSelection = (outfitId: number, checked: boolean) => {
    if (batchScope.value !== 'selected') {
      materializeVisibleOutfitSelection()
    }

    const nextSelection = new Set(selectedOutfitIds.value)
    if (checked) {
      nextSelection.add(outfitId)
    } else {
      nextSelection.delete(outfitId)
    }
    selectedOutfitIds.value = nextSelection
  }

  const clearSelection = () => {
    selectedOutfitIds.value = new Set()
    batchScope.value = 'selected'
  }

  const getVariantMarkOptions = (
    glowUpOwned: boolean
  ): WardrobeVariantMarkOption[] => [
    { key: 'base', label: t('wardrobe.actions.base') },
    { key: 'evo1', label: t('banner.outfit.level.2') },
    { key: 'evo2', label: t('banner.outfit.level.3') },
    { key: 'evo3', label: t('banner.outfit.level.4') },
    { key: 'divider-glowup', type: 'divider' },
    {
      key: 'glowup',
      owned: glowUpOwned,
      label: t(
        glowUpOwned
          ? 'wardrobe.actions.unmark_glowup'
          : 'wardrobe.actions.mark_glowup'
      ),
    },
    { key: 'divider-bulk', type: 'divider' },
    { key: 'complete-set', label: t('wardrobe.actions.mark_all') },
    { key: 'unmark-all', label: t('wardrobe.actions.unmark_all') },
  ]
  const selectedVariationMarkOptions = computed<WardrobeVariantMarkOption[]>(
    () => [
      {
        key: 'mark-current-owned',
        label: t('wardrobe.actions.mark_selected_owned'),
      },
      { key: 'unmark-current', label: t('wardrobe.actions.unmark_selected') },
    ]
  )

  const isVariantMarkApplicableToQuality = (key: string, quality: number) => {
    if (quality < 4) return false
    if (key === 'evo2' || key === 'evo3') return quality >= 5
    return true
  }
  const getApplicableVariantMarkOptions = (
    qualities: readonly number[],
    glowUpOwned: boolean
  ) =>
    qualities.length > 0
      ? getVariantMarkOptions(glowUpOwned).filter((option) =>
          qualities.every((quality) =>
            isVariantMarkApplicableToQuality(option.key, quality)
          )
        )
      : []
  const outfitQualityById = computed(
    () => new Map(entries.value.map((entry) => [entry.id, entry.quality]))
  )
  const resolveOutfitQuality = (outfitId: number) =>
    outfitQualityById.value.get(outfitId) ??
    catalogIndex.index.value?.outfitById.get(outfitId)?.quality ??
    null
  const getItemGroupIds = (itemId: number) =>
    getCatalogGroupIds(catalogIndex.index.value, 'item', itemId)
  const getOutfitGroupIds = (
    outfitId: number,
    index: CatalogLocalIndex | null = catalogIndex.index.value
  ) => getCatalogGroupIds(index, 'outfit', outfitId)
  const isOutfitGlowUpOwned = (
    itemIds: readonly number[],
    _quality: number
  ) => {
    if (itemIds.length === 0) return false
    return itemIds.every((itemId) =>
      getItemGroupIds(itemId).some(
        (relatedId) =>
          getItemVariantType(relatedId) === 'glowup' &&
          ownedItemIdSet.value.has(relatedId)
      )
    )
  }
  const outfitItemsByIdForMenu = computed(
    () => new Map(entries.value.map((entry) => [entry.id, entry.itemIds]))
  )
  const areOutfitGlowUpsOwned = (outfitIds: readonly number[]) =>
    outfitIds.length > 0 &&
    outfitIds.every((outfitId) => {
      const quality = resolveOutfitQuality(outfitId)
      const itemIds = outfitItemsByIdForMenu.value.get(outfitId) ?? []
      return (
        quality !== null &&
        itemIds.length > 0 &&
        isOutfitGlowUpOwned(itemIds, quality)
      )
    })
  const getSelectedOutfitQualities = () => {
    const qualities = Array.from(selectedOutfitIds.value).map(
      resolveOutfitQuality
    )
    return qualities.every((quality): quality is number => quality !== null)
      ? qualities
      : []
  }
  const batchOutfitQualities = computed(() => {
    if (batchScope.value === 'selected') return getSelectedOutfitQualities()
    if (batchScope.value === 'page')
      return entries.value.map((entry) => entry.quality)
    if (qualityFilter.value !== null && totalItems.value > 0) {
      return [qualityFilter.value]
    }
    return totalItems.value === entries.value.length
      ? entries.value.map((entry) => entry.quality)
      : []
  })
  const batchOutfitIdsForMenu = computed(() => {
    if (batchScope.value === 'selected') {
      return Array.from(selectedOutfitIds.value)
    }
    if (batchScope.value === 'page') {
      return entries.value.map((entry) => entry.id)
    }
    return totalItems.value === entries.value.length
      ? entries.value.map((entry) => entry.id)
      : []
  })
  const batchVariationMarkOptions = computed(() =>
    variationFilter.value === 'base'
      ? getApplicableVariantMarkOptions(
          batchOutfitQualities.value,
          areOutfitGlowUpsOwned(batchOutfitIdsForMenu.value)
        )
      : selectedVariationMarkOptions.value
  )
  const getOutfitVariationMarkOptions = (entry: {
    itemIds: readonly number[]
    quality: number
  }) =>
    getApplicableVariantMarkOptions(
      [entry.quality],
      isOutfitGlowUpOwned(entry.itemIds, entry.quality)
    )
  const getVariantMarkMaxRank = (key: WardrobeVariantMarkKey) => {
    if (key === 'base') return 0
    if (key === 'glowup') return 1
    if (key === 'evo1') return 2
    if (key === 'evo2') return 3
    if (key === 'evo3') return 4
    return 0
  }
  const getEvoLevel = (variantType: VariantType) => {
    if (variantType === 'evo1') return 1
    if (variantType === 'evo2') return 2
    if (variantType === 'evo3') return 3
    return null
  }
  const getOutfitIdsForVariantMark = async (
    outfitIds: readonly number[],
    key: string
  ) => {
    await catalogIndex.load(['outfits', 'outfitItems'])
    const index = catalogIndex.index.value
    const variantKey = key as WardrobeVariantMarkKey

    return outfitIds.flatMap((outfitId) => {
      const relatedIds = getOutfitGroupIds(outfitId, index)
      const maxRank = getVariantMarkMaxRank(variantKey)
      if (variantKey === 'complete-set') return relatedIds

      return relatedIds.filter((relatedId) => {
        const variantType = getOutfitVariantType(String(relatedId))
        return variantKey === 'glowup'
          ? variantType === 'base' || variantType === 'glowup'
          : variantType !== 'glowup' &&
              getOutfitVariantRank(variantType) <= maxRank
      })
    })
  }
  const getOutfitIdsForVariantMarkClear = async (
    outfitIds: readonly number[],
    key: string
  ) => {
    await catalogIndex.load(['outfits', 'outfitItems'])
    const index = catalogIndex.index.value
    const variantKey = key as WardrobeVariantMarkKey
    const maxRank = getVariantMarkMaxRank(variantKey)
    if (
      !Number.isFinite(maxRank) ||
      variantKey === 'glowup' ||
      variantKey === 'complete-set'
    ) {
      return []
    }

    return Array.from(
      new Set(
        outfitIds.flatMap((outfitId) => {
          return getOutfitGroupIds(outfitId, index).filter((relatedId) => {
            const variantType = getOutfitVariantType(String(relatedId))
            return (
              variantType !== 'glowup' &&
              getOutfitVariantRank(variantType) > maxRank
            )
          })
        })
      )
    )
  }
  const getOutfitIdsForVariantUnmark = async (outfitIds: readonly number[]) => {
    await catalogIndex.load(['outfits', 'outfitItems'])
    const index = catalogIndex.index.value

    return Array.from(
      new Set(
        outfitIds.flatMap((outfitId) => {
          const minRank = getOutfitVariantRank(
            getOutfitVariantType(String(outfitId))
          )
          return getOutfitGroupIds(outfitId, index).filter(
            (relatedId) =>
              getOutfitVariantRank(getOutfitVariantType(String(relatedId))) >=
              minRank
          )
        })
      )
    )
  }
  const getOutfitIdsForVariantFamilyUnmark = async (
    outfitIds: readonly number[]
  ) => {
    await catalogIndex.load(['outfits', 'outfitItems'])
    const index = catalogIndex.index.value

    return Array.from(
      new Set(
        outfitIds.flatMap((outfitId) => {
          return getOutfitGroupIds(outfitId, index)
        })
      )
    )
  }
  const getOutfitItemIdsForVariantMark = async (
    outfitIds: readonly number[],
    key: string
  ) => {
    const targetOutfitIds = await getOutfitIdsForVariantMark(outfitIds, key)
    const index = catalogIndex.index.value
    return normalizeWardrobeItemIds(
      targetOutfitIds.flatMap(
        (outfitId) => index?.outfitItemsById.get(outfitId) ?? []
      )
    )
  }
  const getOutfitItemIdsForVariantMarkClear = async (
    outfitIds: readonly number[],
    key: string
  ) => {
    const targetOutfitIds = await getOutfitIdsForVariantMarkClear(
      outfitIds,
      key
    )
    const index = catalogIndex.index.value
    return normalizeWardrobeItemIds(
      targetOutfitIds.flatMap(
        (outfitId) => index?.outfitItemsById.get(outfitId) ?? []
      )
    )
  }
  const getOutfitItemIdsForGlowUp = async (outfitIds: readonly number[]) => {
    await catalogIndex.load(['outfits', 'outfitItems'])
    const index = catalogIndex.index.value
    const targetOutfitIds = outfitIds.flatMap((outfitId) => {
      return getOutfitGroupIds(outfitId, index).filter(
        (relatedId) => getOutfitVariantType(String(relatedId)) === 'glowup'
      )
    })
    return normalizeWardrobeItemIds(
      targetOutfitIds.flatMap(
        (outfitId) => index?.outfitItemsById.get(outfitId) ?? []
      )
    )
  }
  const getOutfitItemIdsForVariantUnmark = async (
    outfitIds: readonly number[]
  ) => {
    const targetOutfitIds = await getOutfitIdsForVariantUnmark(outfitIds)
    const index = catalogIndex.index.value
    return normalizeWardrobeItemIds(
      targetOutfitIds.flatMap(
        (outfitId) => index?.outfitItemsById.get(outfitId) ?? []
      )
    )
  }
  const getOutfitItemIdsForVariantFamilyUnmark = async (
    outfitIds: readonly number[]
  ) => {
    const targetOutfitIds = await getOutfitIdsForVariantFamilyUnmark(outfitIds)
    const index = catalogIndex.index.value
    return normalizeWardrobeItemIds(
      targetOutfitIds.flatMap(
        (outfitId) => index?.outfitItemsById.get(outfitId) ?? []
      )
    )
  }
  const getOutfitItemIdsForCurrentMark = async (
    outfitIds: readonly number[]
  ) => {
    const regionScope = activeRegionScope.value
    await catalogIndex.load(['outfits', 'outfitItems'])
    const index = catalogIndex.index.value
    const targetOutfitIds = outfitIds.flatMap((outfitId) =>
      getOutfitOwnershipMarkIds(index, outfitId)
    )

    return normalizeWardrobeItemIds(
      filterCatalogIdsByRegionScope(
        'item',
        targetOutfitIds.flatMap(
          (outfitId) => index?.outfitItemsById.get(outfitId) ?? []
        ),
        regionScope
      )
    )
  }

  const getWardrobeSelectionCheckboxTheme = (quality: number) => {
    const color = getQualityColor(quality)
    return {
      color: `${color}22`,
      colorChecked: color,
      border: `1px solid ${color}AA`,
      borderChecked: `1px solid ${color}`,
      borderFocus: `1px solid ${color}`,
      boxShadowFocus: 'none',
      checkMarkColor: '#ffffff',
    }
  }

  const setOutfitToggleLoading = (outfitId: number, loading: boolean) => {
    const nextIds = new Set(togglingOutfitIds.value)
    if (loading) {
      nextIds.add(outfitId)
    } else {
      nextIds.delete(outfitId)
    }
    togglingOutfitIds.value = nextIds
  }

  const isOutfitToggleLoading = (outfitId: number) =>
    togglingOutfitIds.value.has(outfitId)

  const getOutfitEvoLevel = (itemIds: readonly number[], quality: number) => {
    if (quality < 4 || itemIds.length === 0) return null

    return (
      (['evo3', 'evo2', 'evo1'] as const)
        .map((variantType) => ({
          variantType,
          level: getEvoLevel(variantType),
        }))
        .find(({ variantType }) =>
          itemIds.every((itemId) =>
            getItemGroupIds(itemId).some(
              (relatedId) =>
                getItemVariantType(relatedId) === variantType &&
                ownedItemIdSet.value.has(relatedId)
            )
          )
        )?.level ?? null
    )
  }

  const getOutfitWardrobeStatus = (entry: {
    progress?: WardrobeOutfitProgress | null
    itemIds: readonly number[]
    quality: number
  }) => {
    if (!entry.progress) return null
    if (getOutfitEvoLevel(entry.itemIds, entry.quality)) return 'evo-owned'
    if (isOutfitGlowUpOwned(entry.itemIds, entry.quality)) {
      return 'glowup-owned'
    }
    return entry.progress.status === 'missing' ? null : entry.progress.status
  }
  const getVisibleOutfitWardrobeStatus = (entry: {
    progress?: WardrobeOutfitProgress | null
    itemIds: readonly number[]
    quality: number
  }) => {
    if (!entry.progress) return null
    if (variationFilter.value === 'base') {
      return getOutfitWardrobeStatus(entry)
    }
    return entry.progress.status === 'missing' ? null : entry.progress.status
  }
  const getOutfitWardrobeDisplayStatus = (entry: {
    progress?: WardrobeOutfitProgress | null
    itemIds: readonly number[]
    quality: number
  }) => {
    const status = getVisibleOutfitWardrobeStatus(entry)
    return variationFilter.value === 'base' ||
      (status !== 'evo-owned' && status !== 'glowup-owned')
      ? status
      : 'owned'
  }

  const prepareOutfitExport = async () => {
    const request = ++outfitExportRequest
    const listingKey = cacheKey.value
    const selectedLocale = locale.value
    const { sourcePreset, version, ownership } = outfitExportFilters.value
    const preset =
      sourcePreset === 'current'
        ? null
        : OUTFIT_POSTER_SOURCE_PRESETS[sourcePreset]
    const listingQuery = catalogListingQuery.value
    outfitExportLoading.value = true
    outfitExportLoadError.value = false

    try {
      const { ids, outfitItems } = await fetchMatchingOutfitIds({
        ...listingQuery,
        ownershipMode: ownership,
        filters: {
          ...listingQuery.filters,
          version,
          variations: 'base',
          ...(preset ? { ...preset, quality: null } : {}),
        },
      })
      if (request !== outfitExportRequest) return
      const index = catalogIndex.index.value
      if (
        !index ||
        listingKey !== cacheKey.value ||
        selectedLocale !== locale.value
      ) {
        throw new Error('Outfit listing changed while preparing the poster')
      }

      const canShowProgress = isWardrobeReady.value
      const excludedOutfitIds =
        sourcePreset === 'limited'
          ? getLimitedBannerSourceDetailOutfitIds('4star-accompanying')
          : null
      const hasMissingVersionFilter = isListingMissingFilterValue(version)
      const titleHighlight =
        sourcePreset !== 'current'
          ? t(OUTFIT_POSTER_SOURCE_LABEL_KEYS[sourcePreset])
          : (getSourceDetailFilterLabel(sourceDetailFilter.value) ??
            getSourceFilterLabel(obtainFilter.value) ??
            getQualityFilterLabel(qualityFilter.value) ??
            (hasMissingVersionFilter ? getVersionFilterLabel(version) : null) ??
            getStyleFilterLabel(styleFilter.value) ??
            getTagFilterLabel(labelFilter.value) ??
            getAbilityFilterLabel(abilityFilter.value))

      outfitExportSnapshot.value = {
        titleHighlight,
        version: hasMissingVersionFilter ? null : version,
        showProgress: canShowProgress && !hideOwnershipStatus.value,
        entries: ids.flatMap((id) => {
          if (excludedOutfitIds?.has(id)) return []

          const outfit = index.outfitById.get(id)
          if (!outfit) return []

          const itemIds = outfitItems?.[String(id)] ?? []
          const progress =
            canShowProgress && itemIds.length
              ? getOutfitProgress(itemIds)
              : null
          const evoLevel = progress
            ? getOutfitEvoLevel(itemIds, outfit.quality)
            : null
          return [
            {
              id,
              name: t(`outfit.${id}.name`),
              quality: outfit.quality,
              progress,
              evoLevel,
            },
          ]
        }),
      }
    } catch (error) {
      if (request !== outfitExportRequest) return
      console.error('Outfit poster preparation failed:', error)
      outfitExportLoadError.value = true
    } finally {
      if (request === outfitExportRequest) outfitExportLoading.value = false
    }
  }

  const openOutfitExport = () => {
    outfitExportFilters.value = {
      sourcePreset: 'current',
      version: versionFilter.value,
      ownership: 'owned',
    }
    outfitExportOpen.value = true
    void prepareOutfitExport()
  }

  const updateOutfitExportFilters = (
    filters: OutfitCollectionPosterFilters
  ) => {
    outfitExportFilters.value = filters
    void prepareOutfitExport()
  }

  watch(
    outfitExportOpen,
    (open) => {
      if (open) return
      outfitExportRequest += 1
      outfitExportSnapshot.value = null
    },
    { flush: 'sync' }
  )
  watch(
    activeSlot,
    () => {
      outfitExportOpen.value = false
    },
    { flush: 'sync' }
  )

  const toggleVisibleOutfitOwned = async (outfitId: number) => {
    if (isOutfitToggleLoading(outfitId)) return

    const entry = entries.value.find((candidate) => candidate.id === outfitId)
    if (!entry) return

    setOutfitToggleLoading(outfitId, true)
    try {
      const itemIds = entry.itemIds.length
        ? entry.itemIds
        : getOutfitItemIdsFromRecord([outfitId], await fetchOutfitRelations())
      if (itemIds.length === 0) return

      const entryWithProgress = {
        ...entry,
        itemIds,
        progress: getOutfitProgress(itemIds),
      }

      if (getVisibleOutfitWardrobeStatus(entryWithProgress)) {
        if (variationFilter.value !== 'base') {
          await markOutfitOwned(itemIds, false)
          return
        }

        const relatedItemIds = await getOutfitItemIdsForVariantUnmark([
          outfitId,
        ])
        if (relatedItemIds.length > 0) {
          await markOutfitOwned(relatedItemIds, false)
        }
        return
      }

      const markItemIds =
        variationFilter.value !== 'base'
          ? await getOutfitItemIdsForCurrentMark([outfitId])
          : itemIds
      if (markItemIds.length > 0) {
        await markOutfitOwned(markItemIds, true)
      }
    } catch {
      message.error(t('wardrobe.error.save'))
    } finally {
      setOutfitToggleLoading(outfitId, false)
    }
  }

  const markVisibleOutfitVariantOwned = async (
    outfitId: number,
    key: string
  ) => {
    if (isOutfitToggleLoading(outfitId)) return

    setOutfitToggleLoading(outfitId, true)
    try {
      const entry = entries.value.find((candidate) => candidate.id === outfitId)
      const currentItemIds =
        entry && entry.itemIds.length
          ? entry.itemIds
          : getOutfitItemIdsFromRecord([outfitId], await fetchOutfitRelations())

      if (key === 'mark-current-owned') {
        const itemIds = await getOutfitItemIdsForCurrentMark([outfitId])
        if (itemIds.length > 0) {
          await markOutfitOwned(itemIds, true)
        }
        return
      }
      if (key === 'unmark-current') {
        if (currentItemIds.length > 0) {
          await markOutfitOwned(currentItemIds, false)
        }
        return
      }
      if (key === 'unmark-all') {
        const itemIds = await getOutfitItemIdsForVariantFamilyUnmark([outfitId])
        if (itemIds.length > 0) {
          await markOutfitOwned(itemIds, false)
        }
        return
      }

      if (key === 'glowup') {
        const glowUpItemIds = await getOutfitItemIdsForGlowUp([outfitId])
        if (
          glowUpItemIds.length > 0 &&
          glowUpItemIds.every((itemId) => ownedItemIdSet.value.has(itemId))
        ) {
          await markOutfitOwned(glowUpItemIds, false)
          return
        }
      }

      const itemIds = await getOutfitItemIdsForVariantMark([outfitId], key)
      const clearItemIds = await getOutfitItemIdsForVariantMarkClear(
        [outfitId],
        key
      )
      if (itemIds.length > 0) {
        await markOutfitOwned(itemIds, true)
      }
      if (clearItemIds.length > 0) {
        await markOutfitOwned(clearItemIds, false)
      }
    } catch {
      message.error(t('wardrobe.error.save'))
    } finally {
      setOutfitToggleLoading(outfitId, false)
    }
  }

  const isListingCardControlClick = (event: MouseEvent | KeyboardEvent) => {
    const target = event.target
    const control =
      target instanceof HTMLElement
        ? target.closest('button, input, label, [role="button"]')
        : null
    return control !== null && control !== event.currentTarget
  }

  const handleOutfitCardClick = (
    outfitId: number,
    event: MouseEvent | KeyboardEvent
  ) => {
    if (isListingCardControlClick(event)) return

    if (editMode.value) {
      updateOutfitSelection(outfitId, !isOutfitBatchSelected(outfitId))
      return
    }

    navigateTo(localePath(getOutfitDetailPath(outfitId)))
  }

  const getOutfitItemIdsFromRecord = (
    outfitIds: number[],
    outfitItems: Record<string, number[]>
  ) => outfitIds.flatMap((outfitId) => outfitItems[String(outfitId)] ?? [])

  const getVisibleOutfitItems = () =>
    Object.fromEntries(
      entries.value.map((entry) => [String(entry.id), entry.itemIds])
    )

  const getBatchOutfitIds = async () => {
    if (batchScope.value === 'selected') {
      return Array.from(selectedOutfitIds.value)
    }

    if (batchScope.value === 'page') {
      return entries.value.map((entry) => entry.id)
    }

    const idResponse = await fetchMatchingOutfitIds()
    return idResponse.ids
  }

  const getBatchOutfitItemIds = async () => {
    if (batchScope.value === 'selected') {
      const outfitIds = Array.from(selectedOutfitIds.value)
      const visibleOutfitItems = getVisibleOutfitItems()
      const missingRelations = outfitIds.some(
        (outfitId) => !visibleOutfitItems[String(outfitId)]?.length
      )
      return getOutfitItemIdsFromRecord(
        outfitIds,
        missingRelations ? await fetchOutfitRelations() : visibleOutfitItems
      )
    }

    if (batchScope.value === 'page') {
      const outfitIds = entries.value.map((entry) => entry.id)
      return getOutfitItemIdsFromRecord(outfitIds, getVisibleOutfitItems())
    }

    const idResponse = await fetchMatchingOutfitIds()
    return getOutfitItemIdsFromRecord(
      idResponse.ids,
      idResponse.outfitItems ?? (await fetchOutfitRelations())
    )
  }

  const confirmBroadOutfitChange = (owned: boolean, itemCount: number) =>
    new Promise<boolean>((resolve) => {
      dialog.warning({
        title: t('common.confirm'),
        content: owned
          ? t('wardrobe.confirm.all_owned', { count: itemCount })
          : t('wardrobe.confirm.outfit_unowned', { count: itemCount }),
        positiveText: t('common.confirm'),
        negativeText: t('common.cancel'),
        onPositiveClick: () => resolve(true),
        onNegativeClick: () => resolve(false),
        onClose: () => resolve(false),
      })
    })

  const applyBatchOwnership = async (owned: boolean) => {
    try {
      const itemIds = normalizeWardrobeItemIds(
        owned
          ? variationFilter.value === 'base'
            ? await getBatchOutfitItemIds()
            : await getOutfitItemIdsForCurrentMark(await getBatchOutfitIds())
          : await getOutfitItemIdsForVariantUnmark(await getBatchOutfitIds())
      )
      if (itemIds.length === 0) return

      if (
        (batchScope.value === 'all' || !owned) &&
        !(await confirmBroadOutfitChange(owned, itemIds.length))
      ) {
        return
      }

      await markOutfitOwned(itemIds, owned)
      if (batchScope.value === 'selected') {
        clearSelection()
      }
    } catch {
      message.error(t('wardrobe.error.save'))
    }
  }

  const applyBatchVariantOwnership = async (key: string) => {
    try {
      const outfitIds = await getBatchOutfitIds()
      if (outfitIds.length === 0) return

      if (key === 'mark-current-owned' || key === 'unmark-current') {
        const owned = key === 'mark-current-owned'
        const itemIds = normalizeWardrobeItemIds(
          owned
            ? await getOutfitItemIdsForCurrentMark(outfitIds)
            : await getBatchOutfitItemIds()
        )
        if (itemIds.length === 0) return

        if (
          batchScope.value === 'all' &&
          !(await confirmBroadOutfitChange(owned, itemIds.length))
        ) {
          return
        }

        await markOutfitOwned(itemIds, owned)
        if (batchScope.value === 'selected') {
          clearSelection()
        }
        return
      }

      if (key === 'unmark-all') {
        const itemIds = await getOutfitItemIdsForVariantFamilyUnmark(outfitIds)
        if (itemIds.length === 0) return

        if (
          batchScope.value === 'all' &&
          !(await confirmBroadOutfitChange(false, itemIds.length))
        ) {
          return
        }

        await markOutfitOwned(itemIds, false)
        if (batchScope.value === 'selected') {
          clearSelection()
        }
        return
      }

      if (key === 'glowup') {
        const glowUpItemIds = await getOutfitItemIdsForGlowUp(outfitIds)
        if (
          glowUpItemIds.length > 0 &&
          glowUpItemIds.every((itemId) => ownedItemIdSet.value.has(itemId))
        ) {
          if (
            batchScope.value === 'all' &&
            !(await confirmBroadOutfitChange(false, glowUpItemIds.length))
          ) {
            return
          }

          await markOutfitOwned(glowUpItemIds, false)
          if (batchScope.value === 'selected') {
            clearSelection()
          }
          return
        }
      }

      const itemIds = await getOutfitItemIdsForVariantMark(outfitIds, key)
      const clearItemIds = await getOutfitItemIdsForVariantMarkClear(
        outfitIds,
        key
      )
      const affectedItemIds = normalizeWardrobeItemIds([
        ...itemIds,
        ...clearItemIds,
      ])
      if (affectedItemIds.length === 0) return

      if (
        batchScope.value === 'all' &&
        !(await confirmBroadOutfitChange(true, affectedItemIds.length))
      ) {
        return
      }

      if (itemIds.length > 0) {
        await markOutfitOwned(itemIds, true)
      }
      if (clearItemIds.length > 0) {
        await markOutfitOwned(clearItemIds, false)
      }
      if (batchScope.value === 'selected') {
        clearSelection()
      }
    } catch {
      message.error(t('wardrobe.error.save'))
    }
  }

  const handleCompendiumSectionChange = (value: string) => {
    const nextSection = value as CompendiumSection
    if (nextSection === 'outfits') return

    if (nextSection === 'props') {
      navigateTo(
        localePath({
          path: '/props',
          query: buildCompendiumSwitchQuery('outfits', nextSection, {
            quality: qualityFilter.value,
            version: versionFilter.value,
            source: obtainFilter.value,
            wardrobe: wardrobeFilter.value,
          }),
        })
      )
      return
    }

    if (nextSection === 'items') {
      navigateTo(
        localePath({
          path: '/items',
          query: buildListingQuery({ includePage: false }),
        })
      )
      return
    }

    if (nextSection === 'momo') {
      navigateTo(
        localePath({
          path: '/momo',
          query: buildCompendiumSwitchQuery('outfits', nextSection, {
            quality: qualityFilter.value,
            version: versionFilter.value,
            source: obtainFilter.value,
            wardrobe: wardrobeFilter.value,
          }),
        })
      )
      return
    }

    navigateTo(
      localePath({
        path: '/makeups',
        query: buildMakeupListingQuery({ includePage: false }),
      })
    )
  }

  const { syncRoute } = useListingHistory(currentPage)
  const syncListingRoute = () =>
    syncRoute(() => {
      const listingPath = currentListingPath.value
      return {
        path: localePath(listingPath.path),
        query: {
          ...buildListingQuery({ primaryFilter: listingPath.primaryFilter }),
          ...(route.query.poster === '1' && !outfitExportOpen.value
            ? { poster: '1' }
            : {}),
        },
      }
    })

  watch(qualityFilter, () => {
    currentPage.value = 1
  })

  watch(versionFilter, () => {
    currentPage.value = 1
  })

  watch(styleFilter, () => {
    currentPage.value = 1
  })

  watch(labelFilter, () => {
    currentPage.value = 1
  })

  watch(obtainFilter, () => {
    currentPage.value = 1
    sourceDetailFilter.value = resolveSourceDetailFilterValue(
      sourceDetailFilter.value,
      obtainFilter.value,
      'outfit'
    )
  })

  watch(sourceDetailFilter, () => {
    currentPage.value = 1
  })

  watch(abilityFilter, () => {
    currentPage.value = 1
  })

  watch(
    () => route.query.ability,
    () => {
      const nextAbility = resolveRouteAbilityFilter()
      if (nextAbility !== abilityFilter.value) {
        abilityFilter.value = nextAbility
      }
    }
  )

  watch(variationFilter, () => {
    currentPage.value = 1
  })

  watch(wardrobeFilter, () => {
    currentPage.value = 1
  })

  watch(selectionFilterKey, () => {
    if (editMode.value) {
      clearSelection()
    }
  })

  watch(
    [
      routeSourceFilter,
      () => route.query.source,
      () => route.query.obtain,
      () => route.query.sourceDetail,
    ],
    () => {
      const nextSource = resolveRouteSourceFilter()
      if (nextSource !== obtainFilter.value) {
        obtainFilter.value = nextSource
      }
      const nextSourceDetail = resolveRouteSourceDetailFilter(nextSource)
      if (nextSourceDetail !== sourceDetailFilter.value) {
        sourceDetailFilter.value = nextSourceDetail
      }
    }
  )

  watch([routeQualityFilter, () => route.query.quality], () => {
    const nextQuality = resolveRouteQualityFilter()
    if (nextQuality !== qualityFilter.value) {
      qualityFilter.value = nextQuality
    }
  })

  watch([routeVersionFilter, () => route.query.version], () => {
    const nextVersion = resolveRouteVersionFilter()
    if (nextVersion !== versionFilter.value) {
      versionFilter.value = nextVersion
    }
  })

  watch([routeStyleFilter, () => route.query.style], () => {
    const nextStyle = resolveRouteStyleFilter()
    if (nextStyle !== styleFilter.value) {
      styleFilter.value = nextStyle
    }
  })

  watch([routeLabelFilter, () => route.query.label], () => {
    const nextLabel = resolveRouteLabelFilter()
    if (nextLabel !== labelFilter.value) {
      labelFilter.value = nextLabel
    }
  })

  watch(
    () => route.query.variations,
    () => {
      const nextVariations = resolveVariationFilter(
        route.query.variations?.toString() ?? null
      )
      if (nextVariations !== variationFilter.value) {
        variationFilter.value = nextVariations
      }
    }
  )

  watch(
    () => route.query.wardrobe,
    () => {
      const nextWardrobeFilter = resolveWardrobeFilter(
        route.query.wardrobe?.toString() ?? null
      )
      if (nextWardrobeFilter !== wardrobeFilter.value) {
        wardrobeFilter.value = nextWardrobeFilter
      }
    }
  )

  watch(
    [
      qualityFilter,
      versionFilter,
      styleFilter,
      labelFilter,
      obtainFilter,
      sourceDetailFilter,
      abilityFilter,
      variationFilter,
      wardrobeFilter,
      currentPage,
    ],
    () => {
      syncListingRoute()
    }
  )

  onMounted(() => {
    syncListingRoute()
  })

  watch(
    [() => route.query.poster, preferencesReady, loading],
    ([poster, ready, pending]) => {
      if (poster !== '1' || !ready || pending) return
      if (!outfitExportOpen.value) openOutfitExport()
      syncListingRoute()
    },
    { flush: 'post' }
  )

  const retryFetch = () => {
    loadData()
  }

  const retryWardrobeMode = () => {
    wardrobeModeError.value = null
    retryWardrobeStorage()
    loadData()
  }

  const clearFilters = () => {
    qualityFilter.value = null
    versionFilter.value = null
    styleFilter.value = null
    labelFilter.value = null
    obtainFilter.value = null
    sourceDetailFilter.value = null
    abilityFilter.value = null
    variationFilter.value = 'base'
    wardrobeFilter.value = 'all'
    currentPage.value = 1
  }

  const styleOptions = computed(() => [
    ...STYLE_DEFINITIONS.map((style) => ({
      label: t(style.i18nKey),
      value: style.key,
      class: listingFacetOptionClass(
        !outfitFacetsReady.value ||
          hasCatalogStyleFacetValue(getOutfitFacetEntries('style'), style.key)
      ),
    })),
    ...(SHOW_LISTING_MISSING_FILTER_OPTIONS
      ? [
          {
            label: t('compendium.missing_value'),
            value: LISTING_MISSING_FILTER_VALUE,
          },
        ]
      : []),
  ])

  const labelOptions = computed(() => [
    ...decorateListingFacetOptions(
      TAG_DEFINITIONS.map((tag) => ({
        label: t(tag.i18nKey),
        value: tag.key,
      })),
      (value) =>
        !outfitFacetsReady.value ||
        hasCatalogLabelFacetValue(getOutfitFacetEntries('label'), value)
    ),
    ...(SHOW_LISTING_MISSING_FILTER_OPTIONS
      ? [
          {
            label: t('compendium.missing_value'),
            value: LISTING_MISSING_FILTER_VALUE,
          },
        ]
      : []),
  ])

  const versionOptions = computed(() => [
    ...createVersionFilterOptions(
      availableVersions.value,
      (version) => getVersionFilterLabel(version) ?? version
    ).map((option) => ({
      ...option,
      class: listingFacetOptionClass(
        !outfitFacetsReady.value ||
          hasCatalogVersionFacetValue(
            getOutfitFacetEntries('version'),
            String(option.value),
            'outfit'
          )
      ),
    })),
    ...(SHOW_LISTING_MISSING_FILTER_OPTIONS
      ? [
          {
            label: t('compendium.missing_value'),
            value: LISTING_MISSING_FILTER_VALUE,
          },
        ]
      : []),
  ])
  const renderVersionOptionLabel = (option: {
    label?: string | number
    value?: string | number
    isMajor?: boolean
  }) => {
    const label = String(option.label ?? option.value ?? '')
    if (!option.isMajor) return label

    return h(
      'span',
      {
        style: {
          fontWeight: '700',
        },
      },
      label
    )
  }
</script>
