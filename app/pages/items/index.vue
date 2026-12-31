<template>
  <CompendiumListingPage
    v-model:page="currentPage"
    v-model:batch-scope="batchScope"
    class="transition-[padding] duration-300 motion-reduce:transition-none"
    :class="{
      // Clear the 360px drawer, minus the free space beside the centered page.
      'pr-[max(0px,calc(360px-max(0px,(100%-80rem)/2)))]':
        isAdvancedDrawerDocked,
    }"
    :narrow-toolbar="isAdvancedDrawerDocked"
    :heading="t('navigation.item')"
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
    :selected-count="selectedItemIds.size"
    :show-clear-filters="hasFilters"
    :secondary-filter-count="secondaryFilterCount"
    :mark-owned-menu-options="batchVariationMarkOptions"
    @toggle-edit-mode="toggleEditMode"
    @open-tierlist="goToTierlist"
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
      <!-- Six rarity buttons need the full width on phones. -->
      <CompendiumQualityFilter
        v-model:value="qualityFilter"
        class="col-span-2"
        :quality-options="itemQualityOptions"
        :unavailable-qualities="itemUnavailableQualities"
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
        :unavailable-options="itemUnavailableVariations"
      />

      <n-select
        :value="pieceFilter"
        :options="pieceFilterOptions"
        :aria-label="t('compendium.set_filter_placeholder')"
        size="small"
        class="w-full self-start sm:w-40"
        :consistent-menu-width="false"
        :show-checkmark="false"
        :clearable="pieceFilter !== 'all'"
        :class="{ 'compendium-filter-default': pieceFilter === 'all' }"
        @update:value="(value) => (pieceFilter = value ?? 'all')"
      />
    </template>

    <template #filter-row>
      <div class="flex flex-col gap-2">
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

        <div class="grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <n-select
            :value="typeFilter"
            :options="typeOptions"
            size="small"
            class="min-w-0"
            clearable
            filterable
            :show-checkmark="false"
            :placeholder="t('compendium.filter_slot')"
            @update:value="updateTypeFilter"
          />

          <n-tooltip
            v-model:show="disabledFilterTooltipShow.category"
            :disabled="!categoryFilterDisabledReason"
          >
            <template #trigger>
              <div
                class="min-w-0 rounded-md focus-visible:ring-2 focus-visible:ring-rose-500/70 focus-visible:outline-hidden"
                :tabindex="categoryFilterDisabledReason ? 0 : undefined"
                :aria-label="categoryFilterDisabledReason || undefined"
                @focus="disabledFilterTooltipShow.category = true"
                @blur="disabledFilterTooltipShow.category = false"
                @keydown.esc="disabledFilterTooltipShow.category = false"
              >
                <n-select
                  :value="categoryFilter"
                  :options="categoryOptions"
                  :fallback-option="getCategoryFallbackOption"
                  :loading="isFacetOptionsRefreshing"
                  size="small"
                  class="min-w-0"
                  clearable
                  filterable
                  :disabled="
                    !isCategoryFilterEnabled || isFacetOptionsRefreshing
                  "
                  :show-checkmark="false"
                  :placeholder="t('compendium.filter_category')"
                  @update:value="updateCategoryFilter"
                />
              </div>
            </template>
            {{ categoryFilterDisabledReason }}
          </n-tooltip>

          <n-tooltip
            v-model:show="disabledFilterTooltipShow.subcategory"
            :disabled="!subcategoryFilterDisabledReason"
          >
            <template #trigger>
              <div
                class="min-w-0 rounded-md focus-visible:ring-2 focus-visible:ring-rose-500/70 focus-visible:outline-hidden"
                :tabindex="subcategoryFilterDisabledReason ? 0 : undefined"
                :aria-label="subcategoryFilterDisabledReason || undefined"
                @focus="disabledFilterTooltipShow.subcategory = true"
                @blur="disabledFilterTooltipShow.subcategory = false"
                @keydown.esc="disabledFilterTooltipShow.subcategory = false"
              >
                <n-select
                  v-model:value="subcategoryFilter"
                  :options="subcategoryOptions"
                  :fallback-option="getSubcategoryFallbackOption"
                  :loading="isFacetOptionsRefreshing"
                  size="small"
                  class="min-w-0"
                  clearable
                  filterable
                  :disabled="
                    !isSubcategoryFilterEnabled || isFacetOptionsRefreshing
                  "
                  :show-checkmark="false"
                  :placeholder="t('compendium.filter_subcategory')"
                />
              </div>
            </template>
            {{ subcategoryFilterDisabledReason }}
          </n-tooltip>

          <n-tooltip
            v-model:show="disabledFilterTooltipShow.advanced"
            :disabled="!advancedFiltersDisabledReason"
          >
            <template #trigger>
              <div
                class="min-w-0 rounded-md focus-visible:ring-2 focus-visible:ring-rose-500/70 focus-visible:outline-hidden"
                :tabindex="advancedFiltersDisabledReason ? 0 : undefined"
                :aria-label="advancedFiltersDisabledReason || undefined"
                @focus="disabledFilterTooltipShow.advanced = true"
                @blur="disabledFilterTooltipShow.advanced = false"
                @keydown.esc="disabledFilterTooltipShow.advanced = false"
              >
                <n-button-group
                  class="w-full"
                  :class="{
                    'compendium-advanced-active': hasActiveAdvancedFilters,
                  }"
                  data-advanced-filters-trigger
                >
                  <n-button
                    size="small"
                    class="min-w-0 flex-1 justify-start"
                    :disabled="!isAdvancedFiltersEnabled"
                    :aria-expanded="isAdvancedFiltersDrawerOpen"
                    @click="toggleAdvancedFiltersDrawer"
                  >
                    <template #icon>
                      <n-icon :size="12"><Filter /></n-icon>
                    </template>
                    <span>{{ t('compendium.advanced_filters') }}</span>
                    <span
                      v-if="activeAdvancedFilterCount > 0"
                      class="ml-1"
                    >
                      ({{ activeAdvancedFilterCount }})
                    </span>
                  </n-button>

                  <n-tooltip
                    v-if="activeAdvancedFilterCount > 0"
                    trigger="hover"
                  >
                    <template #trigger>
                      <n-button
                        size="small"
                        :disabled="!isAdvancedFiltersEnabled"
                        :aria-label="t('common.clear')"
                        @click="clearAdvancedFilters"
                      >
                        <template #icon>
                          <n-icon>
                            <Times />
                          </n-icon>
                        </template>
                      </n-button>
                    </template>
                    {{ t('common.clear') }}
                  </n-tooltip>
                </n-button-group>
              </div>
            </template>
            {{ advancedFiltersDisabledReason }}
          </n-tooltip>
        </div>
      </div>
    </template>

    <template #active-filters>
      <div
        v-if="activeAdvancedFilterTags.length > 0"
        class="flex flex-wrap gap-1.5"
        data-advanced-filters-trigger
      >
        <n-button
          v-for="tag in activeAdvancedFilterTags"
          :key="`${tag.field}-${tag.value}`"
          size="tiny"
          secondary
          round
          class="max-w-full"
          icon-placement="right"
          :aria-label="
            t('creation_hub.remove', { name: `${tag.label} ${tag.valueLabel}` })
          "
          @click="removeAdvancedFilterValue(tag.field, tag.value)"
        >
          <span class="text-slate-500 dark:text-slate-400">{{
            tag.label
          }}</span>
          <span class="ml-1 truncate font-medium">{{ tag.valueLabel }}</span>
          <template #icon>
            <n-icon :size="10"><Times /></n-icon>
          </template>
        </n-button>
      </div>
    </template>

    <template #entry="{ entry, index }">
      <component
        :is="editMode ? 'div' : NuxtLinkLocaleComponent"
        :to="editMode ? undefined : getItemEntityDetailPath(entry.id)"
        class="relative cursor-pointer rounded-lg focus-visible:ring-2 focus-visible:ring-rose-500/70 focus-visible:ring-offset-2 focus-visible:outline-hidden dark:focus-visible:ring-offset-slate-950"
        :class="getListingCardAnimationClass(index)"
        :style="getListingCardAnimationStyle(index)"
        :aria-label="entry.name"
        @click="editMode && handleItemCardClick(entry.id, $event)"
      >
        <div
          class="card-fade-backdrop relative aspect-2/3 overflow-hidden rounded-lg shadow-md transition-shadow duration-300 hover:shadow-xl"
          :style="
            isItemBatchSelected(entry.id)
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
              v-if="entry.type && !editMode && !isThumbnailView"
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
              :checked="isItemBatchSelected(entry.id)"
              :theme-overrides="
                getWardrobeSelectionCheckboxTheme(entry.quality)
              "
              :aria-label="t('common.select')"
              @click.stop
              @update:checked="
                (checked) => updateItemSelection(entry.id, checked)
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
              :owned="
                Boolean(getVisibleItemWardrobeStatus(entry.id, entry.quality))
              "
              :disabled="!isWardrobeReady"
              :loading="isItemToggleLoading(entry.id)"
              :quality="entry.quality"
              :evo-level="
                variationFilter === 'base'
                  ? getItemEvoLevel(entry.id, entry.quality)
                  : null
              "
              variant="overlay"
              :ownership-tier="getOwnershipTier('item', entry.id)"
              :menu-options="
                getItemVariationMarkOptions(entry.id, entry.quality)
              "
              @toggle="toggleVisibleItemOwned(entry.id, entry.quality)"
              @menu-select="(key) => markVisibleItemVariantOwned(entry.id, key)"
            />
          </div>

          <div
            v-if="
              wardrobeInitialized &&
              !hideOwnershipStatus &&
              getVisibleItemWardrobeStatus(entry.id, entry.quality)
            "
            class="absolute"
            :class="overlayCornerClasses.wardrobe"
            @click.stop
          >
            <WardrobeStatusBadge
              :marking="isItemToggleLoading(entry.id)"
              :status="getItemWardrobeDisplayStatus(entry.id, entry.quality)"
              :evo-level="
                variationFilter === 'base'
                  ? getItemEvoLevel(entry.id, entry.quality)
                  : null
              "
              :glow-up-owned="
                variationFilter === 'base' &&
                isItemGlowUpOwned(entry.id, entry.quality)
              "
              :quality="entry.quality"
            />
          </div>

          <div
            :class="
              isThumbnailView
                ? [nameFadeThumbnailClass, 'pr-6']
                : [nameFadeStandardClass, editMode ? 'p-2' : 'p-3']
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
              class="relative z-10 mt-1 hidden flex-wrap gap-1 sm:@min-[6.5rem]:flex"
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

    <template #footer>
      <AdvancedFiltersDrawer
        :show="isAdvancedFiltersDrawerOpen"
        :fields="advancedFilterFields"
        :filters="advancedFilters"
        :loading="isFacetOptionsRefreshing"
        :options="advancedFacetOptions"
        :available-options="displayFacetData?.advanced"
        :docked="isAdvancedDrawerDocked"
        :result-count="error ? undefined : totalItems"
        :results-loading="loading || isListingPending"
        ignore-close-selector="[data-advanced-filters-trigger]"
        @update:show="isAdvancedFiltersDrawerOpen = $event"
        @update:filters="updateAdvancedFilters"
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
    Times,
    Filter,
    CheckCircle,
    TimesCircle,
    DotCircle,
  } from '@vicons/fa'
  import { NIcon } from 'naive-ui'
  import type {
    DropdownOption,
    SelectGroupOption,
    SelectOption,
    TreeSelectOption,
  } from 'naive-ui'

  definePageMeta({
    key: 'items-listing',
  })

  const { t, locale, getLocaleMessage } = useI18n()
  const dialog = useDialog()
  const message = useMessage()
  const { translateFilterToken } = useFilterToken()
  const localePath = useLocalePath()
  const NuxtLinkLocaleComponent = resolveComponent('NuxtLinkLocale')
  const route = useRoute()
  const { getImageSrc } = imageProvider()

  const routeListSlug = computed(() => getSeoListRouteSlug(route.path, 'items'))
  const routeItemType = computed(() =>
    resolveSeoItemTypeFromSlug(routeListSlug.value)
  )
  const routeSeoFilter = computed(() =>
    getSeoListRouteFilter(route.path, 'items')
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

  const availableItemTypes = standardItemTypes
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

  type ItemListingPrimaryFilter =
    'type' | 'quality' | 'version' | 'style' | 'label' | 'source' | null
  type CompendiumSection = 'outfits' | 'items' | 'momo' | 'makeups' | 'props'
  type IconSelectOption = SelectOption & { icon: Component }
  type BuildListingQueryOptions = {
    includeType?: boolean
    includeScopedFilters?: boolean
    includePiece?: boolean
    includePage?: boolean
    primaryFilter?: ItemListingPrimaryFilter
  }

  const resolveType = (value?: string | null) => {
    if (!value) return null
    if (value === 'all') return null
    if (isListingMissingFilterValue(value)) return value
    if ((availableItemTypes as string[]).includes(value)) return value
    const seoType = resolveSeoItemTypeFromSlug(value)
    if (seoType && (availableItemTypes as string[]).includes(seoType)) {
      return seoType
    }
    return null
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
  const itemApplicableSources = shallowRef<Set<string> | null>(null)
  const itemApplicableSourceDetails = shallowRef<Set<string> | null>(null)
  const allObtainOptions = computed(() => {
    const groupMap = new Map<string, { labelKey: string; ids: number[] }>()

    availableObtains.value.forEach((id) => {
      const groupKey = resolveObtainGroupKey(id)
      if (!groupKey) {
        return
      }
      const group = groupMap.get(groupKey)
      if (group) {
        group.ids.push(id)
      } else {
        const labelKey = resolveObtainGroupLabelKey(groupKey)
        if (!labelKey) {
          return
        }
        groupMap.set(groupKey, {
          labelKey,
          ids: [id],
        })
      }
    })

    return Array.from(groupMap.entries())
      .map(([groupKey, group]) => {
        const translated = t(group.labelKey)
        const fallback = group.labelKey.startsWith('obtain.')
          ? `Obtain ${group.ids[0]}`
          : group.labelKey
        const label = translated !== group.labelKey ? translated : fallback
        const enriched = group.ids.map((id) => ({
          id,
          version: getVersionFromId(id),
        }))
        const sortKey = getOldestVersion(
          enriched
            .map((entry) => entry.version)
            .filter((value): value is string => !!value)
        )
        return {
          label,
          value: groupKey,
          sortKey: sortKey ?? '',
        }
      })
      .sort((a, b) => {
        const versionComparison = compareOptionalVersionsAsc(
          a.sortKey,
          b.sortKey
        )
        if (versionComparison !== 0) return versionComparison
        return a.label.localeCompare(b.label)
      })
      .map(({ label, value }) => ({ label, value }))
  })
  const sourceTreeOptions = computed<TreeSelectOption[]>(() => {
    return [
      ...decorateListingSourceTreeOptions(
        createSourceTreeFilterOptions(allObtainOptions.value, t, 'item'),
        itemApplicableSources.value,
        itemApplicableSourceDetails.value
      ),
      ...(SHOW_LISTING_MISSING_FILTER_OPTIONS
        ? [
            {
              key: LISTING_MISSING_FILTER_VALUE,
              label: t('compendium.missing_value'),
              value: LISTING_MISSING_FILTER_VALUE,
            },
          ]
        : []),
    ]
  })

  const availableObtainValues = computed(() => [
    ...allObtainOptions.value.map((option) => option.value as string),
    LISTING_MISSING_FILTER_VALUE,
  ])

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

  const resolveObtain = (value?: string | null) => {
    if (!value) return null
    if (value === 'all') return null
    if (availableObtainValues.value.includes(value)) return value
    const ids = resolveObtainIdsFromValue(value)
    if (!ids) return null
    const groupKey = resolveObtainGroupKeyFromIds(ids)
    if (!groupKey) return null
    return availableObtainValues.value.includes(groupKey) ? groupKey : null
  }

  const resolveQuality = (value?: string | number | null) => {
    if (value === null || value === undefined || value === '') return null
    const parsed =
      typeof value === 'number' && Number.isFinite(value)
        ? value
        : Number(value)
    return resolveSeoItemQualitySlug(parsed) !== null ? parsed : null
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
  const resolveRouteTypeFilter = () =>
    routeItemType.value ?? resolveType(route.query.type?.toString() ?? null)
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
      'item'
    )
  const initialTypeFilter = resolveRouteTypeFilter()
  const typeFilter = ref<string | null>(initialTypeFilter)
  const initialTaxonomyFilters = normalizeItemSearchTaxonomyFilterSelection({
    itemType: initialTypeFilter,
    category: route.query.category?.toString() ?? null,
    subcategory: route.query.subcategory?.toString() ?? null,
  })
  const categoryFilter = ref<string | null>(initialTaxonomyFilters.category)
  const subcategoryFilter = ref<string | null>(
    initialTaxonomyFilters.subcategory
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
        'item'
      ),
    set: (value: string | null) => {
      const next = parseSourceTreeFilterValue(value, 'item')
      obtainFilter.value = resolveObtain(next.source)
      sourceDetailFilter.value = next.sourceDetail
    },
  })
  const variationFilter = ref<CatalogVariationFilter>(
    resolveVariationFilter(route.query.variations?.toString() ?? null)
  )
  const pieceFilter = ref(
    resolveCatalogItemPieceFilter(route.query.piece?.toString() ?? null)
  )

  const activeTypeLabel = computed(() =>
    isListingMissingFilterValue(typeFilter.value)
      ? t('compendium.missing_value')
      : typeFilter.value
        ? t(`type.${typeFilter.value}`)
        : null
  )
  const getPieceFilterLabel = (piece?: string | null) => {
    if (piece === 'outfit') return t('compendium.item_piece_filter.outfit')
    if (piece === 'individual') {
      return t('compendium.item_piece_filter.individual')
    }
    return null
  }
  const getVersionFilterLabel = (version?: string | null) => {
    if (!version) return null
    if (isListingMissingFilterValue(version)) {
      return t('compendium.missing_value')
    }
    const key = `version.${version}`
    const translated = t(key)
    return translated !== key ? `${version} - ${translated}` : version
  }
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
    const detail = getSourceDetails('item').find(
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
  const activeListFilterLabel = computed(
    () =>
      activeTypeLabel.value ??
      getPieceFilterLabel(pieceFilter.value) ??
      getQualityFilterLabel(qualityFilter.value) ??
      getVersionFilterLabel(versionFilter.value) ??
      getStyleFilterLabel(styleFilter.value) ??
      getTagFilterLabel(labelFilter.value) ??
      getSourceDetailFilterLabel(sourceDetailFilter.value) ??
      getSourceFilterLabel(obtainFilter.value)
  )
  const pageTitle = computed(() => {
    const title = activeListFilterLabel.value
      ? `${t('navigation.item')} - ${activeListFilterLabel.value}`
      : t('navigation.item')
    return `${title} - ${t('meta.game_title')} - ${t('navigation.title')}`
  })
  const description = computed(() => {
    const baseDescription = t('meta.description.items')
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

  const advancedFilters = ref<ItemSearchAdvancedFilters>(
    normalizeItemSearchCompendiumAdvancedFilters(
      resolveItemSearchAdvancedFilters(
        route.query as Record<string, unknown>,
        typeFilter.value
      ),
      typeFilter.value
    )
  )
  const isAdvancedFiltersDrawerOpen = ref(false)
  const hasRoomForAdvancedDrawer = useMediaQuery('(min-width: 80rem)')
  const isAdvancedDrawerDocked = computed(
    () => isAdvancedFiltersDrawerOpen.value && hasRoomForAdvancedDrawer.value
  )
  const currentPage = ref(normalizeCatalogListingPage(route.query.page))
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
  type ItemWardrobeFilter = 'all' | 'owned' | 'missing'
  type BatchScope = 'selected' | 'page' | 'all'
  const resolveWardrobeFilter = (value?: string | null): ItemWardrobeFilter => {
    if (value === 'owned' || value === 'missing') return value
    return 'all'
  }
  const wardrobeFilter = ref<ItemWardrobeFilter>(
    resolveWardrobeFilter(route.query.wardrobe?.toString() ?? null)
  )
  const editMode = useListingEditMode()
  const batchScope = ref<BatchScope>('selected')
  const selectedItemIds = ref<Set<number>>(new Set())
  const togglingItemIds = ref<Set<number>>(new Set())

  const {
    initialized: wardrobeInitialized,
    ownedItemIds,
    error: storageError,
    canMutate: isWardrobeReady,
    mutationVersion: wardrobeMutationVersion,
    init: initWardrobe,
    retry: retryWardrobeStorage,
    isItemOwned,
    getOwnershipTier,
    markItemsOwned,
  } = useWardrobe()
  const catalogIndex = useCatalogIndex()
  const getCatalogItemVariantType = (itemId: number) =>
    getItemVariantType(
      itemId,
      catalogIndex.index.value?.itemById.get(itemId)?.catalogGroupRootId
    )
  const { activeRegionScope } = useWardrobeSettings()
  const wardrobeModeError = ref<Error | null>(null)
  const wardrobeError = computed(() =>
    wardrobeFilter.value !== 'all' || editMode.value
      ? (storageError.value ?? wardrobeModeError.value)
      : wardrobeModeError.value
  )

  const advancedFilterFields = computed(() =>
    getItemSearchCompendiumAdvancedFields(typeFilter.value)
  )
  const activeAdvancedFilters = computed(() =>
    getActiveItemSearchAdvancedFilters(advancedFilters.value, typeFilter.value)
  )
  const activeAdvancedFiltersKey = computed(() =>
    serializeItemSearchAdvancedFilters(advancedFilters.value, typeFilter.value)
  )
  const activeAdvancedFilterCount = computed(
    () =>
      advancedFilterFields.value.filter((field) =>
        hasActiveItemSearchAdvancedFilterValue(
          activeAdvancedFilters.value[field] ?? null
        )
      ).length
  )
  const activeAdvancedFilterTags = computed(() =>
    advancedFilterFields.value.flatMap((field) =>
      [activeAdvancedFilters.value[field] ?? []].flat().map((value) => ({
        field,
        value,
        label: t(getItemSearchFieldLabelKey(field)),
        valueLabel: translateFilterToken(field, value),
      }))
    )
  )
  const supportsCategoryFilters = computed(
    () =>
      Boolean(typeFilter.value) &&
      !isListingMissingFilterValue(typeFilter.value)
  )
  const isCategoryFilterEnabled = computed(
    () => supportsCategoryFilters.value && allCategories.value.length > 0
  )
  const isSubcategoryFilterEnabled = computed(
    () =>
      supportsCategoryFilters.value &&
      !!categoryFilter.value &&
      allSubcategories.value.length > 0
  )
  const isAdvancedFiltersEnabled = computed(
    () => advancedFilterFields.value.length > 0
  )
  const disabledFilterTooltipShow = reactive({
    category: false,
    subcategory: false,
    advanced: false,
  })
  const categoryFilterDisabledReason = computed(() => {
    if (!supportsCategoryFilters.value) {
      return t('compendium.filter_select_slot_first')
    }
    if (isFacetOptionsRefreshing.value) return t('common.loading')
    return isCategoryFilterEnabled.value
      ? ''
      : t('compendium.filter_no_options')
  })
  const subcategoryFilterDisabledReason = computed(() => {
    if (!supportsCategoryFilters.value) {
      return t('compendium.filter_select_slot_first')
    }
    if (isCategoryFilterEnabled.value && !categoryFilter.value) {
      return t('compendium.filter_select_category_first')
    }
    if (isFacetOptionsRefreshing.value) return t('common.loading')
    return isSubcategoryFilterEnabled.value
      ? ''
      : t('compendium.filter_no_options')
  })
  const advancedFiltersDisabledReason = computed(() => {
    if (isAdvancedFiltersEnabled.value) return ''
    return supportsCategoryFilters.value
      ? t('compendium.advanced_filters_empty')
      : t('compendium.filter_select_slot_first')
  })
  const hasActiveAdvancedFilters = computed(
    () => activeAdvancedFilterCount.value > 0
  )
  const shouldFetchFacets = computed(
    () =>
      Boolean(typeFilter.value) &&
      !isListingMissingFilterValue(typeFilter.value) &&
      (!!typeFilter.value || isAdvancedFiltersEnabled.value)
  )
  const secondaryFilterCount = computed(
    () =>
      [
        versionFilter.value,
        styleFilter.value,
        labelFilter.value,
        sourceTreeFilter.value,
        typeFilter.value,
        categoryFilter.value,
        subcategoryFilter.value,
      ].filter((value) => value !== null).length +
      activeAdvancedFilterCount.value
  )

  const hasFilters = computed(
    () =>
      qualityFilter.value !== null ||
      typeFilter.value !== null ||
      categoryFilter.value !== null ||
      subcategoryFilter.value !== null ||
      versionFilter.value !== null ||
      styleFilter.value !== null ||
      labelFilter.value !== null ||
      obtainFilter.value !== null ||
      sourceDetailFilter.value !== null ||
      pieceFilter.value !== 'all' ||
      variationFilter.value !== 'base' ||
      wardrobeFilter.value !== 'all' ||
      activeAdvancedFilterCount.value > 0
  )
  const selectionFilterKey = computed(() =>
    JSON.stringify({
      quality: qualityFilter.value,
      type: typeFilter.value,
      category: categoryFilter.value,
      subcategory: subcategoryFilter.value,
      version: versionFilter.value,
      style: styleFilter.value,
      label: labelFilter.value,
      obtain: obtainFilter.value,
      sourceDetail: sourceDetailFilter.value,
      piece: pieceFilter.value,
      variations: variationFilter.value,
      wardrobe: wardrobeFilter.value,
      advanced: activeAdvancedFiltersKey.value,
    })
  )

  const { fetchItemSearchFacets } = useSupabaseItems()

  type ItemFacetData = ItemSearchFacetResponse & {
    cacheKey: string
    resolved: boolean
  }

  const createEmptyFacetData = (cacheKey: string): ItemFacetData => ({
    categories: [],
    subcategories: [],
    advanced: {},
    cacheKey,
    resolved: true,
  })
  const createPendingFacetData = (cacheKey: string): ItemFacetData => ({
    ...createEmptyFacetData(cacheKey),
    resolved: false,
  })

  const facetCacheKey = computed(() =>
    shouldFetchFacets.value
      ? `item-facets-${qualityFilter.value ?? 'all'}-${typeFilter.value ?? 'all'}-${
          categoryFilter.value ?? 'all'
        }-${subcategoryFilter.value ?? 'all'}-${activeAdvancedFiltersKey.value || 'none'}-${
          styleFilter.value ?? 'all'
        }-${labelFilter.value ?? 'all'}-${
          versionFilter.value ?? 'all'
        }-${obtainFilter.value ?? 'all'}-${sourceDetailFilter.value ?? 'all'}`
      : 'item-facets-disabled'
  )
  const cacheKey = computed(
    () =>
      `items-${qualityFilter.value ?? 'all'}-${typeFilter.value ?? 'all'}-${
        categoryFilter.value ?? 'all'
      }-${subcategoryFilter.value ?? 'all'}-${
        activeAdvancedFiltersKey.value || 'none'
      }-${
        styleFilter.value ?? 'all'
      }-${labelFilter.value ?? 'all'}-${versionFilter.value ?? 'all'}-${
        obtainFilter.value ?? 'all'
      }-${sourceDetailFilter.value ?? 'all'}-${sourceGroupsReady.value}-${pieceFilter.value}-${variationFilter.value}-${
        wardrobeFilter.value
      }-${activeRegionScope.value}-${getListingWardrobeCacheKey(
        wardrobeFilter.value,
        wardrobeMutationVersion.value
      )}-${currentPage.value}-${pageSize.value}-${viewMode.value}`
  )
  const buildItemFetchFilters = () => ({
    quality: qualityFilter.value,
    type: typeFilter.value,
    category: supportsCategoryFilters.value ? categoryFilter.value : null,
    subcategory: supportsCategoryFilters.value ? subcategoryFilter.value : null,
    version: versionFilter.value,
    style: styleFilter.value,
    label: labelFilter.value,
    source: obtainFilter.value,
    sourceDetail: sourceDetailFilter.value,
    piece: pieceFilter.value,
    variations: variationFilter.value,
    ...activeAdvancedFilters.value,
  })

  const catalogListingQuery = computed(() => ({
    entity: 'item' as const,
    filters: buildItemFetchFilters(),
    page: currentPage.value,
    pageSize: pageSize.value,
    ownershipMode: wardrobeFilter.value,
    regionScope: activeRegionScope.value,
  }))

  const [facetsAsyncData, itemsAsyncData] = await Promise.all([
    useAsyncData(
      'items-facets',
      async () => {
        const requestFacetCacheKey = facetCacheKey.value
        if (!shouldFetchFacets.value) {
          return createEmptyFacetData(requestFacetCacheKey)
        }

        const facets = await fetchItemSearchFacets({
          quality: qualityFilter.value,
          type: typeFilter.value,
          category: supportsCategoryFilters.value ? categoryFilter.value : null,
          subcategory: supportsCategoryFilters.value
            ? subcategoryFilter.value
            : null,
          version: isListingMissingFilterValue(versionFilter.value)
            ? null
            : versionFilter.value,
          style: isListingMissingFilterValue(styleFilter.value)
            ? null
            : styleFilter.value,
          label: isListingMissingFilterValue(labelFilter.value)
            ? null
            : labelFilter.value,
          source: isListingMissingFilterValue(obtainFilter.value)
            ? null
            : obtainFilter.value,
          ...activeAdvancedFilters.value,
        })

        return {
          ...facets,
          cacheKey: requestFacetCacheKey,
          resolved: true,
        }
      },
      {
        default: () => createPendingFacetData(facetCacheKey.value),
        dedupe: 'cancel',
        deep: false,
        lazy: true,
        server: false,
        watch: [facetCacheKey],
      }
    ),
    useCatalogListing<ItemListEntry>({
      key: cacheKey,
      query: catalogListingQuery,
      wardrobe: {
        initialized: wardrobeInitialized,
        storageError,
        ownedItemIds,
        init: initWardrobe,
        isItemOwned,
      },
      onWardrobeModeError: (nextError) => {
        wardrobeModeError.value = nextError
      },
    }),
  ])

  const { data: itemSearchFacets } = facetsAsyncData
  const {
    data: compendiumData,
    pending: isListingPending,
    status: requestStatus,
    error,
    refresh: loadData,
    fetchMatchingIds: fetchMatchingItemIds,
  } = itemsAsyncData

  const itemFacetKey = computed(() =>
    JSON.stringify({
      ...buildItemFetchFilters(),
      wardrobe: wardrobeFilter.value,
      wardrobeReady: wardrobeInitialized.value,
      wardrobeVersion: wardrobeMutationVersion.value,
      region: activeRegionScope.value,
      sourceGroups: sourceGroupsReady.value,
    })
  )
  const { entriesByFilter: itemFacetEntries, ready: itemFacetsReady } =
    await useCatalogListingFacets({
      key: () => itemFacetKey.value,
      query: () => ({
        entity: 'item',
        filters: buildItemFetchFilters(),
        page: 1,
        pageSize: Number.MAX_SAFE_INTEGER,
        ownershipMode: wardrobeInitialized.value ? wardrobeFilter.value : 'all',
        regionScope: activeRegionScope.value,
        wardrobe: {
          ownedItemIds: ownedItemIds.value,
          isItemOwned,
        },
      }),
      filterKeys: [
        'quality',
        'type',
        'version',
        'style',
        'label',
        'source',
        'sourceDetail',
        'piece',
        'variations',
        'ownershipMode',
      ],
    })

  const getItemFacetEntries = (filter: string) =>
    itemFacetEntries.value[filter] ?? []
  watchEffect(() => {
    if (!itemFacetsReady.value) {
      itemApplicableSources.value = null
      itemApplicableSourceDetails.value = null
      return
    }

    const entries = getItemFacetEntries('source')
    itemApplicableSources.value = new Set(
      allObtainOptions.value
        .map((option) => option.value as string)
        .filter((value) => hasCatalogSourceFacetValue(entries, value, 'item'))
    )
    const detailEntries = getItemFacetEntries('sourceDetail')
    itemApplicableSourceDetails.value = new Set(
      getSourceDetails('item')
        .filter((detail) =>
          detailEntries.some((entry) =>
            matchesSourceDetailFilter(
              entry,
              { source: detail.source, sourceDetail: detail.key },
              'item'
            )
          )
        )
        .map((detail) => `${detail.source}:${detail.key}`)
    )
  })
  const itemQualityOptions = computed(() => {
    return [8, 5, 4, 3, 2]
  })
  const itemUnavailableQualities = computed(() =>
    itemFacetsReady.value
      ? itemQualityOptions.value.filter(
          (quality) =>
            !hasCatalogQualityFacetValue(
              getItemFacetEntries('quality'),
              quality
            )
        )
      : []
  )
  const itemUnavailableVariations = computed(() =>
    itemFacetsReady.value
      ? (
          ['base', 'all', 'evo1', 'evo2', 'evo3', 'all-evos', 'glowup'] as const
        ).filter(
          (value) =>
            !hasCatalogVariationFacetValue(
              getItemFacetEntries('variations'),
              value,
              'item'
            )
        )
      : []
  )

  const entries = computed(() => {
    const data = (compendiumData.value?.data || []) as ItemListEntry[]

    return data.map((entry) => ({
      id: entry.id,
      quality: entry.quality,
      name: t(`item.${entry.id}.name`),
      image: getImageSrc('item', entry.id),
      type: entry.type ? t(`type.${entry.type}`) : null,
      styleLabel: entry.style ? t(entry.style) : null,
      styleKey: entry.style ? resolveStyleKeyFromI18nKey(entry.style) : null,
    }))
  })
  useCompendiumBrowseSource({
    entity: 'item',
    pageIds: () => entries.value.map((entry) => entry.id),
    fetchIds: () => fetchMatchingItemIds(),
  })
  const loading = computed(() =>
    isListingInitialLoading({
      error: error.value,
      entryCount: entries.value.length,
      pending: isListingPending.value,
      status: requestStatus.value,
    })
  )
  const totalItems = computed(() => compendiumData.value?.total || 0)
  const entryCountLabels = computed(() => ({
    singular: t('common.item'),
    plural: t('common.items'),
  }))
  const wardrobeFilterOptions = computed<IconSelectOption[]>(() => [
    {
      label: t('common.all'),
      value: 'all',
      icon: DotCircle,
    },
    {
      label: t('wardrobe.status.owned'),
      value: 'owned',
      icon: CheckCircle,
      class: listingFacetOptionClass(
        !itemFacetsReady.value ||
          !wardrobeInitialized.value ||
          getItemFacetEntries('ownershipMode').some((entry) =>
            isItemOwned(entry.id)
          )
      ),
    },
    {
      label: t('wardrobe.status.missing'),
      value: 'missing',
      icon: TimesCircle,
      class: listingFacetOptionClass(
        !itemFacetsReady.value ||
          !wardrobeInitialized.value ||
          getItemFacetEntries('ownershipMode').some(
            (entry) => !isItemOwned(entry.id)
          )
      ),
    },
  ])
  const renderIconSelectOptionLabel = (option: SelectOption) => {
    const { icon } = option as IconSelectOption
    return h('div', { class: 'flex items-center gap-2' }, [
      h(NIcon, { size: 16 }, { default: () => h(icon) }),
      h('span', null, String(option.label ?? '')),
    ])
  }
  const renderWardrobeFilterOptionLabel = renderIconSelectOptionLabel

  const TIER_ENTRY_LIMIT = 200
  const isTierlistDisabled = computed(
    () =>
      editMode.value ||
      loading.value ||
      !!error.value ||
      totalItems.value > TIER_ENTRY_LIMIT
  )

  const buildAdvancedFilterQuery = () =>
    buildItemSearchAdvancedFilterQuery(
      advancedFilters.value,
      typeFilter.value,
      advancedFilterFields.value
    )

  const currentListingPath = computed(() => {
    const typeSlug = resolveSeoItemTypeSlug(typeFilter.value)
    if (typeSlug) {
      return {
        path: `/items/${typeSlug}`,
        primaryFilter: 'type' as ItemListingPrimaryFilter,
      }
    }

    const qualitySlug = resolveSeoItemQualitySlug(qualityFilter.value)
    if (qualitySlug) {
      return {
        path: `/items/quality/${qualitySlug}`,
        primaryFilter: 'quality' as ItemListingPrimaryFilter,
      }
    }

    const versionSlug = resolveSeoVersionSlug(versionFilter.value)
    if (versionSlug) {
      return {
        path: `/items/version/${versionSlug}`,
        primaryFilter: 'version' as ItemListingPrimaryFilter,
      }
    }

    const styleSlug = resolveSeoStyleSlug(styleFilter.value)
    if (styleSlug) {
      return {
        path: `/items/style/${styleSlug}`,
        primaryFilter: 'style' as ItemListingPrimaryFilter,
      }
    }

    const labelSlug = resolveSeoTagSlug(labelFilter.value)
    if (labelSlug) {
      return {
        path: `/items/tag/${labelSlug}`,
        primaryFilter: 'label' as ItemListingPrimaryFilter,
      }
    }

    const sourceSlug = resolveSeoItemSourceSlug(obtainFilter.value)
    if (sourceSlug) {
      return {
        path: `/items/source/${sourceSlug}`,
        primaryFilter: 'source' as ItemListingPrimaryFilter,
      }
    }

    return {
      path: '/items',
      primaryFilter: null,
    }
  })
  const compendiumSection = 'items' as const
  const compendiumSectionOptions = computed<IconSelectOption[]>(() => [
    { label: t('common.outfits'), value: 'outfits', icon: Tshirt },
    { label: t('common.items'), value: 'items', icon: ListAlt },
    { label: t('common.makeups'), value: 'makeups', icon: PaintBrush },
    { label: t('common.momo'), value: 'momo', icon: Paw },
    { label: t('common.props'), value: 'props', icon: Box },
  ])
  const renderCompendiumSectionOptionLabel = renderIconSelectOptionLabel

  const buildListingQuery = ({
    includeType = true,
    includeScopedFilters = includeType,
    includePiece = true,
    includePage = true,
    primaryFilter = null,
  }: BuildListingQueryOptions = {}) => ({
    ...(primaryFilter !== 'quality' &&
      qualityFilter.value && { quality: qualityFilter.value }),
    ...(primaryFilter !== 'type' &&
      includeType &&
      typeFilter.value && {
        type: typeFilter.value,
      }),
    ...(includeScopedFilters &&
      supportsCategoryFilters.value &&
      categoryFilter.value && {
        category: categoryFilter.value,
      }),
    ...(includeScopedFilters &&
      supportsCategoryFilters.value &&
      categoryFilter.value &&
      subcategoryFilter.value && {
        subcategory: subcategoryFilter.value,
      }),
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
    ...(includePiece &&
      pieceFilter.value !== 'all' && {
        piece: pieceFilter.value,
      }),
    ...(variationFilter.value !== 'base' && {
      variations: variationFilter.value,
    }),
    ...(includeScopedFilters && buildAdvancedFilterQuery()),
    ...(wardrobeFilter.value !== 'all' && { wardrobe: wardrobeFilter.value }),
    ...(includePage && currentPage.value > 1 && { page: currentPage.value }),
  })
  const buildTierlistQuery = () => ({
    mode: 'items',
    ...(qualityFilter.value !== null && { quality: qualityFilter.value }),
    ...(typeFilter.value && { type: typeFilter.value }),
    ...(supportsCategoryFilters.value &&
      categoryFilter.value && {
        category: categoryFilter.value,
      }),
    ...(supportsCategoryFilters.value &&
      categoryFilter.value &&
      subcategoryFilter.value && {
        subcategory: subcategoryFilter.value,
      }),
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
    ...buildAdvancedFilterQuery(),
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

  const isItemBatchSelected = (itemId: number) =>
    batchScope.value === 'selected' ? selectedItemIds.value.has(itemId) : true

  const materializeVisibleItemSelection = () => {
    selectedItemIds.value = new Set(entries.value.map((entry) => entry.id))
    batchScope.value = 'selected'
  }

  const updateItemSelection = (itemId: number, checked: boolean) => {
    if (batchScope.value !== 'selected') {
      materializeVisibleItemSelection()
    }

    const nextSelection = new Set(selectedItemIds.value)
    if (checked) {
      nextSelection.add(itemId)
    } else {
      nextSelection.delete(itemId)
    }
    selectedItemIds.value = nextSelection
  }

  const clearSelection = () => {
    selectedItemIds.value = new Set()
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
  const itemQualityById = computed(
    () => new Map(entries.value.map((entry) => [entry.id, entry.quality]))
  )
  const resolveItemQuality = (itemId: number) =>
    itemQualityById.value.get(itemId) ??
    catalogIndex.index.value?.itemById.get(itemId)?.quality ??
    null
  const getCatalogRelatedItemIds = (
    itemId: number,
    index: CatalogLocalIndex | null = catalogIndex.index.value
  ) => getCatalogGroupIds(index, 'item', itemId)
  const getItemGlowUpIds = (itemId: number) =>
    getCatalogRelatedItemIds(itemId).filter(
      (relatedId) => getCatalogItemVariantType(relatedId) === 'glowup'
    )
  const isItemGlowUpOwned = (itemId: number, _quality: number) => {
    const glowUpIds = getItemGlowUpIds(itemId)
    return glowUpIds.length > 0 && glowUpIds.every(isItemOwned)
  }
  const areItemGlowUpsOwned = (itemIds: readonly number[]) =>
    itemIds.length > 0 &&
    itemIds.every((itemId) => {
      const quality = resolveItemQuality(itemId)
      return quality !== null && isItemGlowUpOwned(itemId, quality)
    })
  const getSelectedItemQualities = () => {
    const qualities = Array.from(selectedItemIds.value).map(resolveItemQuality)
    return qualities.every((quality): quality is number => quality !== null)
      ? qualities
      : []
  }
  const batchItemIdsForMenu = computed(() => {
    if (batchScope.value === 'selected')
      return Array.from(selectedItemIds.value)
    if (batchScope.value === 'page')
      return entries.value.map((entry) => entry.id)
    return totalItems.value === entries.value.length
      ? entries.value.map((entry) => entry.id)
      : []
  })
  const batchItemQualities = computed(() => {
    if (batchScope.value === 'selected') return getSelectedItemQualities()
    if (batchScope.value === 'page')
      return entries.value.map((entry) => entry.quality)
    if (qualityFilter.value !== null && totalItems.value > 0) {
      return [qualityFilter.value]
    }
    return totalItems.value === entries.value.length
      ? entries.value.map((entry) => entry.quality)
      : []
  })
  const batchVariationMarkOptions = computed(() =>
    variationFilter.value === 'base'
      ? getApplicableVariantMarkOptions(
          batchItemQualities.value,
          areItemGlowUpsOwned(batchItemIdsForMenu.value)
        )
      : selectedVariationMarkOptions.value
  )
  const getItemVariationMarkOptions = (itemId: number, quality: number) =>
    getApplicableVariantMarkOptions(
      [quality],
      isItemGlowUpOwned(itemId, quality)
    )
  const getVariantMarkMaxRank = (key: WardrobeVariantMarkKey) => {
    if (key === 'base') return 0
    if (key === 'glowup') return 1
    if (key === 'evo1') return 2
    if (key === 'evo2') return 3
    if (key === 'evo3') return 4
    return 0
  }
  const getVariantRank = (variantType: VariantType) => {
    if (variantType === 'base') return 0
    if (variantType === 'glowup') return 1
    if (variantType === 'evo1') return 2
    if (variantType === 'evo2') return 3
    return 4
  }
  const getEvoLevel = (variantType: VariantType) => {
    if (variantType === 'evo1') return 1
    if (variantType === 'evo2') return 2
    if (variantType === 'evo3') return 3
    return null
  }
  const getItemIdsForVariantMark = async (
    itemIds: readonly number[],
    key: string
  ) => {
    await catalogIndex.load(['items'])
    const index = catalogIndex.index.value
    const variantKey = key as WardrobeVariantMarkKey

    return normalizeWardrobeItemIds(
      itemIds.flatMap((itemId) => {
        const relatedIds = getCatalogRelatedItemIds(itemId, index)
        const maxRank = getVariantMarkMaxRank(variantKey)
        if (variantKey === 'complete-set') return relatedIds

        return relatedIds.filter((relatedId) => {
          const variantType = getCatalogItemVariantType(relatedId)
          return variantKey === 'glowup'
            ? variantType === 'base' || variantType === 'glowup'
            : variantType !== 'glowup' && getVariantRank(variantType) <= maxRank
        })
      })
    ).filter((itemId) => !index || index.itemById.has(itemId))
  }
  const getItemIdsForVariantMarkClear = async (
    itemIds: readonly number[],
    key: string
  ) => {
    await catalogIndex.load(['items'])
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

    return normalizeWardrobeItemIds(
      itemIds.flatMap((itemId) => {
        return getCatalogRelatedItemIds(itemId, index).filter((relatedId) => {
          const variantType = getCatalogItemVariantType(relatedId)
          return (
            variantType !== 'glowup' && getVariantRank(variantType) > maxRank
          )
        })
      })
    ).filter((itemId) => !index || index.itemById.has(itemId))
  }
  const getItemIdsForGlowUp = async (itemIds: readonly number[]) => {
    await catalogIndex.load(['items'])
    const index = catalogIndex.index.value

    return normalizeWardrobeItemIds(
      itemIds.flatMap((itemId) => {
        const item = index?.itemById.get(itemId)
        const quality = item?.quality ?? 5
        return getItemGlowUpIds(itemId, quality)
      })
    ).filter((itemId) => !index || index.itemById.has(itemId))
  }
  const getItemIdsForVariantUnmark = async (itemIds: readonly number[]) => {
    await catalogIndex.load(['items'])
    const index = catalogIndex.index.value

    return normalizeWardrobeItemIds(
      itemIds.flatMap((itemId) => {
        const minRank = getVariantRank(getCatalogItemVariantType(itemId))
        return getCatalogRelatedItemIds(itemId, index).filter(
          (relatedId) =>
            getVariantRank(getCatalogItemVariantType(relatedId)) >= minRank
        )
      })
    ).filter((itemId) => !index || index.itemById.has(itemId))
  }
  const getItemIdsForVariantFamilyUnmark = async (
    itemIds: readonly number[]
  ) => {
    await catalogIndex.load(['items'])
    const index = catalogIndex.index.value

    return normalizeWardrobeItemIds(
      itemIds.flatMap((itemId) => {
        return getCatalogRelatedItemIds(itemId, index)
      })
    ).filter((itemId) => !index || index.itemById.has(itemId))
  }
  const getItemIdsForCurrentMark = async (itemIds: readonly number[]) => {
    await catalogIndex.load(['items'])
    const index = catalogIndex.index.value

    return normalizeWardrobeItemIds(
      itemIds.flatMap((itemId) => {
        if (getCatalogItemVariantType(itemId) !== 'glowup') return [itemId]

        return getCatalogRelatedItemIds(itemId, index).filter((relatedId) => {
          const variantType = getCatalogItemVariantType(relatedId)
          return variantType === 'base' || relatedId === itemId
        })
      })
    ).filter((itemId) => !index || index.itemById.has(itemId))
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

  const setItemToggleLoading = (itemId: number, loading: boolean) => {
    const nextIds = new Set(togglingItemIds.value)
    if (loading) {
      nextIds.add(itemId)
    } else {
      nextIds.delete(itemId)
    }
    togglingItemIds.value = nextIds
  }

  const isItemToggleLoading = (itemId: number) =>
    togglingItemIds.value.has(itemId)

  const getItemEvoLevel = (itemId: number, quality: number) => {
    if (quality < 4) return null

    return getCatalogRelatedItemIds(itemId).reduce<number | null>(
      (level, relatedId) => {
        const variantType = getCatalogItemVariantType(relatedId)
        const evoLevel = getEvoLevel(variantType)
        return evoLevel && isItemOwned(relatedId)
          ? Math.max(level ?? 0, evoLevel)
          : level
      },
      null
    )
  }

  const getItemWardrobeStatus = (itemId: number, quality: number) => {
    if (getItemEvoLevel(itemId, quality)) return 'evo-owned'
    if (isItemGlowUpOwned(itemId, quality)) return 'glowup-owned'
    if (isItemOwned(itemId)) return 'item-owned'
    return null
  }
  const getVisibleItemWardrobeStatus = (itemId: number, quality: number) => {
    if (variationFilter.value === 'base') {
      return getItemWardrobeStatus(itemId, quality)
    }
    return isItemOwned(itemId) ? 'item-owned' : null
  }
  const getItemWardrobeDisplayStatus = (itemId: number, quality: number) => {
    const status = getVisibleItemWardrobeStatus(itemId, quality)
    return variationFilter.value === 'base' ||
      (status !== 'evo-owned' && status !== 'glowup-owned')
      ? status
      : 'item-owned'
  }

  const toggleVisibleItemOwned = async (itemId: number, quality: number) => {
    if (isItemToggleLoading(itemId)) return

    setItemToggleLoading(itemId, true)
    try {
      if (getVisibleItemWardrobeStatus(itemId, quality)) {
        if (variationFilter.value !== 'base') {
          await markItemsOwned([itemId], false)
          return
        }

        const itemIds = await getItemIdsForVariantUnmark([itemId])
        if (itemIds.length > 0) {
          await markItemsOwned(itemIds, false)
        }
        return
      }

      const itemIds =
        variationFilter.value !== 'base'
          ? await getItemIdsForCurrentMark([itemId])
          : [itemId]
      await markItemsOwned(itemIds, true)
    } catch {
      message.error(t('wardrobe.error.save'))
    } finally {
      setItemToggleLoading(itemId, false)
    }
  }

  const markVisibleItemVariantOwned = async (itemId: number, key: string) => {
    if (isItemToggleLoading(itemId)) return

    setItemToggleLoading(itemId, true)
    try {
      if (key === 'mark-current-owned') {
        const itemIds = await getItemIdsForCurrentMark([itemId])
        await markItemsOwned(itemIds, true)
        return
      }
      if (key === 'unmark-current') {
        await markItemsOwned([itemId], false)
        return
      }
      if (key === 'unmark-all') {
        const itemIds = await getItemIdsForVariantFamilyUnmark([itemId])
        if (itemIds.length > 0) {
          await markItemsOwned(itemIds, false)
        }
        return
      }
      if (key === 'glowup') {
        const glowUpIds = await getItemIdsForGlowUp([itemId])
        if (glowUpIds.length > 0 && glowUpIds.every(isItemOwned)) {
          await markItemsOwned(glowUpIds, false)
          return
        }
      }

      const itemIds = await getItemIdsForVariantMark([itemId], key)
      const clearItemIds = await getItemIdsForVariantMarkClear([itemId], key)
      if (itemIds.length > 0) {
        await markItemsOwned(itemIds, true)
      }
      if (clearItemIds.length > 0) {
        await markItemsOwned(clearItemIds, false)
      }
    } catch {
      message.error(t('wardrobe.error.save'))
    } finally {
      setItemToggleLoading(itemId, false)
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

  const handleItemCardClick = (
    itemId: number,
    event: MouseEvent | KeyboardEvent
  ) => {
    if (isListingCardControlClick(event)) return

    if (editMode.value) {
      updateItemSelection(itemId, !isItemBatchSelected(itemId))
      return
    }

    navigateToDetail(itemId)
  }

  const getBatchItemIds = async () => {
    if (batchScope.value === 'selected') {
      return Array.from(selectedItemIds.value)
    }

    if (batchScope.value === 'page') {
      return entries.value.map((entry) => entry.id)
    }

    const idResponse = await fetchMatchingItemIds()
    return idResponse.ids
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
      const batchItemIds = await getBatchItemIds()
      if (batchItemIds.length === 0) return

      const itemIds = owned
        ? batchItemIds
        : await getItemIdsForVariantUnmark(batchItemIds)
      if (itemIds.length === 0) return

      if (
        batchScope.value === 'all' &&
        !(await confirmAllMatching(owned, itemIds.length))
      ) {
        return
      }

      await markItemsOwned(itemIds, owned)
      if (batchScope.value === 'selected') {
        clearSelection()
      }
    } catch {
      message.error(t('wardrobe.error.save'))
    }
  }

  const applyBatchVariantOwnership = async (key: string) => {
    try {
      const baseItemIds = await getBatchItemIds()
      if (baseItemIds.length === 0) return

      if (key === 'mark-current-owned' || key === 'unmark-current') {
        const owned = key === 'mark-current-owned'
        const itemIds = owned
          ? await getItemIdsForCurrentMark(baseItemIds)
          : baseItemIds
        if (
          batchScope.value === 'all' &&
          !(await confirmAllMatching(owned, itemIds.length))
        ) {
          return
        }

        await markItemsOwned(itemIds, owned)
        if (batchScope.value === 'selected') {
          clearSelection()
        }
        return
      }

      if (key === 'unmark-all') {
        const itemIds = await getItemIdsForVariantFamilyUnmark(baseItemIds)
        if (itemIds.length === 0) return

        if (
          batchScope.value === 'all' &&
          !(await confirmAllMatching(false, itemIds.length))
        ) {
          return
        }

        await markItemsOwned(itemIds, false)
        if (batchScope.value === 'selected') {
          clearSelection()
        }
        return
      }

      if (key === 'glowup') {
        const glowUpIds = await getItemIdsForGlowUp(baseItemIds)
        if (glowUpIds.length > 0 && glowUpIds.every(isItemOwned)) {
          if (
            batchScope.value === 'all' &&
            !(await confirmAllMatching(false, glowUpIds.length))
          ) {
            return
          }

          await markItemsOwned(glowUpIds, false)
          if (batchScope.value === 'selected') {
            clearSelection()
          }
          return
        }
      }

      const itemIds = await getItemIdsForVariantMark(baseItemIds, key)
      const clearItemIds = await getItemIdsForVariantMarkClear(baseItemIds, key)
      const affectedItemIds = normalizeWardrobeItemIds([
        ...itemIds,
        ...clearItemIds,
      ])
      if (affectedItemIds.length === 0) return

      if (
        batchScope.value === 'all' &&
        !(await confirmAllMatching(true, affectedItemIds.length))
      ) {
        return
      }

      if (itemIds.length > 0) {
        await markItemsOwned(itemIds, true)
      }
      if (clearItemIds.length > 0) {
        await markItemsOwned(clearItemIds, false)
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
    if (nextSection === 'items') return

    if (nextSection === 'props') {
      navigateTo(
        localePath({
          path: '/props',
          query: buildCompendiumSwitchQuery('items', nextSection, {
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
          query: buildCompendiumSwitchQuery('items', nextSection, {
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
        query: buildListingQuery({
          includeType: false,
          includeScopedFilters: false,
          includePiece: false,
          includePage: false,
        }),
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
          includeType: false,
          includeScopedFilters: true,
          primaryFilter: listingPath.primaryFilter,
        }),
      }
    })

  const updateTypeFilter = (nextType: string | null) => {
    if (nextType === typeFilter.value) return

    categoryFilter.value = null
    subcategoryFilter.value = null
    advancedFilters.value = createEmptyItemSearchAdvancedFilters()
    isAdvancedFiltersDrawerOpen.value = false
    currentPage.value = 1
    typeFilter.value = nextType
  }

  const updateCategoryFilter = (nextCategory: string | null) => {
    if (nextCategory === categoryFilter.value) return

    subcategoryFilter.value = null
    currentPage.value = 1
    categoryFilter.value = nextCategory
  }

  watch(qualityFilter, () => {
    currentPage.value = 1
  })

  watch([routeItemType, () => route.query.type], () => {
    const nextType = resolveRouteTypeFilter()
    if (nextType !== typeFilter.value) {
      updateTypeFilter(nextType)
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

  watch([routeLabelFilter, () => route.query.label], () => {
    const nextLabel = resolveRouteLabelFilter()
    if (nextLabel !== labelFilter.value) {
      labelFilter.value = nextLabel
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
    () => route.query.piece,
    () => {
      const nextPieceFilter = resolveCatalogItemPieceFilter(
        route.query.piece?.toString() ?? null
      )
      if (nextPieceFilter !== pieceFilter.value) {
        pieceFilter.value = nextPieceFilter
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

  watch(supportsCategoryFilters, (isSupported) => {
    if (isSupported) return

    categoryFilter.value = null
    subcategoryFilter.value = null
  })

  watch(categoryFilter, () => {
    currentPage.value = 1
  })

  watch(subcategoryFilter, () => {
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
      'item'
    )
  })

  watch(sourceDetailFilter, () => {
    currentPage.value = 1
  })

  watch(variationFilter, () => {
    currentPage.value = 1
  })

  watch(pieceFilter, () => {
    currentPage.value = 1
  })

  watch(wardrobeFilter, () => {
    currentPage.value = 1
  })

  watch(activeAdvancedFiltersKey, () => {
    currentPage.value = 1
  })

  watch(selectionFilterKey, () => {
    if (editMode.value) {
      clearSelection()
    }
  })

  watch(
    [
      qualityFilter,
      typeFilter,
      categoryFilter,
      subcategoryFilter,
      versionFilter,
      styleFilter,
      labelFilter,
      obtainFilter,
      sourceDetailFilter,
      pieceFilter,
      variationFilter,
      wardrobeFilter,
      activeAdvancedFiltersKey,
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

  const retryWardrobeMode = () => {
    wardrobeModeError.value = null
    retryWardrobeStorage()
    loadData()
  }

  const toggleAdvancedFiltersDrawer = () => {
    if (!isAdvancedFiltersEnabled.value) return

    isAdvancedFiltersDrawerOpen.value = !isAdvancedFiltersDrawerOpen.value
  }

  const clearAdvancedFilters = () => {
    if (!hasActiveAdvancedFilters.value) return

    advancedFilters.value = createEmptyItemSearchAdvancedFilters()
  }

  const clearFilters = () => {
    qualityFilter.value = null
    updateTypeFilter(null)
    categoryFilter.value = null
    subcategoryFilter.value = null
    versionFilter.value = null
    styleFilter.value = null
    labelFilter.value = null
    obtainFilter.value = null
    sourceDetailFilter.value = null
    pieceFilter.value = 'all'
    variationFilter.value = 'base'
    wardrobeFilter.value = 'all'
    advancedFilters.value = createEmptyItemSearchAdvancedFilters()
    isAdvancedFiltersDrawerOpen.value = false
    currentPage.value = 1
  }

  const availableTypes = computed(() => {
    const types = standardItemTypes.slice()
    return types.sort((a, b) => {
      const orderA = itemCategoryOrder[a] ?? 999
      const orderB = itemCategoryOrder[b] ?? 999
      return orderA - orderB
    })
  })

  const typeOptions = computed(() => {
    const isAvailable = (type: ItemType) =>
      !itemFacetsReady.value ||
      hasCatalogTypeFacetValue(getItemFacetEntries('type'), type)
    const types = availableTypes.value

    const grouped: Record<'clothes' | 'accessories' | 'other', ItemType[]> = {
      clothes: [],
      accessories: [],
      other: [],
    }

    types.filter(isAvailable).forEach((type) => {
      const category = getItemTypeCategory(type)
      if (category === 'makeups') return
      grouped[category].push(type)
    })

    const options: Array<SelectOption | SelectGroupOption> = []

    if (grouped.clothes && grouped.clothes.length > 0) {
      options.push({
        type: 'group',
        label: t('tracker.items.category.clothes'),
        key: 'clothes',
        children: grouped.clothes.map((type) => ({
          label: t(`type.${type}`),
          value: type,
          class: listingFacetOptionClass(
            !itemFacetsReady.value ||
              hasCatalogTypeFacetValue(getItemFacetEntries('type'), type)
          ),
        })),
      })
    }

    if (grouped.accessories && grouped.accessories.length > 0) {
      options.push({
        type: 'group',
        label: t('tracker.items.category.accessories'),
        key: 'accessories',
        children: grouped.accessories.map((type) => ({
          label: t(`type.${type}`),
          value: type,
          class: listingFacetOptionClass(
            !itemFacetsReady.value ||
              hasCatalogTypeFacetValue(getItemFacetEntries('type'), type)
          ),
        })),
      })
    }

    if (grouped.other && grouped.other.length > 0) {
      options.push({
        type: 'group',
        label: t('common.other'),
        key: 'other',
        children: grouped.other.map((type) => ({
          label: t(`type.${type}`),
          value: type,
          class: listingFacetOptionClass(
            !itemFacetsReady.value ||
              hasCatalogTypeFacetValue(getItemFacetEntries('type'), type)
          ),
        })),
      })
    }

    options.push(
      ...types
        .filter((type) => !isAvailable(type))
        .map((type) => ({
          label: t(`type.${type}`),
          value: type,
          class: listingFacetOptionClass(false),
        }))
    )

    if (SHOW_LISTING_MISSING_FILTER_OPTIONS) {
      options.push({
        label: t('compendium.missing_value'),
        value: LISTING_MISSING_FILTER_VALUE,
      })
    }

    return options
  })

  const isCurrentFacetDataReady = computed(
    () =>
      itemSearchFacets.value?.resolved === true &&
      itemSearchFacets.value.cacheKey === facetCacheKey.value
  )
  const isFacetOptionsRefreshing = computed(
    () => shouldFetchFacets.value && !isCurrentFacetDataReady.value
  )
  const lastReadyFacetData = shallowRef<ItemFacetData | null>(null)
  const lastReadyFacetType = ref<string | null>(null)

  watch(
    [itemSearchFacets, isCurrentFacetDataReady],
    ([nextFacets, isReady]) => {
      if (!isReady || !nextFacets || nextFacets.failed) return
      lastReadyFacetData.value = nextFacets
      lastReadyFacetType.value = typeFilter.value
    },
    { immediate: true }
  )

  // After a failed request nothing is known about availability, so options
  // must not be dimmed as if they had no matches.
  const isFacetAvailabilityKnown = computed(
    () => isCurrentFacetDataReady.value && !itemSearchFacets.value?.failed
  )
  const displayFacetData = computed(() =>
    isFacetAvailabilityKnown.value
      ? (itemSearchFacets.value ?? null)
      : !itemSearchFacets.value?.failed &&
          lastReadyFacetType.value === typeFilter.value
        ? lastReadyFacetData.value
        : null
  )
  const availableCategories = computed(
    () => displayFacetData.value?.categories ?? []
  )
  const availableSubcategories = computed(
    () => displayFacetData.value?.subcategories ?? []
  )
  const advancedFacetOptions = computed<ItemSearchAdvancedFacetMap>(() =>
    isAdvancedFiltersEnabled.value
      ? getItemSearchAttributeFacets(typeFilter.value).advanced
      : {}
  )
  const allCategories = computed(() =>
    typeFilter.value
      ? getItemSearchAttributeFacets(typeFilter.value).categories
      : []
  )
  const allSubcategories = computed(() =>
    typeFilter.value
      ? getItemSearchAttributeFacets(typeFilter.value, {
          category: categoryFilter.value,
        }).subcategories
      : []
  )

  watch(
    allCategories,
    (nextCategories) => {
      if (!categoryFilter.value) return

      const resolved = resolveItemSearchFacetValue(
        categoryFilter.value,
        nextCategories
      )
      if (!resolved) {
        categoryFilter.value = null
        subcategoryFilter.value = null
        return
      }

      if (resolved !== categoryFilter.value) {
        categoryFilter.value = resolved
      }
    },
    { immediate: true }
  )

  watch(
    allSubcategories,
    (nextSubcategories) => {
      if (!subcategoryFilter.value) return

      const resolved = resolveItemSearchFacetValue(
        subcategoryFilter.value,
        nextSubcategories
      )
      if (!resolved) {
        subcategoryFilter.value = null
        return
      }

      if (resolved !== subcategoryFilter.value) {
        subcategoryFilter.value = resolved
      }
    },
    { immediate: true }
  )

  const validateAdvancedFilters = () => {
    const allowedFields = new Set(advancedFilterFields.value)
    const nextFilters = {
      ...createEmptyItemSearchAdvancedFilters(),
      ...advancedFilters.value,
    }
    let hasChanges = false
    ;(Object.keys(nextFilters) as ItemSearchAdvancedField[]).forEach(
      (field) => {
        const value = nextFilters[field]
        if (!hasActiveItemSearchAdvancedFilterValue(value ?? null)) return

        if (!allowedFields.has(field)) {
          nextFilters[field] = isItemSearchArrayField(field) ? [] : null
          hasChanges = true
          return
        }

        const resolved = getItemSearchAdvancedFacetValue(
          field,
          value,
          advancedFacetOptions.value
        )
        if (!hasActiveItemSearchAdvancedFilterValue(resolved)) {
          nextFilters[field] = isItemSearchArrayField(field) ? [] : null
          hasChanges = true
          return
        }

        if (JSON.stringify(resolved) !== JSON.stringify(value)) {
          nextFilters[field] = resolved
          hasChanges = true
        }
      }
    )

    if (hasChanges) {
      advancedFilters.value = nextFilters
    }
  }

  watch(
    [advancedFilterFields, () => JSON.stringify(advancedFacetOptions.value)],
    validateAdvancedFilters,
    { immediate: true }
  )

  const updateAdvancedFilters = (nextFilters: ItemSearchAdvancedFilters) => {
    advancedFilters.value = normalizeItemSearchCompendiumAdvancedFilters(
      {
        ...createEmptyItemSearchAdvancedFilters(),
        ...advancedFilters.value,
        ...nextFilters,
      },
      typeFilter.value
    )
  }

  const removeAdvancedFilterValue = (
    field: ItemSearchAdvancedField,
    value: string
  ) => {
    const current = advancedFilters.value[field]
    updateAdvancedFilters({
      ...advancedFilters.value,
      [field]: Array.isArray(current)
        ? current.filter((entry) => entry !== value)
        : null,
    })
  }

  const categoryOptions = computed<SelectOption[]>(() =>
    decorateListingFacetOptions(
      sortItemSearchFacetValues(allCategories.value).map((value) => ({
        label:
          value === ITEM_SEARCH_UNCATEGORIZED_VALUE
            ? t('compendium.missing_value')
            : translateFilterToken('category', value, typeFilter.value),
        value,
      })),
      (value) =>
        !isFacetAvailabilityKnown.value ||
        availableCategories.value.includes(value)
    )
  )

  const subcategoryOptions = computed<SelectOption[]>(() =>
    decorateListingFacetOptions(
      sortItemSearchFacetValues(allSubcategories.value).map((value) => ({
        label:
          value === ITEM_SEARCH_UNCATEGORIZED_VALUE
            ? t('compendium.missing_value')
            : translateFilterToken('subcategory', value, typeFilter.value),
        value,
      })),
      (value) =>
        !isFacetAvailabilityKnown.value ||
        availableSubcategories.value.includes(value)
    )
  )
  const getCategoryFallbackOption = (value: string | number) => {
    const normalizedValue = normalizeItemSearchTokenKey(String(value))
    return {
      label:
        normalizedValue === ITEM_SEARCH_UNCATEGORIZED_VALUE
          ? t('compendium.missing_value')
          : translateFilterToken('category', normalizedValue, typeFilter.value),
      value,
    }
  }
  const getSubcategoryFallbackOption = (value: string | number) => {
    const normalizedValue = normalizeItemSearchTokenKey(String(value))
    return {
      label:
        normalizedValue === ITEM_SEARCH_UNCATEGORIZED_VALUE
          ? t('compendium.missing_value')
          : translateFilterToken(
              'subcategory',
              normalizedValue,
              typeFilter.value
            ),
      value,
    }
  }

  const styleOptions = computed(() => [
    ...STYLE_DEFINITIONS.map((style) => ({
      label: t(style.i18nKey),
      value: style.key,
      class: listingFacetOptionClass(
        !itemFacetsReady.value ||
          hasCatalogStyleFacetValue(getItemFacetEntries('style'), style.key)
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

  const pieceFilterOptions = computed<SelectOption[]>(() => [
    { label: t('compendium.set_filter_placeholder'), value: 'all' },
    {
      label: t('compendium.item_piece_filter.outfit'),
      value: 'outfit',
      class: listingFacetOptionClass(
        !itemFacetsReady.value ||
          getItemFacetEntries('piece').some((entry) =>
            catalogIndex.index.value?.outfitIdsByItemId.has(entry.id)
          )
      ),
    },
    {
      label: t('compendium.item_piece_filter.individual'),
      value: 'individual',
      class: listingFacetOptionClass(
        !itemFacetsReady.value ||
          getItemFacetEntries('piece').some(
            (entry) =>
              !catalogIndex.index.value?.outfitIdsByItemId.has(entry.id)
          )
      ),
    },
  ])

  const labelOptions = computed(() => [
    ...decorateListingFacetOptions(
      TAG_DEFINITIONS.map((tag) => ({
        label: t(tag.i18nKey),
        value: tag.key,
      })),
      (value) =>
        !itemFacetsReady.value ||
        hasCatalogLabelFacetValue(getItemFacetEntries('label'), value)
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

  const versionOptions = computed<SelectOption[]>(() => {
    return [
      ...createVersionFilterOptions(
        availableVersions.value,
        (version) => getVersionFilterLabel(version) ?? version
      ).map((option) => ({
        ...option,
        class: listingFacetOptionClass(
          !itemFacetsReady.value ||
            hasCatalogVersionFacetValue(
              getItemFacetEntries('version'),
              String(option.value),
              'item'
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
    ]
  })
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
    navigateTo(localePath(getItemEntityDetailPath(id)))
  }
</script>
