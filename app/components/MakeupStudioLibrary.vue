<template>
  <section
    :aria-label="t('navigation.compendium')"
    class="flex min-h-0 flex-col px-2 pb-2 lg:p-3"
  >
    <div
      class="categories grid grid-cols-6 gap-1 bg-white py-1 lg:gap-2 dark:bg-[#1e2035]"
      role="group"
      :aria-label="t('common.slot')"
    >
      <button
        v-for="slot in makeupItemTypes"
        :key="slot"
        type="button"
        :aria-pressed="active === slot"
        :aria-label="
          !desktop && selected[slot]
            ? t('type.' + slot) + ', ' + name(selected[slot])
            : t('type.' + slot)
        "
        class="category flex min-w-0 flex-col items-center justify-center rounded-xl bg-slate-50 py-1 text-xs font-medium text-slate-700 hover:bg-rose-50 aria-pressed:bg-rose-50 aria-pressed:text-rose-700 aria-pressed:ring-2 aria-pressed:ring-rose-500 aria-pressed:ring-inset sm:text-sm dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-rose-400/10 dark:aria-pressed:bg-rose-400/15 dark:aria-pressed:text-rose-200"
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
          shortLabels && te('studio.short.' + slot)
            ? t('studio.short.' + slot)
            : t('type.' + slot)
        }}</span>
      </button>
    </div>
    <div class="tools @container flex items-center gap-1 lg:gap-2 lg:py-1">
      <n-input
        v-if="desktop || searchOpen"
        ref="searchField"
        v-model:value="search"
        clearable
        :aria-label="t('common.search')"
        :placeholder="t('common.search')"
        class="min-w-0 flex-1 lg:max-w-56 xl:max-w-64"
        @keydown.enter.esc="searchOpen = false"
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
      <div
        v-if="!desktop && !searchOpen && search.trim()"
        class="search-chip flex min-w-0 items-center rounded-full bg-rose-50 text-sm text-rose-800 dark:bg-rose-400/10 dark:text-rose-200"
      >
        <button
          type="button"
          class="flex min-h-10 min-w-0 items-center gap-1 pl-2"
          :aria-label="t('common.search') + ' · ' + search.trim()"
          @click="toggleSearch"
        >
          <n-icon class="shrink-0 @max-[360px]:hidden!"><Search /></n-icon>
          <span class="truncate">{{ search.trim() }}</span>
        </button>
        <button
          type="button"
          class="action shrink-0"
          :aria-label="t('creation_hub.remove', { name: search.trim() })"
          @click="search = ''"
        >
          <n-icon><Times /></n-icon>
        </button>
      </div>
      <button
        v-else-if="!desktop"
        type="button"
        class="action"
        :aria-label="searchOpen ? t('common.close') : t('common.search')"
        @click="toggleSearch"
      >
        <n-icon><Times v-if="searchOpen" /><Search v-else /></n-icon>
      </button>
      <template v-if="desktop || !searchOpen">
        <n-button
          v-if="!desktop || shortDesktop"
          size="small"
          secondary
          class="filter-toggle"
          :type="expanded || (!desktop && filterCount) ? 'primary' : 'default'"
          :aria-expanded="expanded"
          :aria-controls="filterId"
          :aria-label="t('compendium.more_filters')"
          @click="toggleFilters"
        >
          <template #icon
            ><n-icon v-if="!desktop"><SlidersH /></n-icon
            ><n-icon
              v-else
              class="transition-transform duration-200 motion-reduce:transition-none"
              :class="{ 'rotate-180': expanded }"
              ><ChevronDown /></n-icon
          ></template>
          <span class="filter-text">{{
            desktop ? t('compendium.more_filters') : filterLabel
          }}</span>
          <template v-if="filterCount">&nbsp;({{ filterCount }})</template>
        </n-button>
        <div class="ml-auto flex items-center">
          <button
            type="button"
            class="action"
            :disabled="!canUndo"
            :aria-label="t('studio.undo')"
            @click="emit('undo')"
          >
            <n-icon><Undo /></n-icon>
          </button>
          <button
            type="button"
            class="action"
            :disabled="!canRedo"
            :aria-label="t('studio.redo')"
            @click="emit('redo')"
          >
            <n-icon><Redo /></n-icon>
          </button>
          <n-tooltip
            v-if="showReset"
            :disabled="wide"
            ><template #trigger
              ><button
                type="button"
                class="action"
                :disabled="!canReset"
                :aria-label="t('profile.restore.confirm')"
                @click="emit('reset')"
              >
                <n-icon><History /></n-icon
                ><span class="hidden xl:inline">{{
                  t('profile.restore.confirm')
                }}</span>
              </button></template
            >{{ t('profile.restore.confirm') }}</n-tooltip
          >
          <button
            type="button"
            class="action"
            :disabled="empty"
            :aria-label="t('studio.clear_all')"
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
          :disabled="!current"
          @click="emit('equip', 0)"
        >
          <n-icon><Times /></n-icon
          ><span class="clear-label">{{ t('common.clear') }}</span>
        </button>
      </template>
    </div>

    <DefineFilters>
      <div
        :id="filterId"
        class="studio-filters grid shrink-0 gap-2 pb-2"
        :class="{
          pieces: active !== 'fullMakeup',
          collapsed: shortDesktop && !expanded,
        }"
      >
        <CompendiumQualityFilter
          v-model:value="controls.quality"
          class="rarity"
          fluid
          :quality-options="[8, 5, 4, 3]"
        />
        <n-select
          :value="controls.ownership === 'all' ? null : controls.ownership"
          size="small"
          class="min-w-0"
          :disabled="!initialized || !!error"
          :options="ownershipOptions"
          :placeholder="t('compendium.ownership_placeholder')"
          :aria-label="t('compendium.ownership_placeholder')"
          :consistent-menu-width="false"
          clearable
          :show-checkmark="false"
          @update:value="controls.ownership = $event ?? 'all'"
        />
        <CatalogVariationToggle
          v-model:value="controls.variation"
          default-value="all"
          :options="['all', 'base', 'evo3']"
          class="min-w-0 sm:w-full!"
        />
        <n-select
          v-if="active !== 'fullMakeup'"
          :value="controls.kind"
          :clearable="controls.kind !== 'all'"
          size="small"
          class="kind min-w-0"
          :options="kinds"
          :aria-label="t('compendium.set_filter_placeholder')"
          :show-checkmark="false"
          :consistent-menu-width="false"
          @update:value="controls.kind = $event ?? 'all'"
        />

        <n-select
          v-model:value="controls.version"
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
          v-model:value="controls.style"
          clearable
          size="small"
          class="min-w-0"
          :options="styles"
          :show-checkmark="false"
          :placeholder="t('compendium.filter_style')"
        />
        <n-tree-select
          v-model:value="controls.sourceTree"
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
    <DefineChips>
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
          v-if="desktop"
          type="button"
          class="min-h-8 shrink-0 px-2 text-xs underline"
          @click="clear"
        >
          {{ t('common.clear') }}
        </button>
      </div>
    </DefineChips>
    <StudioFilters v-if="desktop" />
    <n-drawer
      v-else
      v-model:show="expanded"
      placement="bottom"
      :height="tablet ? 'min(315px, 90dvh)' : 'min(355px, 90dvh)'"
      style="border-radius: 18px 18px 0 0"
    >
      <n-drawer-content
        :title="filterLabel"
        closable
        body-content-class="overscroll-y-contain"
      >
        <div class="mx-auto max-w-2xl"><FilterChips /><StudioFilters /></div>
        <template #footer
          ><div
            class="mx-auto flex w-full max-w-2xl items-center justify-between gap-2 pb-[env(safe-area-inset-bottom)]"
          >
            <n-button
              secondary
              @click="clearDraft"
              >{{ t('common.clear') }}</n-button><span
              role="status"
              class="text-xs"
              >{{ t('wardrobe.count.all', { count: draftCount }) }}</span
            ><n-button
              type="primary"
              @click="applyFilters"
              >{{ t('common.apply') }}</n-button
            >
          </div></template
        >
      </n-drawer-content>
    </n-drawer>
    <FilterChips v-if="desktop" />
    <div
      ref="results"
      class="results pt-1"
    >
      <div class="shrink-0">
        <div
          v-if="filtered.length"
          ref="choicesGrid"
          class="choices grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:gap-2 xl:grid-cols-5"
          role="group"
          :aria-label="t('type.' + active)"
        >
          <button
            v-for="{ id, scene } in cards"
            :key="id"
            type="button"
            :data-choice="id"
            :aria-pressed="id === current"
            class="choice flex min-w-0 flex-col items-center gap-1 rounded-xl aria-pressed:text-rose-700 dark:aria-pressed:text-rose-300"
            @click="pick($event, id)"
          >
            <span
              class="tile relative block aspect-[5/4] w-full overflow-hidden rounded-xl bg-slate-200 dark:bg-slate-800"
              :class="
                active === 'fullMakeup' || active === 'baseMakeup'
                  ? 'lg:aspect-square'
                  : active === 'eyebrows'
                    ? 'lg:aspect-[2/1]'
                    : 'lg:aspect-[3/2]'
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
              class="flex h-[2.4em] w-full items-center justify-center px-1 text-center text-xs leading-[1.2] font-medium"
            >
              <span
                v-if="!id"
                class="inline-flex max-w-full items-center gap-1 rounded-full bg-slate-100 px-2 py-1 dark:bg-slate-700"
                ><n-icon aria-hidden="true"><Eraser /></n-icon
                ><span class="truncate">{{ name(id) }}</span></span
              >
              <span
                v-else
                class="line-clamp-2"
                >{{ name(id) }}</span
              >
            </span>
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
      <AppPagination
        v-if="pageCount > 1"
        v-model:page="page"
        :page-count="pageCount"
        class="bg-white pt-1 lg:pt-3 dark:bg-[#1e2035]"
      />
    </div>
  </section>
