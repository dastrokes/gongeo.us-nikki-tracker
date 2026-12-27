<template>
  <section
    :aria-label="t('navigation.compendium')"
    class="flex min-h-0 flex-1 flex-col px-2 pb-1 lg:p-3"
  >
    <div
      class="grid gap-1 py-1 lg:gap-2"
      :class="
        wideLabels ? 'grid-cols-3 min-[760px]:grid-cols-6' : 'grid-cols-6'
      "
      role="group"
      :aria-label="t('common.slot')"
    >
      <button
        v-for="slot in makeupItemTypes"
        :key="slot"
        type="button"
        :aria-pressed="active === slot"
        :class="wideLabels ? 'wide-label min-[760px]:flex-col' : 'flex-col'"
        :title="selected[slot] ? name(selected[slot]) : t('type.' + slot)"
        class="category flex min-w-0 items-center justify-center rounded-xl bg-slate-50 py-1 text-xs font-medium text-slate-700 hover:bg-rose-50 aria-pressed:bg-rose-50 aria-pressed:text-rose-700 aria-pressed:ring-2 aria-pressed:ring-rose-500 aria-pressed:ring-inset sm:text-sm dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-rose-400/10 dark:aria-pressed:bg-rose-400/15 dark:aria-pressed:text-rose-200"
        @click="active = slot"
      >
        <NuxtImg
          v-if="selected[slot]"
          :src="
            getImageSrc(
              slot === 'fullMakeup' ? 'fullMakeup' : 'itemIcon',
              selected[slot]
            )
          "
          alt=""
          sizes="64px"
          preset="iconSm"
          class="size-7 rounded-lg object-cover lg:size-10"
        />
        <span
          v-else
          class="grid size-7 place-items-center text-base lg:size-10 lg:text-xl"
          ><svg
            v-if="slot === 'lips'"
            class="size-5 lg:size-6"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fill-rule="evenodd"
              d="M1 11.5C5 10 7 5 10 6.5L12 7.6L14 6.5C17 5 19 10 23 11.5C20 16 17 19 12 19S4 16 1 11.5ZM4 11.8Q12 15.8 20 11.8Q16 11.9 14 11.2L12 11.6L10 11.2Q8 11.9 4 11.8Z"
            /></svg
          ><n-icon v-else><component :is="icons[slot]" /></n-icon
        ></span>
        <span class="max-w-full text-center leading-tight">{{
          t('type.' + slot)
        }}</span>
      </button>
    </div>
    <div class="tools flex items-center gap-1 lg:gap-2 lg:py-1">
      <n-input
        v-if="desktop || searchOpen"
        ref="searchField"
        v-model:value="search"
        clearable
        :aria-label="t('common.search')"
        :placeholder="t('common.search')"
        class="min-w-0 flex-1 lg:max-w-56 xl:max-w-64"
        @keydown.esc="searchOpen = false"
      >
        <template #prefix
          ><n-icon><Search /></n-icon></template
      ></n-input>
      <span
        v-if="desktop"
        role="status"
        class="shrink-0 text-xs text-slate-600 tabular-nums dark:text-slate-300"
        >{{ t('wardrobe.count.all', { count: filtered.length }) }}</span
      >
      <button
        v-if="!desktop"
        type="button"
        class="action"
        :aria-label="searchOpen ? t('common.close') : t('common.search')"
        @click="toggleSearch"
      >
        <n-icon><Times v-if="searchOpen" /><Search v-else /></n-icon>
      </button>
      <template v-if="desktop || !searchOpen">
        <n-button
          v-if="!desktop"
          size="small"
          secondary
          class="filter-toggle"
          :type="expanded ? 'primary' : 'default'"
          :aria-expanded="expanded"
          :aria-controls="filterId"
          :aria-label="t('compendium.more_filters')"
          @click="toggleFilters"
        >
          <template #icon
            ><n-icon v-if="compactToggle"><SlidersH /></n-icon
            ><n-icon
              v-else
              class="transition-transform duration-200 motion-reduce:transition-none"
              :class="{ 'rotate-180': expanded }"
              ><ChevronDown /></n-icon
          ></template>
          <span class="hidden min-[540px]:inline">{{
            t('compendium.more_filters')
          }}</span>
          <template v-if="filterCount">&nbsp;({{ filterCount }})</template>
        </n-button>
        <div class="ml-auto flex items-center">
          <button
            type="button"
            class="action"
            :disabled="!canUndo"
            :aria-label="t('studio.undo')"
            :title="t('studio.undo')"
            @click="emit('undo')"
          >
            <n-icon><Undo /></n-icon>
          </button>
          <button
            type="button"
            class="action"
            :disabled="!canRedo"
            :aria-label="t('studio.redo')"
            :title="t('studio.redo')"
            @click="emit('redo')"
          >
            <n-icon><Redo /></n-icon>
          </button>
          <button
            v-if="showReset"
            type="button"
            class="action"
            :disabled="!canReset"
            :aria-label="t('profile.restore.confirm')"
            :title="t('profile.restore.confirm')"
            @click="emit('reset')"
          >
            <n-icon><History /></n-icon
            ><span class="hidden xl:inline">{{
              t('profile.restore.confirm')
            }}</span>
          </button>
          <button
            type="button"
            class="action"
            :disabled="empty"
            :aria-label="t('studio.clear_all')"
            :title="t('studio.clear_all')"
            @click="emit('clearAll')"
          >
            <n-icon><Eraser /></n-icon
            ><span class="hidden lg:inline">{{ t('studio.clear_all') }}</span>
          </button>
        </div>
        <button
          v-if="active !== 'fullMakeup'"
          type="button"
          class="action bg-rose-50 text-rose-700 dark:bg-rose-400/15 dark:text-rose-200"
          :aria-label="t('common.clear') + ' · ' + t('type.' + active)"
          :title="t('common.clear') + ' · ' + t('type.' + active)"
          :disabled="!current"
          @click="emit('equip', 0)"
        >
          <n-icon><Times /></n-icon
          ><span class="hidden min-[480px]:inline">{{
            t('common.clear')
          }}</span>
        </button>
      </template>
    </div>

    <DefineFilters>
      <div
        :id="filterId"
        class="studio-filters grid shrink-0 gap-2 pb-2"
        :class="{ pieces: active !== 'fullMakeup' }"
      >
        <CompendiumQualityFilter
          v-model:value="quality"
          class="rarity"
          fluid
          :quality-options="[8, 5, 4, 3]"
        />
        <n-select
          :value="ownership === 'all' ? null : ownership"
          size="small"
          class="min-w-0"
          :disabled="!initialized || !!error"
          :options="ownershipOptions"
          :placeholder="t('compendium.ownership_placeholder')"
          :aria-label="t('compendium.ownership_placeholder')"
          :consistent-menu-width="false"
          clearable
          :show-checkmark="false"
          @update:value="ownership = $event ?? 'all'"
        />
        <CatalogVariationToggle
          v-model:value="variation"
          :options="['base', 'all', 'evo3']"
          class="min-w-0 sm:w-full!"
        />
        <n-select
          v-if="active !== 'fullMakeup'"
          :value="kind"
          :clearable="kind !== 'all'"
          size="small"
          class="kind min-w-0"
          :options="kinds"
          :aria-label="t('compendium.set_filter_placeholder')"
          :show-checkmark="false"
          :consistent-menu-width="false"
          @update:value="kind = $event ?? 'all'"
        />

        <n-select
          v-model:value="version"
          clearable
          filterable
          size="small"
          class="min-w-0"
          :consistent-menu-width="false"
          :options="versions"
          :render-label="versionLabel"
          :show-checkmark="false"
          :placeholder="t('compendium.filter_version')"
        />
        <n-select
          v-model:value="style"
          clearable
          size="small"
          class="min-w-0"
          :options="styles"
          :show-checkmark="false"
          :placeholder="t('compendium.filter_style')"
        />
        <n-tree-select
          v-model:value="sourceTree"
          clearable
          filterable
          size="small"
          class="min-w-0"
          :class="{ 'source-only': active === 'fullMakeup' }"
          :options="sources"
          :render-label="renderListingSourceTreeLabel"
          :show-checkmark="false"
          :placeholder="t('compendium.filter_obtain')"
        />
      </div>
    </DefineFilters>
    <StudioFilters v-if="desktop" />
    <div
      v-if="chips.length"
      class="flex shrink-0 items-center gap-1 overflow-x-auto pb-1"
    >
      <button
        v-for="chip in chips"
        :key="chip.key"
        type="button"
        class="inline-flex min-h-8 shrink-0 items-center gap-2 rounded-full bg-rose-50 px-3 text-xs text-rose-800 dark:bg-rose-400/10 dark:text-rose-200"
        :aria-label="t('creation_hub.remove', { name: chip.label })"
        @click="chip.remove"
      >
        <span class="max-w-44 truncate">{{ chip.label }}</span><n-icon
          ><Times
        /></n-icon>
      </button>
      <button
        type="button"
        class="min-h-8 shrink-0 px-2 text-xs underline"
        @click="clear"
      >
        {{ t('common.clear') }}
      </button>
    </div>
    <div
      ref="results"
      class="results min-h-0 flex-1 overflow-y-auto pt-1"
      @scroll.passive="onScroll"
    >
      <div
        v-if="!desktop"
        v-show="expanded"
        class="shrink-0"
      >
        <StudioFilters />
      </div>
      <div class="shrink-0">
        <div
          v-if="filtered.length"
          class="grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:gap-2 xl:grid-cols-5"
          role="group"
          :aria-label="t('type.' + active)"
        >
          <button
            v-for="{ id, scene } in cards"
            :key="id"
            type="button"
            :data-choice="id"
            :title="name(id)"
            :aria-pressed="id === current"
            class="choice relative flex min-w-0 flex-col overflow-hidden rounded-xl bg-slate-50 text-left ring-1 ring-slate-200 ring-inset hover:ring-rose-300 aria-pressed:bg-rose-50 dark:bg-slate-800 dark:ring-slate-700 dark:aria-pressed:bg-rose-400/10"
            @click="emit('equip', id)"
          >
            <span
              class="relative block w-full overflow-hidden bg-slate-200 dark:bg-slate-800"
              :class="
                active === 'fullMakeup' || active === 'baseMakeup'
                  ? 'portrait-tile'
                  : 'aspect-[3/2]'
              "
            >
              <MakeupStudioImage
                :scene="scene"
                :crop="active"
              />
              <span
                v-if="id === current"
                class="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-rose-600 text-xs text-white ring-1 ring-white"
                ><n-icon><Check /></n-icon
              ></span>
              <span
                v-if="id && initialized && !error && owned(id)"
                class="absolute right-1 bottom-1 z-30 flex"
              >
                <WardrobeStatusBadge
                  status="item-owned"
                  :quality="index?.makeupById.get(id)?.quality"
                />
              </span>
            </span>
            <span
              class="my-1 line-clamp-2 w-full px-1 text-center text-xs leading-[1.2] font-medium"
              >{{ name(id) }}</span
            >
          </button>
        </div>
        <p
          v-else
          class="py-3 text-center"
        >
          {{ t('common.no_results_found') }}
          <n-button
            secondary
            @click="clear"
            >{{ t('common.clear') }}</n-button
          >
        </p>
      </div>
      <div
        v-if="choices.length > pageSize"
        class="pager bottom-0 mt-auto flex shrink-0 justify-center bg-white pt-1 lg:mt-0 lg:pt-3 dark:bg-[#1e2035]"
      >
        <n-pagination
          :page="page"
          :item-count="choices.length"
          :page-size="pageSize"
          :page-slot="5"
          @update:page="goToPage"
        />
      </div>
    </div>
  </section>
