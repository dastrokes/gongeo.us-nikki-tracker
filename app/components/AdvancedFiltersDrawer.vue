<template>
  <n-drawer
    :show="show"
    placement="right"
    :width="drawerWidth"
    class="top-14 h-[calc(100dvh-3.5rem)]"
    :show-mask="false"
    :mask-closable="false"
    :on-mask-click="handleMaskClick"
    @update:show="emit('update:show', $event)"
  >
    <n-drawer-content
      closable
      body-content-class="overscroll-y-contain"
      body-content-style="-webkit-overflow-scrolling: touch"
    >
      <template #header>
        <div class="flex items-center justify-between gap-3">
          <div class="flex min-w-0 items-center gap-2">
            <span
              class="truncate text-sm font-medium text-slate-900 dark:text-slate-100"
            >
              {{ t('compendium.advanced_filters') }}
            </span>
            <span
              v-if="activeCount > 0"
              class="inline-flex min-w-5 items-center justify-center rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-300"
            >
              {{ activeCount }}
            </span>
            <n-spin
              v-if="loading"
              :size="14"
              :aria-label="t('common.loading')"
            />
          </div>

          <n-button
            v-if="activeCount > 0"
            text
            size="small"
            class="px-1 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
            @click="clearFilters"
          >
            {{ t('common.clear') }}
          </n-button>
        </div>
      </template>

      <div
        class="space-y-4"
        :style="
          resultCount === undefined
            ? 'padding-bottom: env(safe-area-inset-bottom)'
            : undefined
        "
      >
        <AdvancedFilterFields
          v-if="visibleFields.length > 0"
          :fields="visibleFields"
          :filters="filters"
          :options="options"
          :available-options="availableOptions"
          @update:filters="emit('update:filters', $event)"
        />

        <n-empty
          v-else
          size="small"
          class="py-6"
          :description="t('compendium.advanced_filters_empty')"
        />
      </div>

      <template
        v-if="resultCount !== undefined"
        #footer
      >
        <div
          class="w-full"
          style="padding-bottom: env(safe-area-inset-bottom)"
        >
          <n-button
            type="primary"
            block
            :aria-busy="resultsLoading"
            @click="emit('update:show', false)"
          >
            <span
              aria-live="polite"
              class="transition-opacity motion-reduce:transition-none"
              :class="{ 'opacity-60': resultsLoading }"
            >
              {{
                t('compendium.show_results', {
                  count: formatNumber(shownResultCount),
                })
              }}
            </span>
          </n-button>
        </div>
      </template>
    </n-drawer-content>
  </n-drawer>
</template>

<script setup lang="ts">
  const props = defineProps<{
    show: boolean
    fields: ItemSearchAdvancedField[]
    filters: ItemSearchAdvancedFilters
    loading?: boolean
    options: ItemSearchAdvancedFacetMap
    availableOptions?: ItemSearchAdvancedFacetMap
    ignoreCloseSelector?: string
    /** The page makes room for the drawer, so outside clicks keep it open. */
    docked?: boolean
    /** Current number of matches. Leave out to hide the results button. */
    resultCount?: number
    resultsLoading?: boolean
  }>()

  const emit = defineEmits<{
    'update:show': [value: boolean]
    'update:filters': [value: ItemSearchAdvancedFilters]
  }>()

  const { t } = useI18n()
  const { formatNumber } = useNumberFormat()
  const { width } = useWindowSize()
  const drawerWidth = computed(() => (width.value < 640 ? '100%' : 360))
  const visibleFields = computed(() =>
    props.fields.filter((field) => {
      const values = props.options[field] ?? []
      return (
        values.length > 0 ||
        hasActiveItemSearchAdvancedFilterValue(props.filters[field] ?? null)
      )
    })
  )
  const activeCount = computed(
    () =>
      visibleFields.value.filter((field) =>
        hasActiveItemSearchAdvancedFilterValue(props.filters[field] ?? null)
      ).length
  )

  // A pending query can briefly report zero, so keep the last settled count.
  const shownResultCount = computed<number>((previous) =>
    props.resultsLoading
      ? (previous ?? props.resultCount ?? 0)
      : (props.resultCount ?? 0)
  )

  const clearFilters = () => {
    emit(
      'update:filters',
      Object.fromEntries(
        visibleFields.value.map((field) => [
          field,
          isItemSearchArrayField(field) ? [] : null,
        ])
      )
    )
  }

  const handleMaskClick = (event: MouseEvent) => {
    if (props.docked) return

    const target = event.target

    if (
      props.ignoreCloseSelector &&
      target instanceof Element &&
      target.closest(props.ignoreCloseSelector)
    ) {
      return
    }

    emit('update:show', false)
  }
</script>
