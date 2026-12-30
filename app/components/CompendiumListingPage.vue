<template>
  <div class="mx-auto max-w-7xl space-y-2 sm:space-y-4">
    <h1
      v-if="heading"
      class="sr-only"
    >
      {{ heading }}
    </h1>
    <div
      ref="listingExportRef"
      class="space-y-2 sm:space-y-4"
    >
      <n-card
        size="small"
        class="rounded-xl p-0 sm:p-2"
        content-class="p-2 sm:p-4"
      >
        <div class="flex flex-col gap-2">
          <div
            class="flex flex-wrap items-start gap-2"
            :class="
              narrowToolbar
                ? 'compendium-toolbar-narrow gap-y-1'
                : collapsibleFilterRow
                  ? 'compendium-toolbar-folded sm:max-lg:gap-y-1 lg:flex-nowrap'
                  : 'sm:flex-nowrap'
            "
          >
            <div
              v-if="$slots.section"
              class="compendium-section order-1 flex min-h-7 shrink-0 items-center"
            >
              <slot name="section" />
            </div>

            <div
              class="compendium-filter-controls order-3 grid w-full min-w-0 grid-cols-2 gap-2 sm:order-2 sm:w-auto sm:flex-1 sm:flex-wrap sm:items-center lg:flex-nowrap lg:*:min-w-0"
              :class="
                narrowToolbar
                  ? 'sm:contents'
                  : collapsibleFilterRow
                    ? 'sm:contents lg:flex'
                    : 'sm:flex'
              "
            >
              <slot name="filter-controls" />

              <n-button
                v-if="collapsibleFilterRow"
                size="small"
                secondary
                class="compendium-more-toggle w-full font-medium lg:hidden!"
                :aria-expanded="filterRowExpanded"
                :aria-controls="filterRowId"
                @click="filterRowExpanded = !filterRowExpanded"
              >
                {{ t('compendium.more_filters') }}
                <template v-if="secondaryFilterCount"
                  >&nbsp;({{ secondaryFilterCount }})</template
                >
                <template #icon>
                  <n-icon
                    class="transition-transform duration-200 motion-reduce:transition-none"
                    :class="{ 'rotate-180': filterRowExpanded }"
                  >
                    <ChevronDown />
                  </n-icon>
                </template>
              </n-button>
            </div>

            <div
              class="order-2 ml-auto flex min-h-7 max-w-full shrink-0 flex-wrap items-center justify-end gap-1"
              :class="
                narrowToolbar
                  ? ''
                  : collapsibleFilterRow
                    ? 'lg:order-3'
                    : 'sm:order-3'
              "
            >
              <div
                v-if="exporting"
                class="inline-flex h-7 items-center gap-2 rounded-lg px-2 text-sm leading-none font-medium text-slate-500 dark:text-slate-300"
              >
                <NuxtImg
                  src="images/logo.webp"
                  preset="iconSm"
                  sizes="30px"
                  fit="cover"
                  loading="lazy"
                  :alt="t('navigation.title')"
                  class="h-5 w-5 rounded"
                />
                <span>{{ t('navigation.title') }}</span>
              </div>

              <n-button
                v-if="showClearFilters && !exporting"
                size="small"
                tertiary
                type="primary"
                class="font-medium text-rose-600 dark:text-rose-400"
                @click="emit('clear-filters')"
              >
                {{ t('common.clear') }}
              </n-button>

              <slot
                v-if="!exporting"
                name="tool"
              />
              <n-button
                v-if="!exporting && hasCustomImageExport"
                size="small"
                type="primary"
                secondary
                round
                :disabled="editMode || loading || !!error"
                aria-haspopup="dialog"
                :aria-label="t('compendium.image.outfit_poster')"
                @click="emit('export-image')"
              >
                <template #icon>
                  <n-icon><ImagesRegular /></n-icon>
                </template>
                <span class="hidden xl:inline">{{
                  t('compendium.image.outfit_poster')
                }}</span>
              </n-button>

              <n-tooltip
                v-if="!exporting"
                :disabled="totalCount <= COMPENDIUM_TIER_ENTRY_LIMIT"
                trigger="hover"
              >
                <template #trigger>
                  <n-button
                    size="small"
                    type="primary"
                    :disabled="!preferencesReady || tierlistDisabled"
                    :aria-label="t('navigation.tierlist')"
                    @click="emit('open-tierlist')"
                  >
                    <template #icon>
                      <n-icon><SortAmountDown /></n-icon>
                    </template>
                    <span class="hidden xl:inline">{{
                      t('navigation.tierlist')
                    }}</span>
                  </n-button>
                </template>
                {{
                  t('tierlist.over_limit.description', {
                    max: COMPENDIUM_TIER_ENTRY_LIMIT,
                  })
                }}
              </n-tooltip>

              <n-tooltip
                v-if="!exporting"
                trigger="hover"
              >
                <template #trigger>
                  <n-button
                    quaternary
                    circle
                    size="small"
                    :disabled="editMode"
                    :aria-label="t('common.export_as_image')"
                    @click="handleImageExport"
                  >
                    <template #icon>
                      <n-icon :depth="3">
                        <FileImageRegular />
                      </n-icon>
                    </template>
                  </n-button>
                </template>
                {{ t('common.export_as_image') }}
              </n-tooltip>

              <n-popover
                v-if="!exporting"
                trigger="click"
                placement="bottom-end"
              >
                <template #trigger>
                  <n-button
                    quaternary
                    circle
                    size="small"
                    :aria-label="t('compendium.listing_settings')"
                  >
                    <template #icon>
                      <n-icon :depth="3">
                        <Cog />
                      </n-icon>
                    </template>
                  </n-button>
                </template>
                <div class="min-w-50">
                  <div class="space-y-4">
                    <div class="flex items-center justify-between">
                      <n-switch
                        :value="isThumbnailView"
                        @update:value="setThumbnailView"
                      />
                      <span
                        class="ml-3 text-sm text-gray-600 dark:text-gray-300"
                      >
                        {{ t('compendium.settings.thumbnail_view') }}
                      </span>
                    </div>
                    <div class="flex items-center justify-between">
                      <n-switch
                        :value="!compactPageSize"
                        @update:value="setExpandedPageSize"
                      />
                      <span
                        class="ml-3 text-sm text-gray-600 dark:text-gray-300"
                      >
                        {{ t('compendium.settings.compact_page_size') }}
                      </span>
                    </div>
                    <div class="flex items-center justify-between">
                      <n-switch
                        :value="hideOwnershipStatus"
                        @update:value="setHideOwnershipStatus"
                      />
                      <span
                        class="ml-3 text-sm text-gray-600 dark:text-gray-300"
                      >
                        {{ t('compendium.settings.hide_ownership_status') }}
                      </span>
                    </div>
                  </div>
                </div>
              </n-popover>

              <n-tooltip
                v-if="!exporting"
                trigger="hover"
              >
                <template #trigger>
                  <n-button
                    quaternary
                    circle
                    size="small"
                    :type="editMode ? 'primary' : 'default'"
                    :disabled="!wardrobeReady"
                    :aria-label="
                      editMode
                        ? t('wardrobe.actions.view_mode')
                        : t('wardrobe.actions.edit_mode')
                    "
                    @click="emit('toggle-edit-mode')"
                  >
                    <template #icon>
                      <n-icon :depth="3">
                        <BookOpen v-if="editMode" />
                        <UserEdit v-else />
                      </n-icon>
                    </template>
                  </n-button>
                </template>
                {{
                  editMode
                    ? t('wardrobe.actions.view_mode')
                    : t('wardrobe.actions.edit_mode')
                }}
              </n-tooltip>
            </div>
          </div>

          <div
            v-if="$slots['filter-row']"
            :id="filterRowId"
            class="compendium-filter-row flex-col gap-2 lg:flex"
            :class="
              collapsibleFilterRow && !filterRowExpanded ? 'hidden' : 'flex'
            "
          >
            <slot name="filter-row" />
          </div>

          <slot name="active-filters" />
        </div>
      </n-card>

      <WardrobeBatchToolbar
        v-if="editMode"
        v-model:scope="batchScope"
        :edit-mode="editMode"
        :selected-count="selectedCount"
        :page-count="entries.length"
        :all-matching-count="totalCount"
        :disabled="!wardrobeReady || loading"
        :mark-owned-menu-options="markOwnedMenuOptions"
        @mark-owned="emit('mark-owned')"
        @mark-unowned="emit('mark-unowned')"
        @mark-owned-menu-select="(key) => emit('mark-owned-menu-select', key)"
        @clear-selection="emit('clear-selection')"
      />

      <n-card
        size="small"
        class="overflow-hidden rounded-xl p-0 sm:flex sm:flex-1 sm:flex-col sm:p-2"
        content-class="p-2 sm:p-4 sm:flex-1 sm:flex sm:flex-col"
      >
        <div class="min-h-0 sm:flex sm:flex-1 sm:flex-col">
          <div class="space-y-3 sm:space-y-4">
            <div
              v-if="wardrobeError"
              class="py-12 text-center"
            >
              <n-result
                size="small"
                status="error"
                :title="t('wardrobe.error.mode_title')"
                :description="t('wardrobe.error.mode_description')"
              >
                <template #footer>
                  <n-button
                    type="primary"
                    @click="emit('retry-wardrobe-mode')"
                  >
                    {{ t('common.retry') }}
                  </n-button>
                </template>
              </n-result>
            </div>

            <div
              v-else-if="error"
              class="py-12 text-center"
            >
              <n-result
                size="small"
                status="error"
                :title="t('compendium.error_title')"
                :description="t('compendium.error_description')"
              >
                <template #footer>
                  <n-button
                    type="primary"
                    @click="emit('retry')"
                  >
                    {{ t('common.retry') }}
                  </n-button>
                </template>
              </n-result>
            </div>

            <div
              v-else-if="!preferencesReady"
              :class="gridClass"
            >
              <div
                v-for="index in pageSize"
                :key="`preferences-placeholder-${index}`"
                class="relative animate-pulse overflow-hidden rounded-lg bg-linear-to-b from-slate-100 to-slate-200 ring-1 ring-black/5 motion-reduce:animate-none dark:from-slate-700 dark:to-slate-800 dark:ring-white/8"
                :class="skeletonAspectClass"
                :style="getListingCardAnimationStyle(index - 1)"
              ></div>
            </div>

            <div
              v-else-if="!loading && entries.length === 0"
              class="py-12 text-center"
            >
              <n-result
                size="small"
                status="info"
                :title="t('common.no_results_found')"
                :description="t('compendium.no_results_description')"
              >
                <template #icon>
                  <NuxtImg
                    :src="getImageSrc('emote', 'think')"
                    class="mx-auto h-24 w-24 object-cover sm:h-32 sm:w-32"
                    preset="iconLg"
                    fit="cover"
                    sizes="120px"
                  />
                </template>
                <template
                  v-if="showClearFilters"
                  #footer
                >
                  <n-button
                    type="primary"
                    secondary
                    size="small"
                    @click="emit('clear-filters')"
                  >
                    {{ t('common.clear') }}
                  </n-button>
                </template>
              </n-result>
            </div>

            <template v-else>
              <div
                v-if="!error && entries.length > 0"
                class="transition-opacity duration-150 motion-reduce:transition-none"
                :class="{
                  'pointer-events-none opacity-60 delay-150': refreshing,
                }"
                :aria-busy="refreshing"
              >
                <div
                  :key="gridKey"
                  :class="gridClass"
                >
                  <template
                    v-for="(entry, index) in entries"
                    :key="entryKey(entry, index)"
                  >
                    <slot
                      name="entry"
                      :entry="entry"
                      :index="index"
                    />
                  </template>
                </div>
              </div>
              <div
                v-else-if="loading"
                key="loading"
                :class="gridClass"
              >
                <div
                  v-for="(i, index) in pageSize"
                  :key="`skeleton-${i}`"
                  class="relative animate-pulse overflow-hidden rounded-lg bg-linear-to-b from-slate-100 to-slate-200 ring-1 ring-black/5 motion-reduce:animate-none dark:from-slate-700 dark:to-slate-800 dark:ring-white/8"
                  :class="skeletonAspectClass"
                  :style="getListingCardAnimationStyle(index)"
                ></div>
              </div>
            </template>

            <AppPagination
              v-model:page="page"
              :page-count="Math.ceil(paginationTotal / pageSize)"
              :loading="!preferencesReady || loading"
              :disabled="!!error"
            >
              <template #count>
                <span class="font-semibold text-slate-900 dark:text-white">
                  {{ formatNumber(paginationTotal) }}
                </span>
                {{
                  paginationTotal === 1
                    ? entryCountLabels.singular
                    : entryCountLabels.plural
                }}
              </template>
            </AppPagination>
          </div>
        </div>
      </n-card>
    </div>

    <slot name="footer" />
  </div>