</template>
<script setup lang="ts">
  import {
    Check,
    History,
    Palette,
    PaintBrush,
    PencilAlt,
    Eye,
    DotCircle,
    ChevronDown,
    SlidersH,
    Undo,
    Redo,
    Eraser,
    Times,
    Search,
  } from '@vicons/fa'
  import type { StudioSlot } from '~~/shared/utils/makeupStudioAssets'
  const props = defineProps<{
    studio: ReturnType<typeof studioCatalog>
    look: StudioLook
    set?: number
    url: StudioLayerUrl
    showReset: boolean
    canReset: boolean
    canUndo: boolean
    canRedo: boolean
  }>()
  const active = defineModel<StudioSlot | 'fullMakeup'>('active', {
    required: true,
  })
  const emit = defineEmits<{
    equip: [id: number]
    undo: []
    redo: []
    browse: [compact: boolean]
    reset: []
    clearAll: []
  }>()
  const { t, locale, getLocaleMessage } = useI18n()
  const { getImageSrc } = imageProvider()

  const compactToggle = useMediaQuery('(max-width:399px)')
  const desktop = useMediaQuery('(min-width:1024px)')
  const wideLabels = computed(() =>
    makeupItemTypes.some((slot) => t('type.' + slot).length > 10)
  )
  const icons = {
    fullMakeup: Palette,
    baseMakeup: PaintBrush,
    eyebrows: PencilAlt,
    eyelashes: Eye,
    contactLenses: DotCircle,
  }
  const searchField = useTemplateRef('searchField')
  const searchOpen = ref(false)
  async function toggleSearch() {
    searchOpen.value = !searchOpen.value
    await nextTick()
    searchField.value?.focus()
  }
  const [DefineFilters, StudioFilters] = createReusableTemplate()
  const filterId = useId()
  const expanded = ref(false)
  function toggleFilters() {
    expanded.value = !expanded.value
    if (viewport.value) viewport.value.scrollTop = 0
  }
  watch(desktop, () => {
    expanded.value = false
    searchOpen.value = false
  })
  const empty = computed(() => !Object.values(props.look.pieces).some(Boolean))
  const { index } = useCatalogIndex()
  const {
    initialized,
    init,
    isMakeupOwned,
    error,
    ownedMakeupIds,
    getFullMakeupProgress,
  } = useWardrobe()
  onMounted(() => {
    void init()
  })
  type Category = typeof active.value
  const searches = reactive<Partial<Record<Category, string>>>({})
  const search = computed({
    get: () => searches[active.value] ?? '',
    set: (value: string) => {
      searches[active.value] = value
    },
  })

  const quality = ref<number | null>(null)
  const version = ref<string | null>(null)

  const { activeRegionScope } = useWardrobeSettings()
  const { ready: sourceGroupsReady } = useSourceGroupCatalog()
  const ownership = ref<MakeupOwnershipMode>('all')
  const style = ref<string | null>(null)
  const sourceTree = ref<string | null>(null)
  const variation = ref('base')
  const kind = ref('all')
  const filterCount = computed(
    () =>
      [
        quality.value,
        version.value,
        style.value,
        sourceTree.value,
        variation.value !== 'base',
        kind.value !== 'all',
        ownership.value !== 'all',
      ].filter(Boolean).length
  )
  const kinds = computed(() =>
    ['all', 'full', 'individual'].map((value) => ({
      value,
      label: t(
        value === 'all'
          ? 'compendium.set_filter_placeholder'
          : 'compendium.makeup_kind_filter.' + value
      ),
    }))
  )
  const ownershipOptions = computed(() => [
    { value: 'all', label: t('common.all') },
    { value: 'owned', label: t('wardrobe.status.owned') },
    ...(active.value === 'fullMakeup'
      ? [{ value: 'partial', label: t('wardrobe.filters.partial') }]
      : []),
    { value: 'missing', label: t('wardrobe.status.missing') },
  ])
  const messages = computed(
    () => getLocaleMessage(locale.value) as Record<string, string>
  )
  const styles = computed(() =>
    STYLE_DEFINITIONS.map(({ key, i18nKey }) => ({
      value: key,
      label: t(i18nKey),
    }))
  )
  const sources = computed(() =>
    sourceGroupsReady.value
      ? createSourceTreeFilterOptions(
          createObtainFilterOptions(
            getLocaleMessageNumericIds(messages.value, 'obtain'),
            t,
            { includeGroup: isObtainGroupVisibleInMakeups }
          ),
          t,
          'makeup'
        )
      : []
  )
  const versions = computed(() =>
    createVersionFilterOptions(
      getExactVersionsFromLocaleMessages(messages.value),
      (v) => {
        const key = 'version.' + v
        return t(key) === key ? v : v + ' - ' + t(key)
      }
    )
  )
  const versionLabel = (option: import('naive-ui').SelectOption) =>
    option.isMajor ? h('strong', String(option.label)) : String(option.label)

  function clear() {
    search.value = ''
    quality.value = null
    version.value = null
    ownership.value = 'all'
    variation.value = 'base'
    style.value = null
    sourceTree.value = null
    kind.value = 'all'
  }
  watch(active, () => {
    if (ownership.value === 'partial') ownership.value = 'all'
    if (active.value === 'fullMakeup') kind.value = 'all'
    searchOpen.value = false
  })
  const selected = computed(() => ({
    ...props.look.pieces,
    fullMakeup: props.set ?? 0,
  }))
  const current = computed(() => selected.value[active.value])
  function name(id: number) {
    if (!id) return t('studio.natural')
    const set = props.studio.sets.has(id)
    const label = t((set ? 'makeup.' : 'item.') + id + '.name')
    return set ? studioSetLabel(label, locale.value) : label
  }
  const owned = (id: number) => {
    const set = props.studio.sets.get(id)
    return set
      ? Object.values(set).every((piece) => isMakeupOwned(piece))
      : isMakeupOwned(id)
  }

  const chips = computed(() => {
    const items: { key: string; label: string; remove: () => void }[] = []
    function add(key: string, label: string, remove: () => void) {
      items.push({ key, label, remove })
    }
    if (search.value && !desktop.value && !searchOpen.value)
      add('search', search.value, () => {
        search.value = ''
      })
    if (quality.value)
      add(
        'quality',
        quality.value === 8 ? t('quality.8') : quality.value + ' ★',
        () => {
          quality.value = null
        }
      )
    if (version.value)
      add(
        'version',
        String(
          versions.value.find((v) => v.value === version.value)?.label ??
            version.value
        ),
        () => {
          version.value = null
        }
      )
    if (variation.value !== 'base')
      add(
        'variation',
        t(
          variation.value === 'all'
            ? 'wardrobe.stats_scope.all'
            : 'banner.outfit.level.4'
        ),
        () => {
          variation.value = 'base'
        }
      )
    if (style.value)
      add(
        'style',
        styles.value.find((v) => v.value === style.value)?.label ?? style.value,
        () => {
          style.value = null
        }
      )
    if (sourceTree.value)
      add(
        'source',
        sources.value
          .flatMap((v) => [v, ...(v.children ?? [])])
          .find((v) => v.value === sourceTree.value)?.label ?? sourceTree.value,
        () => {
          sourceTree.value = null
        }
      )
    if (kind.value !== 'all')
      add('kind', t('compendium.makeup_kind_filter.' + kind.value), () => {
        kind.value = 'all'
      })
    if (ownership.value !== 'all')
      add(
        'ownership',
        ownershipOptions.value.find((v) => v.value === ownership.value)!.label,
        () => {
          ownership.value = 'all'
        }
      )
    return items
  })
  // Two rows per page at each of the grid breakpoints.
  const wide = useMediaQuery('(min-width:1280px)')
  const tablet = useMediaQuery('(min-width:640px)')
  const pageSize = computed(() => (wide.value ? 10 : tablet.value ? 8 : 6))
  const filtered = computed(() => {
    const available = new Set(props.studio.idsFor(active.value))
    const term = search.value.trim().toLocaleLowerCase(locale.value)
    const { ids } = getLocalStaticCatalogListingMatchingIds({
      index: index.value!,
      query: {
        entity: 'makeup',
        page: 1,
        pageSize: pageSize.value,
        regionScope: activeRegionScope.value,
        ownershipMode: ownership.value,
        wardrobe: {
          ownedMakeupIds: ownedMakeupIds.value,
          getFullMakeupProgress,
        },
        filters: {
          type: active.value,
          quality: quality.value,
          version: version.value,
          style: style.value,
          variations: variation.value,
          kind: kind.value,
          ...parseSourceTreeFilterValue(sourceTree.value, 'makeup'),
        },
      },
    })
    return ids.filter(
      (id) =>
        available.has(id) &&
        (!term || name(id).toLocaleLowerCase(locale.value).includes(term))
    )
  })
  const choices = computed(() =>
    active.value === 'fullMakeup' ||
    search.value.trim() ||
    !filtered.value.length
      ? filtered.value
      : [0, ...filtered.value]
  )
  const viewport = useTemplateRef('results')
  if (current.value && !filtered.value.includes(current.value))
    variation.value = 'all'
  const pageFor = (index: number) =>
    1 + Math.floor(Math.max(0, index) / pageSize.value)
  const page = ref(pageFor(choices.value.indexOf(current.value)))
  const offset = computed(() => (page.value - 1) * pageSize.value)
  const positions = new Map<
    Category,
    { top: number; offset: number; ids: readonly number[] }
  >()
  const scrolled = ref(false)
  watch(
    () =>
      expanded.value ||
      scrolled.value ||
      !!chips.value.length ||
      searchOpen.value,
    (compact) => emit('browse', compact)
  )
  function onScroll() {
    const top = viewport.value?.scrollTop ?? 0
    if (top > 60 || top < 6) scrolled.value = top > 60
  }
  function goToPage(next: number) {
    page.value = next
    if (viewport.value) viewport.value.scrollTop = 0
    onScroll()
  }
  // Restore only when the category still has the same matching items.
  watch(
    [active, choices, pageSize],
    async ([category, ids, size], [previous, oldIds, oldSize], onCleanup) => {
      let stale = false
      onCleanup(() => {
        stale = true
      })
      if (previous !== category)
        positions.set(previous, {
          top: viewport.value?.scrollTop ?? 0,
          offset: (page.value - 1) * oldSize,
          ids: oldIds,
        })
      const saved = category !== previous ? positions.get(category) : undefined
      const restore =
        saved &&
        saved.ids.length === ids.length &&
        saved.ids.every((id, i) => id === ids[i])
      const target =
        previous !== category
          ? ids.indexOf(current.value)
          : size !== oldSize
            ? (page.value - 1) * oldSize
            : 0
      page.value = pageFor(restore ? saved.offset : target)
      await nextTick()
      if (stale || !viewport.value) return
      viewport.value.scrollTop = restore ? saved.top : 0
      if (!restore && previous !== category) reveal()
      onScroll()
    }
  )
  function reveal() {
    const grid = viewport.value
    const card = grid?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!card || !grid) return
    const offset =
      card.getBoundingClientRect().top - grid.getBoundingClientRect().top
    if (
      offset > 8 &&
      offset + card.offsetHeight >
        grid.clientHeight -
          (grid.querySelector<HTMLElement>('.pager')?.offsetHeight ?? 0)
    )
      grid.scrollTop += offset
  }
  onMounted(reveal)

  // Preview the result of choosing this item, including the other equipped pieces.
  const cards = computed(() =>
    choices.value
      .slice(offset.value, offset.value + pageSize.value)
      .map((id) => {
        const category = active.value
        const pieces =
          category === 'fullMakeup'
            ? props.studio.sets.get(id)!
            : { ...props.look.pieces, [category]: id }
        return {
          id,
          scene: studioComposition(
            { tone: props.look.tone, frame: 'full', pieces },
            props.url,
            category
          ),
        }
      })
  )
