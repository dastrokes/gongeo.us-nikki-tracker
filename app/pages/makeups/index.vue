<template>
  <CompendiumListingPage
    v-model:page="currentPage"
    v-model:batch-scope="batchScope"
    :heading="t('navigation.makeup')"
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
    :selected-count="selectedMakeupIds.size"
    :show-clear-filters="hasFilters"
    :secondary-filter-count="secondaryFilterCount"
    @toggle-edit-mode="toggleEditMode"
    @open-tierlist="goToTierlist"
    @retry="retryFetch"
    @retry-wardrobe-mode="retryWardrobeMode"
    @clear-filters="clearFilters"
    @mark-owned="applyBatchOwnership(true)"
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

    <template #tool
      ><NuxtLinkLocale
        v-slot="{ href, navigate }"
        to="/vanity"
        custom
      >
        <n-button
          tag="a"
          :href="editMode ? undefined : href"
          type="primary"
          secondary
          round
          size="small"
          :disabled="editMode"
          :aria-label="t('studio.title')"
          @click="!editMode && navigate($event)"
          ><template #icon
            ><n-icon><Palette /></n-icon></template
          ><span class="hidden sm:inline">{{
            t('studio.title')
          }}</span></n-button
        >
      </NuxtLinkLocale>
    </template>
    <template #filter-controls>
      <CompendiumQualityFilter
        v-model:value="qualityFilter"
        class="col-span-2"
        :quality-options="makeupQualityOptions"
        :unavailable-qualities="makeupUnavailableQualities"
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
        :options="variationFilterOptions"
        :unavailable-options="makeupUnavailableVariations"
      />

      <n-select
        :value="makeupKindFilter"
        :options="makeupKindFilterOptions"
        :aria-label="t('compendium.set_filter_placeholder')"
        size="small"
        class="w-full self-start sm:w-40"
        :consistent-menu-width="false"
        :show-checkmark="false"
        :clearable="makeupKindFilter !== 'all'"
        :class="{ 'compendium-filter-default': makeupKindFilter === 'all' }"
        @update:value="(value) => (makeupKindFilter = value ?? 'all')"
      />
    </template>

    <template #filter-row>
      <div class="grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <n-select
          v-model:value="slotFilter"
          :options="slotOptions"
          size="small"
          class="min-w-0"
          clearable
          filterable
          :show-checkmark="false"
          :placeholder="t('compendium.filter_slot')"
        />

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
        :to="editMode ? undefined : getMakeupDetailPath(entry.id)"
        class="relative cursor-pointer rounded-lg focus-visible:ring-2 focus-visible:ring-rose-500/70 focus-visible:ring-offset-2 focus-visible:outline-hidden dark:focus-visible:ring-offset-slate-950"
        :class="getListingCardAnimationClass(index)"
        :style="getListingCardAnimationStyle(index)"
        :aria-label="entry.name"
        @click="editMode && handleMakeupCardClick(entry.id, $event)"
      >
        <div
          class="card-fade-backdrop relative aspect-2/3 overflow-hidden rounded-lg shadow-md transition-shadow duration-300 hover:shadow-xl"
          :style="
            isMakeupBatchSelected(entry.id)
              ? getQualityRingStyle(entry.quality)
              : undefined
          "
        >
          <div class="card-fade-mask absolute inset-0">
            <div
              class="absolute inset-0 bg-slate-100 bg-[url('/images/bg.webp')] bg-cover bg-center"
            ></div>
            <div
              class="absolute inset-0"
              :class="getListingQualityOverlayClass(entry.quality)"
            ></div>
            <NuxtImg
              :src="entry.image"
              :alt="entry.name"
              class="absolute inset-0 z-10 h-full w-full object-cover transition-transform duration-300 ease-out will-change-transform hover:scale-105"
              :preset="imagePreset"
              fit="cover"
              :loading="getListingImageLoading(index)"
              :fetchpriority="getListingImageFetchPriority(index)"
              :sizes="imageSizes"
            />
          </div>

          <div
            v-if="!isThumbnailView || editMode"
            class="absolute"
            :class="[
              overlayCornerClasses['top-left'],
              // Leave room for the rarity badge in the opposite corner
              isStarCrownQuality(entry.quality)
                ? 'max-w-[calc(100%-3rem)]'
                : 'max-w-[calc(100%-3.625rem)]',
            ]"
          >
            <n-tag
              v-if="!editMode && !isThumbnailView"
              round
              size="small"
              :bordered="false"
              type="warning"
              class="max-w-full bg-black/60 px-1.5 text-white backdrop-blur-xs lg:px-2 [&_.n-tag\_\_content]:min-w-0"
            >
              <n-ellipsis>{{ entry.type }}</n-ellipsis>
            </n-tag>
            <n-checkbox
              v-else-if="editMode"
              :checked="isMakeupBatchSelected(entry.id)"
              :theme-overrides="
                getWardrobeSelectionCheckboxTheme(entry.quality)
              "
              :aria-label="t('common.select')"
              @click.stop
              @update:checked="
                (checked) => updateMakeupSelection(entry.id, checked)
              "
            />
          </div>

          <div
            v-if="!isThumbnailView || editMode"
            class="absolute"
            :class="overlayCornerClasses['top-right']"
            @click.stop
          >
            <n-tag
              v-if="!editMode && !isThumbnailView"
              round
              size="small"
              :bordered="false"
              :color="getQualityTagTheme(entry.quality)"
              class="backdrop-blur-xs"
            >
              <QualityLabel :quality="entry.quality" />
            </n-tag>
            <WardrobeOwnedButton
              v-else-if="wardrobeInitialized && editMode"
              :owned="entry.progress?.status === 'owned'"
              :disabled="
                !isWardrobeReady || entry.trackedMakeupIds.length === 0
              "
              :loading="isMakeupToggleLoading(entry.id)"
              :quality="entry.quality"
              variant="overlay"
              @toggle="toggleVisibleMakeupOwned(entry.id)"
            />
          </div>

          <div
            v-if="wardrobeInitialized && !hideOwnershipStatus && entry.progress"
            class="absolute"
            :class="overlayCornerClasses.wardrobe"
            @click.stop
          >
            <WardrobeStatusBadge
              v-if="entry.progress.status === 'owned'"
              :marking="isMakeupToggleLoading(entry.id)"
              status="item-owned"
              :quality="entry.quality"
            />
            <WardrobeStatusBadge
              v-else
              :status="entry.progress.status"
              :owned="entry.progress.owned"
              :total="entry.progress.total"
              :quality="entry.quality"
            />
          </div>

          <div
            :class="
              isThumbnailView
                ? [nameFadeThumbnailClass, 'pr-6']
                : [nameFadeStandardClass, 'p-3']
            "
          >
            <p
              class="card-name-shadow relative z-10 leading-normal font-semibold text-white"
              :class="
                isThumbnailView
                  ? 'line-clamp-2 w-full min-w-0 text-left text-[10px]'
                  : 'line-clamp-2 text-xs sm:@min-[6.5rem]:text-sm'
              "
            >
              {{ entry.name }}
            </p>
            <div
              v-if="showEntryMeta && entry.styleLabel"
              class="relative z-10 mt-1 flex flex-wrap gap-1"
            >
              <n-tag
                size="tiny"
                :bordered="false"
                type="default"
                :color="getStyleTagTheme(entry.styleKey)"
                class="text-xs font-semibold shadow-[inset_0_-2px_0_rgba(0,0,0,0.18)]"
              >
                {{ entry.styleLabel }}
              </n-tag>
            </div>
          </div>
        </div>
      </component>
    </template>
  </CompendiumListingPage>