</template>

<script setup lang="ts">
  import {
    BookOpen,
    ChevronDown,
    Cog,
    FileImageRegular,
    ImagesRegular,
    SortAmountDown,
    UserEdit,
  } from '@vicons/fa'
  import type { DropdownOption } from 'naive-ui'

  type WardrobeBatchMenuOption = DropdownOption & { key: string }

  type EntryCountLabels = {
    singular: string
    plural: string
  }

  const props = withDefaults(
    defineProps<{
      /** Page title, rendered visually hidden so the grid keeps its space. */
      heading?: string
      entries: readonly unknown[]
      totalCount: number
      loading: boolean
      /** New results are on the way while the current entries stay visible. */
      refreshing?: boolean
      error: unknown
      wardrobeError: unknown
      gridKey: string | number
      entryCountLabels: EntryCountLabels
      editMode: boolean
      wardrobeReady: boolean
      tierlistDisabled: boolean
      hasCustomImageExport?: boolean
      selectedCount: number
      showClearFilters?: boolean
      skeletonAspectClass?: string
      entryKey?: (entry: unknown, index: number) => string | number
      markOwnedMenuOptions?: WardrobeBatchMenuOption[]
      /**
       * Active filters inside the filter row. Passing it lets small screens fold the
       * row behind a "More filters (n)" button; leave it out to keep the row
       * open (e.g. when it holds the search box).
       */
      secondaryFilterCount?: number
      /** Use the two-row tablet toolbar while a docked drawer narrows the page. */
      narrowToolbar?: boolean
    }>(),
    {
      heading: undefined,
      refreshing: false,
      secondaryFilterCount: undefined,
      showClearFilters: false,
      skeletonAspectClass: 'aspect-2/3',
      entryKey: undefined,
      markOwnedMenuOptions: () => [],
    }
  )

  const emit = defineEmits<{
    retry: []
    'retry-wardrobe-mode': []
    'toggle-edit-mode': []
    'open-tierlist': []
    'export-image': []
    'clear-filters': []
    'mark-owned': []
    'mark-owned-menu-select': [key: string]
    'mark-unowned': []
    'clear-selection': []
  }>()

  const page = defineModel<number>('page', { required: true })
  const batchScope = defineModel<'selected' | 'page' | 'all'>('batchScope', {
    required: true,
  })
  const message = useMessage()
  const { t } = useI18n()
  const { formatNumber } = useNumberFormat()
  const { getImageSrc } = imageProvider()
  const {
    isThumbnailView,
    compactPageSize,
    hideOwnershipStatus,
    preferencesReady,
    setViewMode,
    setCompactPageSize,
    setHideOwnershipStatus,
    gridClass,
    pageSize,
  } = useCompendiumListingViewContext()
  // A pending catalog query can temporarily return an empty result.
  const paginationTotal = computed<number>((previous) =>
    !preferencesReady.value || props.loading
      ? (previous ?? props.totalCount)
      : props.totalCount
  )
  const listingExportRef = ref<HTMLElement | null>(null)
  const exporting = ref(false)
  const filterRowId = useId()
  // Shared across sections, so switching section keeps the row as it was.
  const filterRowExpanded = useState(
    'compendium-filter-row-expanded',
    () => false
  )
  const slots = useSlots()
  const collapsibleFilterRow = computed(
    () => props.secondaryFilterCount !== undefined && !!slots['filter-row']
  )

  const setThumbnailView = (enabled: boolean) => {
    setViewMode(enabled ? 'thumbnail' : 'standard')
  }

  const setExpandedPageSize = (enabled: boolean) => {
    setCompactPageSize(!enabled)
  }

  const entryKey = (entry: unknown, index: number) => {
    if (props.entryKey) {
      return props.entryKey(entry, index)
    }

    if (entry && typeof entry === 'object' && 'id' in entry) {
      return (entry as { id: string | number }).id
    }

    return index
  }

  const handleImageExport = async () => {
    if (exporting.value || props.editMode) return

    message.info(t('tracker.export.in_progress'))
    exporting.value = true

    try {
      await nextTick()

      const exportElement = listingExportRef.value
      if (!exportElement) {
        throw new Error('Compendium listing export element not found')
      }

      const fileName = `gongeous-compendium-${
        new Date().toISOString().split('T')[0]
      }.png`
      await exportToPng(exportElement, fileName)

      message.success(t('tracker.export.success'))
    } catch (error) {
      console.error('Compendium listing export failed:', error)
      message.error(t('tracker.export.error'))
    } finally {
      exporting.value = false
    }
  }