</template>
<script setup lang="ts">
  import { getOutfitSearchAliases } from '~~/data/aliases'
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
  const browse = defineModel<StudioBrowse>('browse')
  const returned = browse.value
  const emit = defineEmits<{
    equip: [id: number]
    undo: []
    redo: []
    reset: []
    clearAll: []
  }>()
  const { t, te, locale, getLocaleMessage } = useI18n()
  const { getImageSrc } = imageProvider()

  const desktop = useMediaQuery('(min-width:1024px)')
  const shortLabels = useMediaQuery(
    '(max-width: 759px), (max-width: 1023px) and (orientation: landscape)'
  )
  const shortDesktop = useMediaQuery(
    '(min-width:1024px) and (max-height:800px)'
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
  const [DefineChips, FilterChips] = createReusableTemplate()
  const [DefineFilters, StudioFilters] = createReusableTemplate()
  const filterLabel = computed(() =>
    te('studio.filters') ? t('studio.filters') : t('compendium.more_filters')
  )
  const filterId = useId()
  const expanded = ref(false)
  function toggleFilters() {
    if (!desktop.value) {
      Object.assign(draft, filters)
      draftSearch.value = search.value
    }
    expanded.value = !expanded.value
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
  const search = ref(returned?.search ?? '')
  const quality = ref<number | null>(null)
  const version = ref<string | null>(null)

  const { activeRegionScope } = useWardrobeSettings()
  const { ready: sourceGroupsReady } = useSourceGroupCatalog()
  const ownership = ref<MakeupOwnershipMode>('all')
  const style = ref<string | null>(null)
  const sourceTree = ref<string | null>(null)
  const variation = ref('all')
  const kind = ref('all')
  const filters = reactive({
    quality,
    version,
    ownership,
    variation,
    style,
    sourceTree,
    kind,
  })
  const defaults = { ...filters }
  if (returned) Object.assign(filters, returned.filters)
  const draft = reactive({ ...defaults })
  const controls = computed(() => (desktop.value ? filters : draft))
  const draftSearch = ref('')
  function clearDraft() {
    Object.assign(draft, defaults)
    draftSearch.value = ''
  }
  const draftCount = computed(() => matching(draft, draftSearch.value).length)
  function applyFilters() {
    search.value = draftSearch.value
    Object.assign(filters, draft)
    expanded.value = false
  }
  const filterCount = computed(
    () =>
      [
        quality.value,
        version.value,
        style.value,
        sourceTree.value,
        variation.value !== 'all',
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
    Object.assign(filters, defaults)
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
    const values = controls.value
    const items: { key: string; label: string; remove: () => void }[] = []
    function add(key: string, label: string, remove: () => void) {
      items.push({ key, label, remove })
    }
    if (draftSearch.value && !desktop.value && !searchOpen.value)
      add('search', draftSearch.value, () => {
        draftSearch.value = ''
      })
    if (values.quality)
      add(
        'quality',
        values.quality === 8 ? t('quality.8') : values.quality + ' ★',
        () => {
          values.quality = null
        }
      )
    if (values.version)
      add(
        'version',
        String(
          versions.value.find((v) => v.value === values.version)?.label ??
            values.version
        ),
        () => {
          values.version = null
        }
      )
    if (values.variation !== 'all')
      add(
        'variation',
        t(
          values.variation === 'base'
            ? 'compendium.variation_base_only'
            : 'banner.outfit.level.4'
        ),
        () => {
          values.variation = 'all'
        }
      )
    if (values.style)
      add(
        'style',
        styles.value.find((v) => v.value === values.style)?.label ??
          values.style,
        () => {
          values.style = null
        }
      )
    if (values.sourceTree)
      add(
        'source',
        sources.value
          .flatMap((v) => [v, ...(v.children ?? [])])
          .find((v) => v.value === values.sourceTree)?.label ??
          values.sourceTree,
        () => {
          values.sourceTree = null
        }
      )
    if (values.kind !== 'all')
      add('kind', t('compendium.makeup_kind_filter.' + values.kind), () => {
        values.kind = 'all'
      })
    if (values.ownership !== 'all')
      add(
        'ownership',
        ownershipOptions.value.find((v) => v.value === values.ownership)!.label,
        () => {
          values.ownership = 'all'
        }
      )
    return items
  })
  // Two rows per page at each of the grid breakpoints.
  const wide = useMediaQuery('(min-width:1280px)')
  const tablet = useMediaQuery('(min-width:640px)')
  const pageSize = computed(() => (wide.value ? 10 : tablet.value ? 8 : 6))
  const normalizeName = (value: string) =>
    value
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .toLocaleLowerCase(locale.value)
  const outfitNames = computed(() => {
    const language = locale.value === 'tw' ? 'zh' : locale.value
    const names = new Map<number, string[]>()
    for (const id of index.value!.fullMakeupIdsByOutfitId.keys()) {
      const key = 'outfit.' + id + '.name'
      const labels = [t(key), ...getOutfitSearchAliases(language, id)]
      if (language !== 'en')
        labels.push(
          t(key, {}, { locale: 'en' }),
          ...getOutfitSearchAliases('en', id)
        )
      names.set(id, labels.map(normalizeName))
    }
    return names
  })
  const filtered = computed(() => matching(filters))
  function matching(input: typeof filters, query = search.value) {
    const available = new Set(props.studio.idsFor(active.value))
    const term = normalizeName(query.trim())
    const catalog = index.value!
    const { ids } = getLocalStaticCatalogListingMatchingIds({
      index: catalog,
      query: {
        entity: 'makeup',
        page: 1,
        pageSize: pageSize.value,
        regionScope: activeRegionScope.value,
        ownershipMode: input.ownership,
        wardrobe: {
          ownedMakeupIds: ownedMakeupIds.value,
          getFullMakeupProgress,
        },
        filters: {
          type: active.value,
          quality: input.quality,
          version: input.version,
          style: input.style,
          variations: input.variation,
          kind: input.kind,
          ...parseSourceTreeFilterValue(input.sourceTree, 'makeup'),
        },
      },
    })
    const matches = new Set<number>()
    if (term) {
      for (const [outfitId, labels] of outfitNames.value) {
        if (!labels.some((label) => label.includes(term))) continue
        for (const set of catalog.fullMakeupIdsByOutfitId.get(outfitId) ?? []) {
          matches.add(set)
          for (const piece of catalog.makeupItemsById.get(set) ?? [])
            matches.add(piece)
        }
      }
    }
    return ids.filter(
      (id) =>
        available.has(id) &&
        (!term || matches.has(id) || normalizeName(name(id)).includes(term))
    )
  }
  const choices = computed(() =>
    active.value === 'fullMakeup' ||
    search.value.trim() ||
    !filtered.value.length
      ? filtered.value
      : [0, ...filtered.value]
  )
  const viewport = useTemplateRef('results')
  // A failed layer can be shared by the preview and several visible cards.
  function retryFailedImages(card?: HTMLElement) {
    const failed = Array.from(
      viewport.value?.querySelectorAll('img') ?? []
    ).filter((img) => img.complete && !img.naturalWidth)
    const sources = new Set(
      failed.filter((img) => !card || card.contains(img)).map((img) => img.src)
    )
    for (const image of failed) {
      if (sources.has(image.src)) image.src = image.currentSrc || image.src
    }
    return sources.size > 0
  }
  function pick(event: MouseEvent, id: number) {
    if (!retryFailedImages(event.currentTarget as HTMLElement))
      emit('equip', id)
  }
  defineExpose({ retryFailedImages })

  const pageFor = (index: number) =>
    1 + Math.floor(Math.max(0, index) / pageSize.value)
  const page = ref(
    returned?.page ?? pageFor(choices.value.indexOf(current.value))
  )
  watch([search, filters, page], () => {
    browse.value = {
      search: search.value,
      filters: { ...filters },
      page: page.value,
    }
  })
  const offset = computed(() => (page.value - 1) * pageSize.value)
  const pageCount = computed(() =>
    Math.ceil(choices.value.length / pageSize.value)
  )
  const choicesGrid = useTemplateRef('choicesGrid')
  usePaginationSwipe(choicesGrid, page, pageCount, desktop)

  // Reopen a category at its equipped item. New search and filter results start on page one.
  watch(
    [active, choices, pageSize],
    ([category, ids, size], [previous, , oldSize]) => {
      const target =
        previous !== category
          ? ids.indexOf(current.value)
          : size !== oldSize
            ? (page.value - 1) * oldSize
            : 0
      page.value = pageFor(target)
    }
  )

  // The sets take another hairstyle or hair color once it has loaded, or every tile
  // would go empty until then.
  const setHair = shallowRef({
    hair: props.look.hair,
    hairColor: props.look.hairColor,
  })
  watch(
    () => [props.look.hair, props.look.hairColor] as const,
    async ([hair, hairColor], _, onCleanup) => {
      let stale = false
      onCleanup(() => {
        stale = true
      })
      const [first] = props.studio.sets.keys()
      if (active.value === 'fullMakeup' && first) {
        const { layers } = studioSetThumbnail(props.look, first, props.url)
        await Promise.allSettled(
          layers.slice(1).map(({ src }) => loadStudioImage(src))
        )
      }
      if (!stale) setHair.value = { hair, hairColor }
    }
  )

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
        const look = { ...props.look, frame: 'full' as const, pieces }
        return {
          id,
          scene:
            category === 'fullMakeup'
              ? studioSetThumbnail({ ...look, ...setHair.value }, id, props.url)
              : studioComposition(look, props.url, category),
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
  .studio-filters.collapsed > :nth-last-child(-n + 3) {
    display: none;
  }
  .choice:focus-visible {
    outline-offset: 1px;
  }
  @media (hover: hover) {
    .choice:hover .tile {
      outline: 1px solid var(--color-rose-300);
      outline-offset: 1px;
    }
  }
  .choice[aria-pressed='true'] .tile {
    outline: 2px solid var(--color-rose-500);
    outline-offset: 1px;
  }
  .category {
    hyphens: auto;
    overflow-wrap: anywhere;
  }
  @media (max-width: 1023px) {
    .category {
      font-size: 11px;
      min-height: 46px;
    }
    .category > :first-child {
      width: 24px;
      height: 24px;
      flex-shrink: 0;
    }
    .category > :last-child {
      line-height: 14px;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      max-width: 100%;
    }
    .filter-toggle {
      min-height: 36px;
      min-width: 40px;
    }
    .choices {
      touch-action: pan-y pinch-zoom;
    }
    .tools {
      height: 46px;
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
  .results {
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
  @container (width < 500px) {
    .search-chip ~ .action .clear-label {
      display: none;
    }
    .search-chip .action {
      min-width: 36px;
    }
    .search-chip ~ .filter-toggle .filter-text {
      display: none;
    }
    .search-chip ~ .filter-toggle {
      padding-inline: 6px !important;
    }
    .search-chip ~ .filter-toggle :deep(.n-button__icon) {
      margin: 0 !important;
    }
  }
  @media (max-width: 399px),
    (min-width: 640px) and (max-width: 780px) and (orientation: landscape) {
    .filter-text {
      display: none;
    }
    .filter-toggle {
      padding-inline: 6px !important;
    }
    .filter-toggle :deep(.n-button__icon) {
      margin: 0 !important;
    }
  }
  @media (max-width: 359px) {
    .clear-label {
      display: none;
    }
    .action {
      min-width: 36px;
      padding-inline: 3px;
    }
  }
</style>
