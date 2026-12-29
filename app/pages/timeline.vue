<template>
  <div
    class="mx-auto max-w-7xl rounded-xl border border-purple-200 bg-[#f5f1fb] p-2 sm:p-4 dark:border-white/10 dark:bg-[#241e31]"
  >
    <BannerWishlistToolbar
      v-model:value="wishlistOnly"
      class="toolbar mb-3"
    >
      <n-button
        size="small"
        secondary
        :aria-label="t('banner.browse')"
        class="browse"
        @click="
          navigateTo(
            localePath({
              path: '/banners',
              query: wishlistOnly ? { wishlist: '1' } : {},
            })
          )
        "
      >
        <template #icon
          ><n-icon size="16"><ListUl /></n-icon
        ></template>
        <span class="hidden min-[420px]:inline">{{ t('banner.browse') }}</span>
      </n-button>
      <template #filters>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <n-input
            v-model:value="search"
            clearable
            size="small"
            class="w-full sm:w-56"
            :input-props="{ 'aria-label': t('common.search') }"
            :placeholder="t('common.search')"
          >
            <template #prefix
              ><n-icon :depth="3"><Search /></n-icon
            ></template>
          </n-input>
          <div class="w-32 sm:w-auto">
            <CompendiumQualityFilter
              v-model:value="quality"
              :quality-options="[5, 4]"
            />
          </div>
          <n-select
            v-model:value="sort"
            size="small"
            class="w-40"
            :options="sortOptions"
            :show-checkmark="false"
            :consistent-menu-width="false"
            :aria-label="t('timeline.sort.label')"
          />
        </div>
      </template>
    </BannerWishlistToolbar>
    <n-skeleton
      v-if="wishlistOnly && !ready && !error"
      height="140px"
    />
    <n-empty
      v-else-if="!rows.length && (!wishlistOnly || ready)"
      class="py-12"
      :description="
        t(
          wishlistOnly
            ? count
              ? 'wishlist.no_matches'
              : 'wishlist.empty'
            : 'common.no_results_found'
        )
      "
    >
      <template #extra>
        <n-button
          size="small"
          secondary
          type="primary"
          @click="resetFilters"
          >{{
            t(wishlistOnly && !count ? 'banner.browse' : 'common.clear')
          }}</n-button
        >
      </template>
    </n-empty>
    <div
      v-else-if="rows.length"
      class="timeline rounded-xl border [--surface:white] dark:[--surface:#1b1825]"
      :class="{ zoomed, closeup: range === 6 }"
      :style="plotStyle"
    >
      <div
        class="sticky top-0 z-10 rounded-t-xl border-b bg-[#f8f6fc] text-xs text-slate-600 dark:bg-[#302a42] dark:text-slate-300"
      >
        <div
          class="flex flex-wrap items-center justify-between gap-y-1 px-2 pt-2 sm:px-3"
        >
          <n-button-group
            role="group"
            :aria-label="t('timeline.range')"
          >
            <n-button
              v-for="preset in presets"
              :key="preset"
              size="small"
              class="px-2!"
              :type="range === preset ? 'primary' : 'default'"
              :aria-pressed="range === preset"
              @click="setRange(preset)"
            >
              {{ t(preset ? `timeline.range_${preset}` : 'common.all') }}
            </n-button>
          </n-button-group>
          <div
            class="order-3 flex w-full flex-wrap items-center justify-center gap-x-3 gap-y-1 pt-1 lg:order-2 lg:w-auto lg:pt-0"
          >
            <span class="flex items-center gap-1"
              ><i class="key" />{{ t('timeline.debut') }}</span
            >
            <span class="flex items-center gap-1"
              ><i class="key rerun" />{{ t('default.rerun') }}</span
            >
            <span class="flex items-center gap-1"
              ><i class="w-4 border-t-2 border-dashed border-slate-400" />{{
                t('timeline.between')
              }}</span
            >
          </div>
          <div class="order-2 flex items-center gap-2 lg:order-3">
            <n-tooltip
              ><template #trigger
                ><n-button
                  size="small"
                  class="px-2!"
                  :aria-label="toggleAllLabel"
                  @click="toggleAll"
                  ><n-icon size="11"
                    ><AngleDoubleUp v-if="allExpanded" /><AngleDoubleDown
                      v-else /></n-icon></n-button></template
              >{{ toggleAllLabel }}</n-tooltip
            >
            <n-button-group>
              <n-button
                size="small"
                class="px-2!"
                :aria-label="t('common.previous')"
                :disabled="goal <= origin"
                @click="page(-1)"
                ><n-icon size="11"><ChevronLeft /></n-icon
              ></n-button>
              <n-button
                size="small"
                class="px-2!"
                :aria-label="t('common.next')"
                :disabled="goal >= limit"
                @click="page(1)"
                ><n-icon size="11"><ChevronRight /></n-icon
              ></n-button>
            </n-button-group>
          </div>
        </div>
        <div
          v-if="zoomed"
          class="date-control grid items-center gap-x-3 px-3 pt-1"
        >
          <span class="whitespace-nowrap tabular-nums">{{ windowDates }}</span>
          <div class="pan-range min-w-0">
            <input
              type="range"
              class="pan-slider block h-6 w-full cursor-pointer"
              :aria-label="t('timeline.range')"
              :aria-valuetext="windowDates"
              :min="0"
              :max="(end - origin - span) / day"
              step="any"
              :style="{ '--visible': span / (end - origin) }"
              :value="(start - origin) / day"
              @keydown.left.prevent="panTo(start - day)"
              @keydown.down.prevent="panTo(start - day)"
              @keydown.right.prevent="panTo(start + day)"
              @keydown.up.prevent="panTo(start + day)"
              @keydown.home.prevent="glideTo(origin)"
              @keydown.end.prevent="glideTo(limit)"
              @change="
                panTo(
                  origin +
                    ($event.target as HTMLInputElement).valueAsNumber * day
                )
              "
              @input="
                schedulePan(
                  origin +
                    ($event.target as HTMLInputElement).valueAsNumber * day
                )
              "
            />
          </div>
        </div>
        <div class="axis layout py-2">
          <span class="hidden md:block">{{ t('common.banner') }}</span>
          <div
            ref="axis"
            class="scale relative h-4"
            v-on="panEvents"
          >
            <span
              v-for="tick in ticks"
              :key="tick.time"
              class="tick absolute whitespace-nowrap"
              :style="{ left: tick.left, opacity: tick.opacity }"
              >{{ tick.label }}</span
            >
          </div>
          <span class="hidden text-right md:block">{{
            t('timeline.last_seen')
          }}</span>
        </div>
      </div>
      <div class="relative">
        <div
          class="layout guides pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
          <div class="scale relative col-start-2 h-full">
            <i
              v-for="tick in ticks"
              :key="tick.time"
              class="guide"
              :style="{ left: tick.left, opacity: tick.opacity * 0.08 }"
            />
          </div>
        </div>
        <div
          v-for="row in rows"
          :key="row.id"
          v-memo="[
            row.runs,
            row.status,
            expanded.has(row.id),
            isSaved(row.id),
            originals.has(row.id),
          ]"
          class="entry relative"
          :class="{ selected: expanded.has(row.id) }"
          role="group"
          :aria-label="row.name"
        >
          <button
            type="button"
            class="layout w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-rose-500"
            :aria-expanded="expanded.has(row.id)"
            @click="toggleDetails(row.id)"
          >
            <span class="flex min-w-0 items-center gap-2.5 py-3 pr-1 md:py-3.5">
              <span
                class="h-10 w-16 shrink-0 overflow-hidden rounded-lg sm:h-11 sm:w-[4.5rem]"
              >
                <img
                  v-if="originals.has(row.id)"
                  :src="row.thumbnail"
                  alt=""
                  class="size-full object-cover"
                />
                <NuxtImg
                  v-else
                  :src="row.thumbnail"
                  preset="bannerThumb"
                  loading="lazy"
                  alt=""
                  class="size-full object-cover"
                  @error="originals.add(row.id)"
                />
              </span>
              <span
                class="min-w-0 text-sm leading-tight font-semibold wrap-anywhere hyphens-auto"
              >
                {{ row.name }}
                <span
                  class="mt-1 flex items-center gap-1.5 text-xs font-normal text-slate-600 dark:text-slate-300"
                  ><span
                    >{{ row.quality }} ★ ·
                    {{ t('timeline.runs', row.runs.length) }}</span
                  >
                  <n-icon
                    v-if="isSaved(row.id)"
                    size="12"
                    class="hidden! shrink-0 text-rose-500 md:block!"
                    aria-hidden="true"
                    ><Heart /></n-icon
                ></span>
              </span>
            </span>
            <TimelineTrack
              class="track"
              :class="row.quality === 5 ? 'gold' : 'blue'"
              aria-hidden="true"
              :runs="row.runs"
              :view="view"
              v-on="panEvents"
            />
            <span
              class="flex items-center justify-end gap-1 text-right text-xs font-semibold tabular-nums sm:text-sm"
            >
              {{ row.status }}
              <n-icon
                size="11"
                :class="{ 'rotate-90': expanded.has(row.id) }"
                ><ChevronRight
              /></n-icon>
            </span>
          </button>
          <div class="wish absolute top-3 right-0 md:hidden">
            <BannerWishButton :banner-id="row.id" />
          </div>
          <Transition name="expand">
            <TimelineDetails
              v-if="expanded.has(row.id)"
              class="details grid"
              :class="row.quality === 5 ? 'gold' : 'blue'"
              :banner-id="row.id"
              :runs="row.runs"
              :view="view"
              @reveal="reveal"
            />
          </Transition>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import {
    AngleDoubleDown,
    AngleDoubleUp,
    ChevronLeft,
    ChevronRight,
    Heart,
    ListUl,
    Search,
  } from '@vicons/fa'
  import { BANNER_DATA } from '~~/data/banners'

  const { t, te } = useI18n()
  const localePath = useLocalePath()
  const { getImageSrc } = imageProvider()
  // Fall back to the source thumbnail if the image optimizer is unavailable.
  const originals = reactive(new Set<number>())
  const route = useRoute()
  const router = useRouter()
  const wishlistOnly = computed({
    get: () => route.query.wishlist === '1',
    set: (enabled: boolean) => {
      void router.replace({
        query: { ...route.query, wishlist: enabled ? '1' : undefined },
        hash: route.hash,
      })
    },
  })
  const { count, isSaved, ready, error } = useBannerWishlist()
  const search = ref('')
  const quality = ref<number | null>(null)
  const expanded = reactive(new Set<number>())
  function toggleDetails(id: number) {
    if (expanded.has(id)) expanded.delete(id)
    else expanded.add(id)
  }
  const sorts = [
    'newest',
    'oldest',
    'recently_available',
    'longest_wait',
  ] as const
  const sort = ref<(typeof sorts)[number]>('newest')
  const sortOptions = computed(() =>
    sorts.map((value) => ({ value, label: t(`timeline.sort.${value}`) }))
  )
  function resetFilters() {
    search.value = ''
    quality.value = null
    if (wishlistOnly.value && !count.value)
      void navigateTo(localePath('/banners'))
  }

  const locale = useIntlLocale()
  const dateFormatter = computed(
    () =>
      new Intl.DateTimeFormat(locale.value, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
  )
  const now = useState('timeline-now', () => Date.now())
  const refreshTime = () => {
    now.value = Date.now()
  }
  onMounted(refreshTime)
  useIntervalFn(refreshTime, 60000)
  const day = 86400000
  const banners = Object.values(BANNER_DATA).filter(
    (b) => b.bannerType !== 1 && b.runs.length
  )
  const runs = banners.flatMap((b) => b.runs)
  // Keep the time scale independent of search, rarity and wish list filters.
  const first = new Date(Math.min(...runs.map((r) => Date.parse(r.start))))
  const origin = Date.UTC(first.getUTCFullYear(), first.getUTCMonth())
  const last = Math.max(...runs.map((r) => Date.parse(r.end))) + day
  const end = computed(() => Math.max(last, Math.ceil(now.value / day) * day))
  const {
    axis,
    width,
    presets,
    range,
    setRange,
    span,
    start,
    goal,
    limit,
    zoomed,
    reveal,
    page,
    glideTo,
    panTo,
    schedulePan,
    plotStyle,
    panEvents,
    place,
    view,
  } = useTimelineWindow(origin, end)
  const monthFormat = computed(
    () =>
      new Intl.DateTimeFormat(locale.value, {
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
  )
  const windowFormat = computed(
    () =>
      new Intl.DateTimeFormat(locale.value, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      })
  )
  const windowDates = computed(() => {
    const left = Math.round(start.value / day) * day
    const format = windowFormat.value.format
    return `${format(left)} – ${format(left + span.value - day)}`
  })
  // Keep the same calendar months as the window moves. Reserve space for a
  // full month label even when adjacent ticks span a short February.
  const calendarTicks = computed(() => {
    const result = []
    const minMonths = Math.ceil(
      ((86 * span.value) / (day * Math.max(1, width.value)) + 2) / 30
    )
    const stride =
      [1, 2, 3, 4, 6, 8, 12].find((step) => step >= minMonths) ??
      Math.ceil(minMonths / 12) * 12
    for (let month = 0; ; month += stride) {
      const time = Date.UTC(first.getUTCFullYear(), month)
      if (time >= end.value) break
      if (time >= origin)
        result.push({ time, label: monthFormat.value.format(time) })
    }
    return result
  })
  const ticks = computed(() =>
    calendarTicks.value.flatMap(({ time, label }) => {
      const fraction = (time - start.value) / span.value
      const clearance = Math.min(fraction, 1 - fraction) * width.value
      if (clearance <= 36) return []
      return [
        {
          time,
          label,
          left: `${fraction * 100}%`,
          opacity: Math.min(1, (clearance - 36) / 10),
        },
      ]
    })
  )
  // Formatting every run is the costly part, so keep it out of the clock tick.
  const entries = computed(() =>
    banners.map((banner) => {
      const id = banner.bannerId
      return {
        banner,
        id,
        name: t(`banner.${id}.name`),
        thumbnail: getImageSrc('bannerThumb', id),
        quality: banner.bannerType === 2 ? 5 : 4,
        runs: banner.runs.map((run, i) => {
          const previous = banner.runs[i - 1]
          const start = Date.parse(run.start)
          const afterPrevious = previous ? Date.parse(previous.end) + day : 0
          const season = `version.${run.version.split('.').slice(0, 2).join('.')}`
          const format = (date: string) =>
            dateFormatter.value.format(getBannerDateTime(date))
          return {
            start: run.start,
            begin: start,
            finish: Date.parse(run.end) + day,
            month: monthFormat.value.format(start),
            caption: `v${run.version} · ${t('timeline.days', { days: (Date.parse(run.end) - start) / day + 1 })}`,
            title: `${t('banner.version')} ${run.version}${te(season) ? ' · ' + t(season) : ''}`,
            dates: `${format(run.start)} – ${format(run.end)}`,
            style: place(start, Date.parse(run.end) + day),
            gap: previous
              ? {
                  days: Math.max(0, (start - afterPrevious) / day),
                  begin: afterPrevious,
                }
              : null,
          }
        }),
      }
    })
  )
  const timeline = computed(() =>
    entries.value.map(({ banner, ...entry }) => {
      const latest = banner.runs.findLast(
        (run) => getBannerDateTimestamp(run.start) <= now.value
      )
      const days = latest
        ? Math.max(
            0,
            Math.floor((now.value - getBannerDateTimestamp(latest.end)) / day)
          )
        : 0
      const active =
        latest && isBannerDateRangeActive(latest.start, latest.end, now.value)
      return {
        ...entry,
        days,
        latest: latest?.start ?? '',
        status: !latest
          ? t('vote.seasons.upcoming')
          : active
            ? t('timeline.active')
            : t('timeline.ago', { days }),
      }
    })
  )
  const searchKey = (text: string) =>
    text
      .normalize('NFKC')
      .toLocaleLowerCase(locale.value)
      .replace(/['’]/g, '')
      .trim()
  const rows = computed(() => {
    const term = searchKey(search.value)
    return timeline.value
      .filter(
        (row) =>
          (!wishlistOnly.value || isSaved(row.id)) &&
          (!quality.value || quality.value === row.quality) &&
          (!term || searchKey(row.name).includes(term))
      )
      .sort((a, b) => {
        const byDebut = a.runs[0]!.begin - b.runs[0]!.begin || a.id - b.id
        const bySeen = a.days - b.days || b.latest.localeCompare(a.latest)
        switch (sort.value) {
          case 'oldest':
            return byDebut
          case 'recently_available':
            return bySeen || -byDebut
          case 'longest_wait':
            return -bySeen || byDebut
          default:
            return -byDebut
        }
      })
  })
  const allExpanded = computed(() =>
    rows.value.every((row) => expanded.has(row.id))
  )
  const toggleAllLabel = computed(() =>
    t(allExpanded.value ? 'timeline.collapse_all' : 'timeline.expand_all')
  )
  function toggleAll() {
    const collapse = allExpanded.value
    for (const { id } of rows.value) {
      if (collapse) expanded.delete(id)
      else expanded.add(id)
    }
  }
  useSeoMeta({
    title: () =>
      `${t('navigation.timeline')} - ${t('meta.game_title')} - ${t('navigation.title')}`,
    description: () => t('meta.description.timeline'),
    ogTitle: () =>
      `${t('navigation.timeline')} - ${t('meta.game_title')} - ${t('navigation.title')}`,
    ogDescription: () => t('meta.description.timeline'),
    twitterTitle: () =>
      `${t('navigation.timeline')} - ${t('meta.game_title')} - ${t('navigation.title')}`,
    twitterDescription: () => t('meta.description.timeline'),
  })
</script>
<style scoped>
  .timeline {
    --name-column: clamp(13.5rem, 23.5vw, 15rem);
    background: var(--surface);
  }
  /* Chinese banner names are short enough to fit the narrow column. */
  .timeline:lang(zh) {
    --name-column: 13.5rem;
  }
  .date-control {
    grid-template-columns: 17em minmax(0, 1fr);
  }
  /* Start the slider where the chart starts. */
  @media (min-width: 768px) {
    .date-control {
      grid-template-columns: calc(var(--name-column) - 0.75rem) minmax(0, 1fr);
    }
  }
  @media (max-width: 370px) {
    .date-control {
      grid-template-columns: minmax(0, 1fr);
      text-align: center;
    }
  }
  .pan-range {
    container-type: inline-size;
  }
  /* The handle covers the visible share of the whole timeline. */
  .pan-slider {
    --thumb: max(24px, calc(var(--visible) * 100cqw));
    appearance: none;
    background: linear-gradient(
        color-mix(in srgb, currentColor 18%, transparent) 0 0
      )
      center / 100% 4px no-repeat;
    accent-color: #ef476c;
  }
  .pan-slider::-webkit-slider-thumb {
    appearance: none;
    width: var(--thumb);
    height: 10px;
    background: #ef476c;
    border-radius: 8px;
  }
  .pan-slider::-moz-range-thumb {
    width: var(--thumb);
    height: 10px;
    background: #ef476c;
    border: 0;
    border-radius: 8px;
  }
  .timeline,
  .timeline .sticky {
    border-color: color-mix(in srgb, currentColor 12%, transparent);
  }
  .entry + .entry {
    border-top-width: 1px;
    border-color: color-mix(in srgb, currentColor 8%, transparent);
  }
  .wish :deep(button) {
    width: 40px;
    height: 40px;
    scroll-margin-top: 9rem;
  }
  .entry :deep(:is(button, a)) {
    scroll-margin-top: 9rem;
  }
  .selected {
    --highlight: 8%;
  }
  .details {
    border-top: 1px solid color-mix(in srgb, currentColor 8%, transparent);
    background: var(--row-surface);
    grid-template-rows: 1fr;
  }
  .expand-enter-active,
  .expand-leave-active {
    transition:
      grid-template-rows 240ms ease-out,
      opacity 240ms ease-out;
  }
  .expand-enter-from,
  .expand-leave-to {
    grid-template-rows: 0fr;
    opacity: 0;
  }
  @media (prefers-reduced-motion: reduce) {
    .expand-enter-active,
    .expand-leave-active {
      transition: none;
    }
  }
  @media (hover: hover) {
    .entry:hover {
      --highlight: 8%;
    }
  }
  .entry {
    /* Rows outside the viewport skip style, layout and paint. */
    content-visibility: auto;
    contain-intrinsic-block-size: auto 73px;
    --row-surface: color-mix(
      in srgb,
      #ff4771 var(--highlight, 0%),
      var(--surface)
    );
    background: color-mix(in srgb, #ff4771 var(--highlight, 0%), transparent);
  }
  .layout {
    display: grid;
    grid-template-columns: var(--name-column) minmax(0, 1fr) 7rem;
    align-items: center;
    padding: 0 0.75rem;
  }
  .tick {
    transform: translateX(-50%);
  }
  .track {
    position: relative;
    overflow: clip;
    min-width: 0;
    display: flex;
    align-items: center;
    height: 100%;
    isolation: isolate;
  }
  .zoomed :is(.axis .scale, .track) {
    touch-action: pan-y pinch-zoom;
    cursor: grab;
    user-select: none;
  }
  .zoomed :is(.axis .scale, .track):active {
    cursor: grabbing;
  }
  .guide {
    position: absolute;
    inset-block: 0;
    width: 1px;
    background: currentColor;
    opacity: 0.08;
  }
  .gold {
    --tone: #ed990e;
  }
  .blue {
    --tone: #169ed6;
  }
  /* Marks shared by the legend, the chart and the run details. */
  .timeline :deep(:is(.period, .key)) {
    background-color: var(--tone, #8986ac);
    border-radius: 4px;
  }
  .timeline :deep(.key) {
    width: 15px;
    height: 11px;
  }
  .timeline :deep(.rerun) {
    background-image: repeating-linear-gradient(
      125deg,
      transparent 0 3px,
      #ffffff88 3px 5px
    );
  }
  @media (max-width: 360px) {
    .toolbar :deep(.n-button-group:first-child > button) {
      padding-inline: 5px;
      font-size: 12px;
    }
  }
  @media (max-width: 419px) {
    .browse :deep(.n-button__icon) {
      margin: 0;
    }
    .browse :deep(.n-button__content) {
      display: none;
    }
  }
  @media (max-width: 767px) {
    .layout {
      grid-template-columns: minmax(0, 1fr) auto;
      padding: 0 0.625rem;
    }
    .layout > span:last-child {
      margin-right: 2rem;
    }
    .entry {
      contain-intrinsic-block-size: auto 98px;
    }
    .axis {
      display: block;
    }
    .guides {
      display: none;
    }
    .track {
      grid-area: 2/1/3/-1;
      height: 22px;
      margin-bottom: 0.75rem;
    }
    .closeup .track {
      height: 40px;
    }
    .closeup .track:before {
      transform: translateY(-9px);
    }
    .track:before {
      content: '';
      width: 100%;
      height: 2px;
      background: color-mix(in srgb, currentColor 10%, transparent);
    }
  }
</style>