</script>
<style scoped>
  .studio-filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .rarity,
  .source-only {
    grid-column: span 2;
  }
  .kind {
    order: 1;
  }
  @media (min-width: 1024px), (min-width: 640px) and (min-height: 541px) {
    .studio-filters {
      grid-template-columns: repeat(12, minmax(0, 1fr));
    }
    .studio-filters > * {
      grid-column: span 4;
    }
    .studio-filters.pieces > :nth-child(-n + 4) {
      grid-column: span 3;
    }
    .kind {
      order: 0;
    }
  }
  .choice:focus-visible {
    outline-offset: 1px;
  }
  @media (hover: hover) and (prefers-reduced-motion: no-preference) {
    .choice {
      transition:
        transform 0.18s ease,
        box-shadow 0.18s ease;
    }
    .choice:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgb(244 63 94 / 0.16);
    }
  }
  .category {
    hyphens: auto;
    overflow-wrap: anywhere;
  }
  @media (max-width: 639px) {
    .category {
      font-size: 11px;
    }
  }
  @media (max-width: 759px) {
    .category.wide-label {
      min-height: 38px;
      gap: 3px;
      font-size: 11px;
    }
    .category.wide-label > :first-child {
      width: 20px;
      height: 20px;
      flex-shrink: 0;
    }
  }
  .action {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-width: 40px;
    min-height: 40px;
    border-radius: 12px;
    padding-inline: 8px;
    font-size: 14px;
    font-weight: 500;
  }

  .action:enabled:hover {
    background: rgb(244 63 94/0.1);
  }
  .choice[aria-pressed='true']::after {
    content: '';
    position: absolute;
    inset: 0;
    border: 2px solid var(--color-rose-500);
    border-radius: inherit;
    pointer-events: none;
  }

  .pager {
    position: sticky;
  }
  .portrait-tile {
    aspect-ratio: 1;
  }
  @media (max-width: 639px) and (max-height: 760px) {
    .pager {
      position: static;
    }
    .portrait-tile {
      aspect-ratio: 5/4;
    }
  }
  .results {
    display: flex;
    flex-direction: column;
    scrollbar-width: thin;
    overflow-anchor: none;
  }

  .action:disabled {
    opacity: 0.55;
  }
  @media (max-width: 639px) {
    .action {
      padding-inline: 6px;
    }
    .tools {
      padding-bottom: 2px;
    }
  }
  @media (max-width: 399px) {
    .filter-toggle {
      min-width: 36px;
      padding-inline: 6px !important;
    }
    .filter-toggle :deep(.n-button__icon) {
      margin: 0 !important;
    }
  }
  @media (max-width: 359px) {
    .action {
      min-width: 36px;
      padding-inline: 3px;
    }
  }
</style>