</script>

<style scoped>
  /* Filter selects with a value get a rose border, so active filters can be
     spotted at a glance. Empty ones show a placeholder; selects that show
     their default value are marked compendium-filter-default. */
  .compendium-filter-controls
    :deep(
      .n-select:not(.compendium-filter-default)
        .n-base-selection:not(:has(.n-base-selection-placeholder))
    )
    .n-base-selection__border,
  .compendium-filter-row
    :deep(
      .n-select:not(.compendium-filter-default)
        .n-base-selection:not(:has(.n-base-selection-placeholder))
    )
    .n-base-selection__border {
    border-color: rgb(244 63 94 / 0.55);
  }

  .compendium-filter-row :deep(.compendium-advanced-active .n-button__border) {
    border-color: rgb(244 63 94 / 0.55);
  }

  /* On phones the controls sit in a two-column grid. If More filters would
     end up alone in the last row, let it fill that row. A control with
     col-span-2 (the six-button rarity group) takes a whole row itself. */
  @media (width < 40rem) {
    .compendium-filter-controls:not(:has(> .col-span-2))
      > .compendium-more-toggle:nth-child(odd),
    .compendium-filter-controls:has(> .col-span-2)
      > .compendium-more-toggle:nth-child(even) {
      grid-column: span 2;
    }
  }

  /* On tablets the section switch, rarity and tools share the first row, and
     the selects with More filters split the second one evenly. The line break
     adds a second row gap, so gap-y is halved here. */
  @media (40rem <= width < 64rem) {
    .compendium-toolbar-folded::after {
      content: '';
      order: 2;
      flex-basis: 100%;
    }

    .compendium-toolbar-folded > .compendium-filter-controls > :deep(*) {
      order: 3;
      flex: 1 1 0;
      min-width: 0;
    }

    .compendium-toolbar-folded
      > .compendium-filter-controls
      > :deep(:first-child) {
      order: 1;
      flex: none;
    }
  }

  /* The same two rows on desktop, while a docked drawer narrows the page. */
  .compendium-toolbar-narrow::after {
    content: '';
    order: 2;
    flex-basis: 100%;
  }

  .compendium-toolbar-narrow > .compendium-filter-controls > :deep(*) {
    order: 3;
    flex: 1 1 0;
    min-width: 0;
  }

  .compendium-toolbar-narrow
    > .compendium-filter-controls
    > :deep(:first-child) {
    order: 1;
    flex: none;
  }

  /* The section switch shows only its icon; the menu keeps the full names. */
  .compendium-section :deep(.n-base-selection-input__content span) {
    display: none;
  }
</style>