</template>

<script setup lang="ts">
  import {
    Tshirt,
    ListAlt,
    PaintBrush,
    Palette,
    Paw,
    Box,
    CheckCircle,
    Adjust,
    TimesCircle,
    DotCircle,
  } from '@vicons/fa'
  import { NIcon } from 'naive-ui'
  import type { SelectOption, TreeSelectOption } from 'naive-ui'

  definePageMeta({
    key: 'makeups-listing',
  })

  const { t, locale, getLocaleMessage } = useI18n()
  const dialog = useDialog()
  const message = useMessage()
  const localePath = useLocalePath()
  const NuxtLinkLocaleComponent = resolveComponent('NuxtLinkLocale')
  const route = useRoute()
  const { getImageSrc } = imageProvider()

  type MakeupSlot = (typeof makeupItemTypes)[number]
  type MakeupListingPrimaryFilter =
    'type' | 'quality' | 'version' | 'style' | 'source' | null
  type BuildListingQueryOptions = {
    primaryFilter?: MakeupListingPrimaryFilter
  }
  type BuildCrossCompendiumQueryOptions = {
    includePage?: boolean
  }
  type CompendiumSection = 'outfits' | 'items' | 'momo' | 'makeups' | 'props'
  type IconSelectOption = SelectOption & { icon: Component }
  type MakeupWardrobeFilter = 'all' | 'owned' | 'partial' | 'missing'

  const routeListSlug = computed(() =>
    getSeoListRouteSlug(route.path, 'makeups')
  )
  const routeMakeupType = computed(() =>
    resolveSeoMakeupTypeFromSlug(routeListSlug.value)
  )
  const routeSeoFilter = computed(() =>
    getSeoListRouteFilter(route.path, 'makeups')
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
  const routeSourceFilter = computed(() =>
    routeSeoFilter.value?.kind === 'source'
      ? String(routeSeoFilter.value.value)
      : null
  )

  const resolveSlot = (value?: string | null): MakeupSlot | null => {
    if (!value || value === 'all') return null
    if (isListingMissingFilterValue(value)) return value as MakeupSlot
    if ((makeupItemTypes as readonly string[]).includes(value)) {
      return value as MakeupSlot
    }
    const seoType = resolveSeoMakeupTypeFromSlug(value)
    return seoType && (makeupItemTypes as readonly string[]).includes(seoType)
      ? (seoType as MakeupSlot)
      : null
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
  const makeupApplicableSources = shallowRef<Set<string> | null>(null)
  const makeupApplicableSourceDetails = shallowRef<Set<string> | null>(null)
  const allObtainOptions = computed(() => [
    ...createObtainFilterOptions(availableObtains.value, t, {
      includeGroup: isObtainGroupVisibleInMakeups,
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
      createSourceTreeFilterOptions(allObtainOptions.value, t, 'makeup'),
      makeupApplicableSources.value,
      makeupApplicableSourceDetails.value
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
  const resolveStyle = (value?: string | null) => {
    if (!value) return null
    if (isListingMissingFilterValue(value)) return value
    const normalized = normalizeTraitKey(value)
    if (normalized === 'all') return null
    return availableStyles.includes(normalized) ? normalized : null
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
    return resolveSeoMakeupQualitySlug(parsed) !== null ? parsed : null
  }
  type CatalogVariationFilter =
    'base' | 'all' | 'glowup' | 'evo1' | 'evo2' | 'evo3' | 'all-evos'

  const variationFilterValues = new Set<CatalogVariationFilter>([
    'base',
    'all',
    'evo3',
  ])
  const variationFilterOptions: CatalogVariationFilter[] = [
    'base',
    'all',
    'evo3',
  ]
  const resolveVariationFilter = (
    value?: string | null
  ): CatalogVariationFilter => {
    if (value === 'show' || value === 'true' || value === '1') return 'all'
    return variationFilterValues.has(value as CatalogVariationFilter)
      ? (value as CatalogVariationFilter)
      : 'base'
  }
  const supportsPartialWardrobeFilter = (slot?: MakeupSlot | null) =>
    slot === null || slot === undefined || slot === 'fullMakeup'

  const resolveWardrobeFilter = (
    value?: string | null,
    slot?: MakeupSlot | null
  ): MakeupWardrobeFilter => {
    if (value === 'partial') {
      return supportsPartialWardrobeFilter(slot) ? 'partial' : 'all'
    }
    if (value === 'owned' || value === 'missing') {
      return value
    }
    return 'all'
  }

  const resolveRouteSlotFilter = () =>
    routeMakeupType.value ?? resolveSlot(route.query.type?.toString() ?? null)
  const resolveRouteQualityFilter = () =>
    routeQualityFilter.value ??
    resolveQuality(route.query.quality?.toString() ?? null)
  const resolveRouteVersionFilter = () =>
    resolveVersion(routeVersionFilter.value ?? route.query.version?.toString())
  const resolveRouteStyleFilter = () =>
    resolveStyle(routeStyleFilter.value ?? route.query.style?.toString())
  const resolveRouteSourceFilter = () =>
    routeSourceFilter.value ??
    resolveObtain(
      (route.query.source ?? route.query.obtain)?.toString() ?? null
    )
  const resolveRouteSourceDetailFilter = (source: string | null) =>
    resolveSourceDetailFilterValue(
      route.query.sourceDetail?.toString() ?? null,
      source,
      'makeup'
    )

  const initialSlotFilter = resolveRouteSlotFilter()
  const slotFilter = ref<MakeupSlot | null>(initialSlotFilter)
  const qualityFilter = ref<number | null>(resolveRouteQualityFilter())
  const versionFilter = ref<string | null>(resolveRouteVersionFilter())
  const styleFilter = ref<string | null>(resolveRouteStyleFilter())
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
        'makeup'
      ),
    set: (value: string | null) => {
      const next = parseSourceTreeFilterValue(value, 'makeup')
      obtainFilter.value = resolveObtain(next.source)
      sourceDetailFilter.value = next.sourceDetail
    },
  })
  const variationFilter = ref<CatalogVariationFilter>(
    resolveVariationFilter(route.query.variations?.toString() ?? null)
  )
  const makeupKindFilter = ref(
    resolveCatalogMakeupKindFilter(route.query.kind?.toString() ?? null)
  )
  const wardrobeFilter = ref<MakeupWardrobeFilter>(
    resolveWardrobeFilter(
      route.query.wardrobe?.toString() ?? null,
      initialSlotFilter
    )
  )
  const currentPage = ref(Number(route.query.page) || 1)
  const {
    viewMode,
    pageSize,
    imageSizes,
    imagePreset,
    isThumbnailView,
    hideOwnershipStatus,
    showEntryMeta,
    overlayCornerClasses,
    nameFadeThumbnailClass,
    nameFadeStandardClass,
  } = provideCompendiumListingView({ currentPage })
  type BatchScope = 'selected' | 'page' | 'all'
  const editMode = useListingEditMode()
  const batchScope = ref<BatchScope>('selected')
  const selectedMakeupIds = ref<Set<number>>(new Set())
  const togglingMakeupIds = ref<Set<number>>(new Set())
  const {
    initialized: wardrobeInitialized,
    ownedMakeupIds,
    error: storageError,
    canMutate: isWardrobeReady,
    mutationVersion: wardrobeMutationVersion,
    init: initWardrobe,
    retry: retryWardrobeStorage,
    isMakeupOwned,
    getFullMakeupProgress,
    markMakeupsOwned,
    toggleMakeupOwned,
  } = useWardrobe()
  const catalogIndex = useCatalogIndex()
  const { activeRegionScope } = useWardrobeSettings()
  const wardrobeModeError = ref<Error | null>(null)
  const wardrobeError = computed(() =>
    wardrobeFilter.value !== 'all'
      ? (storageError.value ?? wardrobeModeError.value)
      : null
  )

  const activeSlotLabel = computed(() =>
    isListingMissingFilterValue(slotFilter.value)
      ? t('compendium.missing_value')
      : slotFilter.value
        ? t(`type.${slotFilter.value}`)
        : t('common.makeups')
  )
  const pageTitle = computed(() => {
    if (slotFilter.value) {
      return `${activeSlotLabel.value} - ${t('navigation.makeup')} - ${t('meta.game_title')} - ${t('navigation.title')}`
    }

    return `${t('navigation.makeup')} - ${t('meta.game_title')} - ${t('navigation.title')}`
  })
  const description = computed(() =>
    slotFilter.value
      ? `${activeSlotLabel.value} - ${t('meta.description.makeups')}`
      : t('meta.description.makeups')
  )

  useSeoMeta({
    title: () => pageTitle.value,
    description: () => description.value,
    ogTitle: () => pageTitle.value,
    ogDescription: () => description.value,
    twitterTitle: () => pageTitle.value,
    twitterDescription: () => description.value,
  })

  const secondaryFilterCount = computed(
    () =>
      [
        slotFilter.value,
        versionFilter.value,
        styleFilter.value,
        sourceTreeFilter.value,
      ].filter((value) => value !== null).length
  )

  const hasFilters = computed(
    () =>
      slotFilter.value !== null ||
      qualityFilter.value !== null ||
      versionFilter.value !== null ||
      styleFilter.value !== null ||
      obtainFilter.value !== null ||
      sourceDetailFilter.value !== null ||
      makeupKindFilter.value !== 'all' ||
      variationFilter.value !== 'base' ||
      wardrobeFilter.value !== 'all'
  )

  const cacheKey = computed(
    () =>
      `makeups-${slotFilter.value}-${qualityFilter.value ?? 'all'}-${
        styleFilter.value ?? 'all'
      }-${versionFilter.value ?? 'all'}-${obtainFilter.value ?? 'all'}-${
        sourceDetailFilter.value ?? 'all'
      }-${sourceGroupsReady.value}-${
        makeupKindFilter.value
      }-${variationFilter.value}-${wardrobeFilter.value}-${activeRegionScope.value}-${getListingWardrobeCacheKey(
        wardrobeFilter.value,
        wardrobeMutationVersion.value
      )}-${currentPage.value}-${pageSize.value}-${viewMode.value}`
  )
  const buildMakeupFetchFilters = () => ({
    quality: qualityFilter.value,
    type: slotFilter.value,
    version: versionFilter.value,
    style: styleFilter.value,
    source: obtainFilter.value,
    sourceDetail: sourceDetailFilter.value,
    kind: makeupKindFilter.value,
    variations: variationFilter.value,
  })
  const {
    data: compendiumData,
    pending: isListingPending,
    status: requestStatus,
    error,
    refresh: loadData,
    fetchMatchingIds: fetchMatchingMakeupIds,
  } = await useStaticCatalogListing<ItemListEntry>({
    key: () => cacheKey.value,
    query: () => ({
      entity: 'makeup',
      filters: buildMakeupFetchFilters(),
      page: currentPage.value,
      pageSize: pageSize.value,
      ownershipMode: wardrobeFilter.value,
      regionScope: activeRegionScope.value,
    }),
    wardrobe: {
      initialized: wardrobeInitialized,
      storageError,
      ownedMakeupIds,
      init: initWardrobe,
      getFullMakeupProgress,
    },
    onError: (nextError) => {
      wardrobeModeError.value = nextError
    },
  })

  const makeupFacetKey = computed(() =>
    JSON.stringify({
      ...buildMakeupFetchFilters(),
      wardrobe: wardrobeFilter.value,
      wardrobeReady: wardrobeInitialized.value,
      wardrobeVersion: wardrobeMutationVersion.value,
      region: activeRegionScope.value,
      sourceGroups: sourceGroupsReady.value,
    })
  )
  const { entriesByFilter: makeupFacetEntries, ready: makeupFacetsReady } =
    await useCatalogListingFacets({
      key: () => makeupFacetKey.value,
      query: () => ({
        entity: 'makeup',
        filters: buildMakeupFetchFilters(),
        page: 1,
        pageSize: Number.MAX_SAFE_INTEGER,
        ownershipMode: wardrobeInitialized.value ? wardrobeFilter.value : 'all',
        regionScope: activeRegionScope.value,
        wardrobe: {
          ownedMakeupIds: ownedMakeupIds.value,
          getFullMakeupProgress,
        },
      }),
      filterKeys: [
        'quality',
        'type',
        'version',
        'style',
        'source',
        'sourceDetail',
        'kind',
        'variations',
        'ownershipMode',
      ],
    })

  const getMakeupFacetEntries = (filter: string) =>
    makeupFacetEntries.value[filter] ?? []
  watchEffect(() => {
    if (!makeupFacetsReady.value) {
      makeupApplicableSources.value = null
      makeupApplicableSourceDetails.value = null
      return
    }

    const detailEntries = getMakeupFacetEntries('sourceDetail')
    makeupApplicableSourceDetails.value = new Set(
      getSourceDetails('makeup')
        .filter((detail) =>
          detailEntries.some((entry) =>
            matchesSourceDetailFilter(
              entry,
              { source: detail.source, sourceDetail: detail.key },
              'makeup'
            )
          )
        )
        .map((detail) => `${detail.source}:${detail.key}`)
    )

    const candidates = allObtainOptions.value.map(
      (option) => option.value as string
    )
    const entries = getMakeupFacetEntries('source')
    makeupApplicableSources.value = new Set(
      candidates.filter((value) =>
        hasCatalogSourceFacetValue(entries, value, 'makeup')
      )
    )
  })
  const makeupQualityOptions = computed(() => {
    return [8, 5, 4, 3]
  })
  const makeupUnavailableQualities = computed(() =>
    makeupFacetsReady.value
      ? makeupQualityOptions.value.filter(
          (quality) =>
            !hasCatalogQualityFacetValue(
              getMakeupFacetEntries('quality'),
              quality
            )
        )
      : []
  )
  const makeupUnavailableVariations = computed(() =>
    makeupFacetsReady.value
      ? variationFilterOptions.filter(
          (value) =>
            !hasCatalogVariationFacetValue(
              getMakeupFacetEntries('variations'),
              value,
              'makeup'
            )
        )
      : []
  )

  const entries = computed(() => {
    const data = (compendiumData.value?.data || []) as ItemListEntry[]
    const makeupItems =
      (
        compendiumData.value as {
          wardrobeMakeupItems?: Record<string, number[]>
        } | null
      )?.wardrobeMakeupItems ?? {}

    return data.map((entry) => {
      const isFullMakeup = entry.type === 'fullMakeup'
      const componentIds = makeupItems[entry.id] ?? []
      const trackedMakeupIds = isFullMakeup ? componentIds : [entry.id]
      const progress = isFullMakeup
        ? componentIds.length > 0
          ? getFullMakeupProgress(componentIds)
          : null
        : {
            status: isMakeupOwned(entry.id) ? 'owned' : 'missing',
            owned: isMakeupOwned(entry.id) ? 1 : 0,
            total: 1,
          }
      return {
        id: entry.id,
        quality: entry.quality,
        trackedMakeupIds,
        progress,
        name: isFullMakeup
          ? t(`makeup.${entry.id}.name`)
          : t(`item.${entry.id}.name`),
        image: isFullMakeup
          ? getImageSrc('fullMakeup', entry.id)
          : getImageSrc('item', entry.id),
        type: entry.type ? t(`type.${entry.type}`) : activeSlotLabel.value,
        styleLabel: entry.style ? t(entry.style) : null,
        styleKey: entry.style ? resolveStyleKeyFromI18nKey(entry.style) : null,
      }
    })
  })
  useCompendiumBrowseSource({
    entity: 'makeup',
    pageIds: () => entries.value.map((entry) => entry.id),
    fetchIds: () => fetchMatchingMakeupIds(),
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
    singular: t('common.makeup'),
    plural: t('common.makeups'),
  }))
  const totalItems = computed(() => compendiumData.value?.total || 0)
  const TIER_ENTRY_LIMIT = 200
  const isTierlistDisabled = computed(
    () =>
      editMode.value ||
      loading.value ||
      !!error.value ||
      totalItems.value > TIER_ENTRY_LIMIT
  )
  const selectionFilterKey = computed(() =>
    JSON.stringify({
      slot: slotFilter.value,
      quality: qualityFilter.value,
      version: versionFilter.value,
      style: styleFilter.value,
      obtain: obtainFilter.value,
      sourceDetail: sourceDetailFilter.value,
      kind: makeupKindFilter.value,
      variations: variationFilter.value,
      wardrobe: wardrobeFilter.value,
    })
  )

  const currentListingPath = computed(() => {
    const typeSlug = resolveSeoMakeupTypeSlug(slotFilter.value)
    if (typeSlug) {
      return {
        path: `/makeups/${typeSlug}`,
        primaryFilter: 'type' as MakeupListingPrimaryFilter,
      }
    }

    const qualitySlug = resolveSeoMakeupQualitySlug(qualityFilter.value)
    if (qualitySlug) {
      return {
        path: `/makeups/quality/${qualitySlug}`,
        primaryFilter: 'quality' as MakeupListingPrimaryFilter,
      }
    }

    const versionSlug = resolveSeoVersionSlug(versionFilter.value)
    if (versionSlug) {
      return {
        path: `/makeups/version/${versionSlug}`,
        primaryFilter: 'version' as MakeupListingPrimaryFilter,
      }
    }

    const styleSlug = resolveSeoStyleSlug(styleFilter.value)
    if (styleSlug) {
      return {
        path: `/makeups/style/${styleSlug}`,
        primaryFilter: 'style' as MakeupListingPrimaryFilter,
      }
    }

    const sourceSlug = resolveSeoMakeupSourceSlug(obtainFilter.value)
    if (sourceSlug) {
      return {
        path: `/makeups/source/${sourceSlug}`,
        primaryFilter: 'source' as MakeupListingPrimaryFilter,
      }
    }

    return {
      path: '/makeups',
      primaryFilter: null,
    }
  })
  const compendiumSection = 'makeups' as const
  const compendiumSectionOptions = computed<IconSelectOption[]>(() => [
    { label: t('common.outfits'), value: 'outfits', icon: Tshirt },
    { label: t('common.items'), value: 'items', icon: ListAlt },
    { label: t('common.makeups'), value: 'makeups', icon: PaintBrush },
    { label: t('common.momo'), value: 'momo', icon: Paw },
    { label: t('common.props'), value: 'props', icon: Box },
  ])
  const renderIconSelectOptionLabel = (option: SelectOption) => {
    const { icon } = option as IconSelectOption
    return h('div', { class: 'flex items-center gap-2' }, [
      h(NIcon, { size: 16 }, { default: () => h(icon) }),
      h('span', null, String(option.label ?? '')),
    ])
  }
  const renderCompendiumSectionOptionLabel = renderIconSelectOptionLabel
  const hasFullMakeupInResult = computed(() =>
    supportsPartialWardrobeFilter(slotFilter.value)
  )
  const wardrobeFilterOptions = computed<IconSelectOption[]>(() => {
    const facetEntries = getMakeupFacetEntries(
      'ownershipMode'
    ) as ItemListEntry[]
    const statusFor = (entry: ItemListEntry) => {
      if (entry.type !== 'fullMakeup') {
        return ownedMakeupIds.value.includes(entry.id) ? 'owned' : 'missing'
      }
      const componentIds = getRegionScopedMakeupIds(
        catalogIndex.index.value?.makeupItemsById.get(entry.id) ?? [],
        activeRegionScope.value
      )
      return getFullMakeupProgress(componentIds).status
    }
    const options: IconSelectOption[] = [
      {
        label: t('wardrobe.status.owned'),
        value: 'owned',
        icon: CheckCircle,
        class: listingFacetOptionClass(
          !makeupFacetsReady.value ||
            !wardrobeInitialized.value ||
            facetEntries.some((entry) =>
              ['owned', 'partial'].includes(statusFor(entry))
            )
        ),
      },
    ]

    if (hasFullMakeupInResult.value) {
      options.push({
        label: t('wardrobe.filters.partial'),
        value: 'partial',
        icon: Adjust,
        class: listingFacetOptionClass(
          !makeupFacetsReady.value ||
            !wardrobeInitialized.value ||
            facetEntries.some((entry) => statusFor(entry) === 'partial')
        ),
      })
    }

    options.push({
      label: t('wardrobe.status.missing'),
      value: 'missing',
      icon: TimesCircle,
      class: listingFacetOptionClass(
        !makeupFacetsReady.value ||
          !wardrobeInitialized.value ||
          facetEntries.some((entry) => statusFor(entry) === 'missing')
      ),
    })

    options.unshift({
      label: t('common.all'),
      value: 'all',
      icon: DotCircle,
    })

    return options
  })
  const renderWardrobeFilterOptionLabel = renderIconSelectOptionLabel

  const buildListingQuery = ({
    primaryFilter = null,
  }: BuildListingQueryOptions = {}) => ({
    ...(primaryFilter !== 'quality' &&
      qualityFilter.value && { quality: qualityFilter.value }),
    ...(primaryFilter !== 'type' &&
      slotFilter.value && {
        type: slotFilter.value,
      }),
    ...(primaryFilter !== 'version' &&
      versionFilter.value && { version: versionFilter.value }),
    ...(primaryFilter !== 'style' &&
      styleFilter.value && { style: styleFilter.value }),
    ...(primaryFilter !== 'source' &&
      obtainFilter.value && { source: obtainFilter.value }),
    ...(sourceDetailFilter.value && {
      sourceDetail: sourceDetailFilter.value,
    }),
    ...(makeupKindFilter.value !== 'all' && { kind: makeupKindFilter.value }),
    ...(variationFilter.value !== 'base' && {
      variations: variationFilter.value,
    }),
    ...(wardrobeFilter.value !== 'all' && { wardrobe: wardrobeFilter.value }),
    ...(currentPage.value > 1 && { page: currentPage.value }),
  })

  const buildTierlistQuery = () => ({
    mode: 'makeups',
    ...(slotFilter.value && { type: slotFilter.value }),
    ...(qualityFilter.value !== null && { quality: qualityFilter.value }),
    ...(versionFilter.value && { version: versionFilter.value }),
    ...(styleFilter.value && { style: styleFilter.value }),
    ...(obtainFilter.value && { source: obtainFilter.value }),
    ...(sourceDetailFilter.value && {
      sourceDetail: sourceDetailFilter.value,
    }),
  })
  const buildCrossCompendiumQuery = ({
    includePage = true,
  }: BuildCrossCompendiumQueryOptions = {}) => ({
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

  const isMakeupBatchSelected = (makeupId: number) =>
    batchScope.value === 'selected'
      ? selectedMakeupIds.value.has(makeupId)
      : true

  const materializeVisibleMakeupSelection = () => {
    selectedMakeupIds.value = new Set(entries.value.map((entry) => entry.id))
    batchScope.value = 'selected'
  }

  const updateMakeupSelection = (makeupId: number, checked: boolean) => {
    if (batchScope.value !== 'selected') {
      materializeVisibleMakeupSelection()
    }

    const nextSelection = new Set(selectedMakeupIds.value)
    if (checked) {
      nextSelection.add(makeupId)
    } else {
      nextSelection.delete(makeupId)
    }
    selectedMakeupIds.value = nextSelection
  }

  const clearSelection = () => {
    selectedMakeupIds.value = new Set()
    batchScope.value = 'selected'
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

  const setMakeupToggleLoading = (makeupId: number, loading: boolean) => {
    const nextIds = new Set(togglingMakeupIds.value)
    if (loading) {
      nextIds.add(makeupId)
    } else {
      nextIds.delete(makeupId)
    }
    togglingMakeupIds.value = nextIds
  }

  const isMakeupToggleLoading = (makeupId: number) =>
    togglingMakeupIds.value.has(makeupId)

  const toggleVisibleMakeupOwned = async (makeupId: number) => {
    if (isMakeupToggleLoading(makeupId)) return

    const entry = entries.value.find((candidate) => candidate.id === makeupId)
    if (!entry || entry.trackedMakeupIds.length === 0) return

    setMakeupToggleLoading(makeupId, true)
    try {
      if (
        entry.trackedMakeupIds.length === 1 &&
        entry.trackedMakeupIds[0] === makeupId
      ) {
        await toggleMakeupOwned(makeupId)
      } else {
        await markMakeupsOwned(
          entry.trackedMakeupIds,
          entry.progress?.status !== 'owned'
        )
      }
    } catch {
      message.error(t('wardrobe.error.save'))
    } finally {
      setMakeupToggleLoading(makeupId, false)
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

  const handleMakeupCardClick = (
    makeupId: number,
    event: MouseEvent | KeyboardEvent
  ) => {
    if (isListingCardControlClick(event)) return

    if (editMode.value) {
      updateMakeupSelection(makeupId, !isMakeupBatchSelected(makeupId))
      return
    }

    navigateToDetail(makeupId)
  }

  const getVisibleMakeupRows = () =>
    Object.fromEntries(entries.value.map((entry) => [String(entry.id), entry]))

  const getTrackedMakeupIdsFromRows = (
    makeupIds: number[],
    makeupItems: Record<string, number[]>
  ) =>
    normalizeWardrobeItemIds(
      makeupIds.flatMap((makeupId) => {
        const visibleEntry = getVisibleMakeupRows()[String(makeupId)]
        if (visibleEntry) return visibleEntry.trackedMakeupIds

        const componentIds = makeupItems[String(makeupId)]
        return componentIds?.length ? componentIds : [makeupId]
      })
    )

  const getBatchMakeupIds = async () => {
    if (batchScope.value === 'selected') {
      return getTrackedMakeupIdsFromRows(
        Array.from(selectedMakeupIds.value),
        {}
      )
    }

    if (batchScope.value === 'page') {
      return normalizeWardrobeItemIds(
        entries.value.flatMap((entry) => entry.trackedMakeupIds)
      )
    }

    const idResponse = await fetchMatchingMakeupIds()
    return getTrackedMakeupIdsFromRows(
      idResponse.ids,
      idResponse.wardrobeMakeupItems ?? {}
    )
  }

  const confirmAllMatching = (owned: boolean, count: number) =>
    new Promise<boolean>((resolve) => {
      dialog.warning({
        title: t('common.confirm'),
        content: t(
          owned ? 'wardrobe.confirm.all_owned' : 'wardrobe.confirm.all_unowned',
          { count }
        ),
        positiveText: t('common.confirm'),
        negativeText: t('common.cancel'),
        onPositiveClick: () => resolve(true),
        onNegativeClick: () => resolve(false),
        onClose: () => resolve(false),
      })
    })

  const applyBatchOwnership = async (owned: boolean) => {
    try {
      const makeupIds = await getBatchMakeupIds()
      if (makeupIds.length === 0) return

      if (
        batchScope.value === 'all' &&
        !(await confirmAllMatching(owned, makeupIds.length))
      ) {
        return
      }

      await markMakeupsOwned(makeupIds, owned)
      if (batchScope.value === 'selected') {
        clearSelection()
      }
    } catch {
      message.error(t('wardrobe.error.save'))
    }
  }

  const handleCompendiumSectionChange = (value: string) => {
    const nextSection = value as CompendiumSection
    if (nextSection === 'makeups') return

    if (nextSection === 'props') {
      navigateTo(
        localePath({
          path: '/props',
          query: buildCompendiumSwitchQuery('makeups', nextSection, {
            quality: qualityFilter.value,
            version: versionFilter.value,
            source: obtainFilter.value,
            wardrobe: wardrobeFilter.value,
          }),
        })
      )
      return
    }

    if (nextSection === 'momo') {
      navigateTo(
        localePath({
          path: '/momo',
          query: buildCompendiumSwitchQuery('makeups', nextSection, {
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
        path: `/${nextSection}`,
        query: buildCrossCompendiumQuery({ includePage: false }),
      })
    )
  }

  const { syncRoute } = useListingHistory(currentPage)
  const syncListingRoute = () =>
    syncRoute(() => {
      const listingPath = currentListingPath.value
      return {
        path: localePath(listingPath.path),
        query: buildListingQuery({
          primaryFilter: listingPath.primaryFilter,
        }),
      }
    })

  watch([routeMakeupType, () => route.query.type], () => {
    const nextSlot = resolveRouteSlotFilter()
    if (nextSlot !== slotFilter.value) {
      slotFilter.value = nextSlot
    }
  })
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
    () => route.query.kind,
    () => {
      const nextKindFilter = resolveCatalogMakeupKindFilter(
        route.query.kind?.toString() ?? null
      )
      if (nextKindFilter !== makeupKindFilter.value) {
        makeupKindFilter.value = nextKindFilter
      }
    }
  )
  watch(
    () => route.query.wardrobe,
    () => {
      const nextWardrobeFilter = resolveWardrobeFilter(
        route.query.wardrobe?.toString() ?? null,
        slotFilter.value
      )
      if (nextWardrobeFilter !== wardrobeFilter.value) {
        wardrobeFilter.value = nextWardrobeFilter
      }
    }
  )

  watch(slotFilter, () => {
    if (
      wardrobeFilter.value === 'partial' &&
      !supportsPartialWardrobeFilter(slotFilter.value)
    ) {
      wardrobeFilter.value = 'all'
    }
  })
  watch([slotFilter, qualityFilter, versionFilter, styleFilter], () => {
    currentPage.value = 1
  })
  watch(obtainFilter, () => {
    currentPage.value = 1
    sourceDetailFilter.value = resolveSourceDetailFilterValue(
      sourceDetailFilter.value,
      obtainFilter.value,
      'makeup'
    )
  })
  watch(sourceDetailFilter, () => {
    currentPage.value = 1
  })
  watch(variationFilter, () => {
    currentPage.value = 1
  })
  watch(makeupKindFilter, () => {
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
      slotFilter,
      qualityFilter,
      versionFilter,
      styleFilter,
      obtainFilter,
      sourceDetailFilter,
      makeupKindFilter,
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

  const retryFetch = () => {
    loadData()
  }

  const clearFilters = () => {
    slotFilter.value = null
    qualityFilter.value = null
    versionFilter.value = null
    styleFilter.value = null
    obtainFilter.value = null
    sourceDetailFilter.value = null
    makeupKindFilter.value = 'all'
    variationFilter.value = 'base'
    wardrobeFilter.value = 'all'
    currentPage.value = 1
  }

  const retryWardrobeMode = () => {
    wardrobeModeError.value = null
    retryWardrobeStorage()
    loadData()
  }

  const slotOptions = computed<SelectOption[]>(() => [
    ...makeupItemTypes.map((type) => ({
      label: t(`type.${type}`),
      value: type,
      class: listingFacetOptionClass(
        !makeupFacetsReady.value ||
          hasCatalogTypeFacetValue(getMakeupFacetEntries('type'), type)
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

  const styleOptions = computed(() => [
    ...STYLE_DEFINITIONS.map((style) => ({
      label: t(style.i18nKey),
      value: style.key,
      class: listingFacetOptionClass(
        !makeupFacetsReady.value ||
          hasCatalogStyleFacetValue(getMakeupFacetEntries('style'), style.key)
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
  const fullMakeupComponentIds = computed(() =>
    catalogIndex.index.value
      ? getFullMakeupComponentIdsForScope(
          catalogIndex.index.value,
          activeRegionScope.value
        )
      : new Set<number>()
  )
  const makeupKindFilterOptions = computed<SelectOption[]>(() => [
    { label: t('compendium.set_filter_placeholder'), value: 'all' },
    {
      label: t('compendium.makeup_kind_filter.full'),
      value: 'full',
      class: listingFacetOptionClass(
        !makeupFacetsReady.value ||
          (getMakeupFacetEntries('kind') as ItemListEntry[]).some((entry) =>
            matchesCatalogMakeupKindFilter(
              entry.id,
              entry.type,
              'full',
              fullMakeupComponentIds.value
            )
          )
      ),
    },
    {
      label: t('compendium.makeup_kind_filter.individual'),
      value: 'individual',
      class: listingFacetOptionClass(
        !makeupFacetsReady.value ||
          (getMakeupFacetEntries('kind') as ItemListEntry[]).some((entry) =>
            matchesCatalogMakeupKindFilter(
              entry.id,
              entry.type,
              'individual',
              fullMakeupComponentIds.value
            )
          )
      ),
    },
  ])
  const versionOptions = computed<SelectOption[]>(() => [
    ...createVersionFilterOptions(availableVersions.value, (version) => {
      const key = `version.${version}`
      const translated = t(key)
      return translated !== key ? `${version} - ${translated}` : version
    }).map((option) => ({
      ...option,
      class: listingFacetOptionClass(
        !makeupFacetsReady.value ||
          hasCatalogVersionFacetValue(
            getMakeupFacetEntries('version'),
            String(option.value),
            'makeup'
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
  const renderVersionOptionLabel = (option: SelectOption) => {
    const label = String(option.label ?? option.value ?? '')
    const isMajor = Boolean((option as { isMajor?: boolean }).isMajor)

    if (!isMajor) return label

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

  const navigateToDetail = (id: number) => {
    navigateTo(localePath(getMakeupDetailPath(id)))
  }
</script>
