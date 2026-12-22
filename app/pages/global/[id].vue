<template>
  <div
    ref="pageRef"
    class="mx-auto max-w-7xl space-y-2 sm:space-y-4"
  >
    <template v-if="banner && (status === 'idle' || status === 'pending')">
      <h1 class="sr-only">
        {{ bannerName }} {{ t('global.banner_stats.title') }}
      </h1>
      <n-card
        size="small"
        class="rounded-xl"
        content-class="p-2 sm:p-4"
      >
        <div
          class="flex flex-col gap-3 md:grid md:grid-cols-[minmax(0,1fr)_18rem] md:items-center lg:grid-cols-[minmax(0,1fr)_20rem_18rem] xl:grid-cols-[minmax(0,1fr)_28rem_20rem]"
        >
          <div class="flex min-w-0 items-center gap-2">
            <n-skeleton class="h-9 w-18 rounded-md sm:h-12 sm:w-24" />
            <div class="space-y-2">
              <n-skeleton
                height="20px"
                width="180px"
              />
              <n-skeleton
                height="16px"
                width="100px"
              />
            </div>
          </div>
          <div
            class="flex justify-end md:col-start-2 md:row-start-1 lg:col-start-3"
          >
            <n-skeleton
              height="28px"
              class="w-full md:w-72"
            />
          </div>
          <div
            class="md:col-span-2 md:row-start-2 lg:col-span-1 lg:col-start-2 lg:row-start-1"
          >
            <n-skeleton
              height="12px"
              class="rounded-full"
            />
            <div class="mt-1.5 grid grid-cols-4 gap-1">
              <n-skeleton
                v-for="i in 4"
                :key="i"
                height="36px"
                class="rounded-md"
              />
            </div>
          </div>
        </div>
      </n-card>
      <n-card
        size="small"
        class="rounded-xl"
        content-class="p-2 sm:p-4"
      >
        <div class="grid grid-cols-2 gap-2 md:grid-cols-6">
          <n-card
            v-for="i in 6"
            :key="i"
            size="small"
            class="rounded-lg text-center"
          >
            <n-skeleton
              height="20px"
              width="80%"
              class="mx-auto mb-2"
            />
            <n-skeleton
              height="24px"
              width="60%"
              class="mx-auto"
            />
          </n-card>
        </div>
      </n-card>
      <n-card
        v-for="i in 2"
        :key="`chart-skeleton-${i}`"
        size="small"
        class="rounded-xl"
        content-class="p-2 sm:p-4"
      >
        <n-card
          size="small"
          content-class="p-3 sm:p-4"
        >
          <div
            class="flex flex-col gap-3"
            :class="
              i === 1
                ? 'h-80'
                : 'h-[var(--item-distribution-height)] sm:h-[280px]'
            "
            :style="
              i === 2
                ? {
                    '--item-distribution-height':
                      itemDistributionSkeletonHeight,
                  }
                : undefined
            "
          >
            <div
              class="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
            >
              <n-skeleton
                height="24px"
                width="220px"
                class="col-span-2 row-start-1 mx-auto max-w-full lg:col-span-1 lg:col-start-2"
              />
              <n-skeleton
                :height="i === 1 ? '32px' : '16px'"
                :width="i === 1 ? '96px' : '16px'"
                class="col-start-1 row-start-2 lg:row-start-1"
              />
              <div
                class="col-start-2 row-start-2 flex items-center justify-end gap-2 lg:col-start-3 lg:row-start-1"
              >
                <n-skeleton
                  height="32px"
                  class="min-w-0 flex-1 lg:max-w-56"
                />
                <n-skeleton
                  height="16px"
                  width="16px"
                />
              </div>
            </div>
            <n-skeleton class="min-h-0 flex-1" />
          </div>
        </n-card>
      </n-card>
    </template>

    <n-result
      v-else-if="!banner"
      status="404"
      :title="t('banner.not_found')"
      :description="t('error.404')"
    >
      <h1 class="sr-only">{{ t('banner.not_found') }}</h1>
      <template #footer>
        <n-button
          type="primary"
          @click="navigateTo(localePath('/global'))"
        >
          {{ t('navigation.global') }}
        </n-button>
      </template>
    </n-result>

    <template v-else>
      <n-card
        v-show="!maximizedChart"
        size="small"
        class="rounded-xl"
        content-class="p-2 sm:p-4"
      >
        <div
          class="flex flex-col gap-3 md:grid md:grid-cols-[minmax(0,1fr)_18rem] md:items-center lg:grid-cols-[minmax(0,1fr)_20rem_18rem] xl:grid-cols-[minmax(0,1fr)_28rem_20rem]"
        >
          <BannerNavigation
            :previous="
              prevBanner
                ? createGlobalStatsPath(prevBanner.bannerId)
                : undefined
            "
            :next="
              nextBanner
                ? createGlobalStatsPath(nextBanner.bannerId)
                : undefined
            "
          >
            <NuxtLinkLocale
              :to="getBannerDetailPath(banner.bannerId)"
              :title="t('navigation.banner_detail')"
              class="flex min-w-0 items-center justify-center gap-2 rounded-md text-left no-underline transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-rose-500"
            >
              <NuxtImg
                :src="getImageSrc('bannerThumb', banner.bannerId)"
                alt=""
                class="h-9 w-18 shrink-0 rounded-md object-cover sm:h-12 sm:w-24"
                preset="bannerThumb"
                fit="cover"
                sizes="100px"
              />
              <h1 class="min-w-0">
                <n-gradient-text
                  class="block text-base font-medium wrap-break-word whitespace-normal! sm:text-lg"
                  :type="banner.bannerType === 2 ? 'warning' : 'info'"
                >
                  {{ bannerName }}
                </n-gradient-text>
                <span
                  class="block text-sm font-normal text-slate-500 dark:text-slate-300"
                >
                  {{ t('global.banner_stats.title') }}
                </span>
              </h1>
            </NuxtLinkLocale>
          </BannerNavigation>

          <div
            class="flex min-w-0 items-center gap-2 md:col-start-2 md:row-start-1 lg:col-start-3"
          >
            <n-tooltip trigger="hover">
              <template #trigger>
                <NuxtLinkLocale
                  to="/global"
                  class="flex size-11 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-rose-500 sm:size-8 dark:text-slate-300 dark:hover:bg-white/10"
                  :aria-label="t('navigation.global')"
                >
                  <n-icon :size="16"><Globe /></n-icon>
                </NuxtLinkLocale>
              </template>
              {{ t('navigation.global') }}
            </n-tooltip>
            <n-tree-select
              v-if="scopeTreeOptions.length > 0"
              v-model:value="selectedScopeValue"
              v-model:expanded-keys="expandedScopeKeys"
              :consistent-menu-width="false"
              :options="scopeTreeOptions"
              :override-default-node-click-behavior="overrideScopeNodeClick"
              :render-label="renderScopeLabel"
              filterable
              :indent="16"
              size="small"
              class="min-w-0 flex-1"
              @update:show="handleScopeDropdownShow"
              @update:value="handleScopeSelect"
            />
          </div>

          <div
            v-if="completionLevelStats.length"
            class="w-full md:col-span-2 md:row-start-2 lg:col-span-1 lg:col-start-2 lg:row-start-1"
          >
            <div
              class="flex h-3 overflow-hidden rounded-full bg-gray-200/70 dark:bg-gray-700/70"
            >
              <div
                v-for="level in completionLevelStats"
                :key="level.key"
                class="transition-[filter,opacity] duration-200"
                :class="[
                  hoveredCompletionLevel !== null &&
                  level.index >= hoveredCompletionLevel
                    ? completionLevelStats[hoveredCompletionLevel]?.barClass
                    : level.barClass,
                  hoveredCompletionLevel !== null &&
                  level.index < hoveredCompletionLevel
                    ? 'opacity-5 contrast-50 grayscale'
                    : '',
                ]"
                :style="{ width: level.width }"
              />
            </div>
            <div
              class="mt-1.5 grid gap-1"
              :style="{
                gridTemplateColumns: `repeat(${completionLevelStats.length}, minmax(0, 1fr))`,
              }"
            >
              <div
                v-for="level in completionLevelStats"
                :key="level.key"
                tabindex="0"
                :aria-label="`${level.label}: ${level.value.toLocaleString(intlLocale)} (${formatPercent(level.percentage)})`"
                class="rounded-md border px-1 py-0.5 text-center transition-shadow outline-none focus-visible:ring-2 focus-visible:ring-current"
                :class="level.cardClass"
                @mouseenter="hoveredCompletionLevel = level.index"
                @mouseleave="hoveredCompletionLevel = null"
                @focus="hoveredCompletionLevel = level.index"
                @blur="hoveredCompletionLevel = null"
              >
                <div
                  class="truncate text-[10px] font-semibold tracking-wide uppercase"
                  :class="level.textClass"
                >
                  {{ level.label }}
                </div>
                <div
                  class="text-xs font-semibold tabular-nums"
                  :class="level.textClass"
                >
                  {{
                    hoveredCompletionLevel === level.index
                      ? `${level.value.toLocaleString(intlLocale)} (${formatPercent(level.percentage)})`
                      : level.value.toLocaleString(intlLocale)
                  }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </n-card>

      <n-card
        v-if="hasAnyStats"
        v-show="!maximizedChart"
        size="small"
        class="rounded-xl"
        content-class="p-2 sm:p-4"
      >
        <div class="grid grid-cols-2 gap-2 md:grid-cols-6">
          <n-card
            size="small"
            class="rounded-lg text-center"
          >
            <div class="text-sm text-slate-500 dark:text-slate-400">
              {{ t('common.stats.total_pulls') }}
            </div>
            <div class="mt-1 text-lg font-medium tabular-nums">
              {{
                statsData?.totalPulls
                  ? statsData.totalPulls.toLocaleString(intlLocale)
                  : '-'
              }}
            </div>
          </n-card>
          <n-card
            size="small"
            class="rounded-lg text-center"
          >
            <div class="text-sm text-slate-500 dark:text-slate-400">
              {{ t('global.stats.unique_users') }}
            </div>
            <div class="mt-1 text-lg font-medium tabular-nums">
              {{ statsData?.users.toLocaleString(intlLocale) ?? '-' }}
            </div>
          </n-card>
          <n-card
            size="small"
            class="rounded-lg text-center"
          >
            <div class="text-sm text-slate-500 dark:text-slate-400">
              {{ t('global.banner_stats.completed_stylists') }}
            </div>
            <div class="mt-1 text-lg font-medium tabular-nums">
              {{
                selectedScopeStats?.completedUsers?.toLocaleString(
                  intlLocale
                ) ?? '-'
              }}
            </div>
          </n-card>
          <n-card
            size="small"
            class="rounded-lg text-center"
          >
            <div class="text-sm text-slate-500 dark:text-slate-400">
              {{ t('global.banner_stats.completion_rate') }}
            </div>
            <div class="mt-1 text-lg font-medium tabular-nums">
              {{ formatPercent(displayCompletionRate) }}
            </div>
          </n-card>
          <n-card
            size="small"
            class="rounded-lg text-center"
          >
            <div class="text-sm text-slate-500 dark:text-slate-400">
              {{ t('global.banner_stats.median_completion_pulls') }}
            </div>
            <div class="mt-1 text-lg font-medium tabular-nums">
              {{ medianCompletionPulls || '-' }}
            </div>
          </n-card>
          <n-card
            size="small"
            class="rounded-lg text-center"
          >
            <div class="text-sm text-slate-500 dark:text-slate-400">
              {{ t('global.stats.data_as_of') }}
            </div>
            <div class="mt-1 text-lg font-medium tabular-nums">
              <n-time
                v-if="effectiveDate"
                :time="effectiveDate"
                type="date"
              />
              <span v-else>-</span>
            </div>
          </n-card>
        </div>
      </n-card>

      <n-card
        v-if="error"
        size="small"
        class="rounded-xl"
      >
        <n-result
          status="error"
          :title="t('common.error')"
          :description="t('global.banner_stats.load_failed')"
        />
      </n-card>

      <n-card
        v-else-if="!hasAnyStats"
        size="small"
        class="rounded-xl"
      >
        <n-empty :description="t('global.banner_stats.empty')" />
      </n-card>

      <template v-else>
        <n-card
          v-if="hasPullDistributionCharts"
          v-show="!maximizedChart || maximizedChart === 'pullDistribution'"
          size="small"
          class="rounded-xl"
          :class="{ 'mt-0 mb-0': Boolean(maximizedChart) }"
          content-class="p-2 sm:p-4"
        >
          <n-card
            size="small"
            class="transition-all duration-300"
            content-class="p-3 sm:p-4"
          >
            <div :class="chartHeightClass('pullDistribution')">
              <div
                class="grid grid-cols-[min(6rem,38%)_minmax(0,1fr)] items-center gap-2 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
              >
                <n-select
                  v-model:value="pullInterval"
                  :options="pullIntervalOptions"
                  :consistent-menu-width="false"
                  :aria-label="t('global.banner_stats.group_pulls_by')"
                  size="small"
                  class="col-start-1 row-start-2 max-w-24 min-w-0 lg:row-start-1"
                />
                <h2
                  class="row-start-1 min-w-0 text-center text-base leading-6 font-semibold max-lg:col-span-full lg:col-start-2"
                >
                  {{ selectedPullDistributionOption?.title }}
                </h2>
                <div
                  class="col-start-2 row-start-2 flex min-w-0 items-center justify-end gap-2 lg:col-start-3 lg:row-start-1"
                >
                  <n-select
                    v-if="pullDistributionOptions.length > 1"
                    v-model:value="selectedPullDistributionValue"
                    :consistent-menu-width="false"
                    :options="pullDistributionOptions"
                    :render-label="renderDistributionLabel"
                    :show-checkmark="false"
                    :aria-label="selectedPullDistributionOption?.title"
                    size="small"
                    class="min-w-0 flex-1 lg:max-w-56"
                  />
                  <ChartMaximizeButton
                    chart-id="pullDistribution"
                    :chart-title="selectedPullDistributionOption?.title"
                    :active-chart="maximizedChart ?? undefined"
                    @toggle="toggleMaximize"
                  />
                </div>
              </div>
              <div class="min-h-0 flex-1">
                <StatsChart :option="pullDistributionChartOption" />
              </div>
            </div>
          </n-card>
        </n-card>

        <n-card
          v-if="hasItemDistributionCharts"
          v-show="!maximizedChart || maximizedChart === 'itemDistribution'"
          size="small"
          class="rounded-xl"
          :class="{ 'mt-0 mb-0': Boolean(maximizedChart) }"
          content-class="p-2 sm:p-4"
        >
          <n-card
            size="small"
            class="transition-all duration-300"
            content-class="p-3 sm:p-4"
          >
            <div
              :class="chartHeightClass('itemDistribution')"
              :style="chartHeightStyle('itemDistribution')"
            >
              <div
                class="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
              >
                <h2
                  class="col-span-2 row-start-1 min-w-0 text-center text-base leading-6 font-semibold lg:col-span-1 lg:col-start-2"
                >
                  {{ selectedItemDistributionOption?.title }}
                </h2>
                <div
                  class="col-start-1 row-start-2 flex min-w-0 items-center justify-start gap-2 lg:row-start-1"
                >
                  <DiceAnimation
                    v-if="
                      itemLuckFactor &&
                      selectedItemDistributionOption?.type === 'first'
                    "
                    class="shrink-0"
                    :percentile="itemLuckFactor.percentile"
                    :title="t('global.banner_stats.item_luck')"
                    summary=""
                    :description="t('global.banner_stats.item_luck_tooltip')"
                    :item-ids="itemLuckItemIds"
                  />
                </div>
                <div
                  class="col-start-2 row-start-2 flex min-w-0 items-center justify-end gap-2 lg:col-start-3 lg:row-start-1"
                >
                  <n-select
                    v-if="itemDistributionOptions.length > 1"
                    v-model:value="selectedItemDistributionValue"
                    :consistent-menu-width="false"
                    :options="itemDistributionOptions"
                    :render-label="renderDistributionLabel"
                    :show-checkmark="false"
                    :aria-label="selectedItemDistributionOption?.title"
                    size="small"
                    class="min-w-0 flex-1 lg:max-w-56"
                  />
                  <ChartMaximizeButton
                    chart-id="itemDistribution"
                    :chart-title="selectedItemDistributionOption?.title"
                    :active-chart="maximizedChart ?? undefined"
                    @toggle="toggleMaximize"
                  />
                </div>
              </div>
              <div class="min-h-0 flex-1">
                <StatsChart
                  :option="itemDistributionChartOption"
                  preload-images
                />
              </div>
            </div>
          </n-card>
        </n-card>
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
  import type { SelectOption, TreeSelectOption } from 'naive-ui'
  import { CompressAlt, ExpandAlt, Globe } from '@vicons/fa'
  import { breakpointsTailwind } from '@vueuse/core'
  import { NButton, NIcon } from 'naive-ui'
  import { QualityLabel } from '#components'
  import { BANNER_DATA } from '~~/data/banners'
  import { LATEST_BANNER_ID } from '~~/data/config'

  type GlobalBannerScopePayload = GlobalBannerPayload['scopes'][string]
  type GlobalBannerItemDistribution =
    GlobalBannerScopePayload['firstItemDistribution']
  type GlobalBannerHistogram = GlobalBannerPayload['overallPullDistribution']

  const completionLevelStyles = {
    base: {
      barClass: 'bg-teal-400',
      cardClass:
        'border-teal-200 bg-teal-50 dark:border-teal-800 dark:bg-teal-950',
      textClass: 'text-teal-700 dark:text-teal-300',
    },
    evo1: {
      barClass: 'bg-blue-300',
      cardClass:
        'border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950',
      textClass: 'text-blue-700 dark:text-blue-300',
    },
    evo2: {
      barClass: 'bg-amber-300',
      cardClass:
        'border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950',
      textClass: 'text-amber-700 dark:text-amber-300',
    },
    evo3: {
      barClass: 'bg-rose-300',
      cardClass:
        'border-rose-200 bg-rose-50 dark:border-rose-800 dark:bg-rose-950',
      textClass: 'text-rose-700 dark:text-rose-300',
    },
  } as const

  type ChartId = 'pullDistribution' | 'itemDistribution'
  type PullDistributionType = 'overall' | 'completion'
  type ItemDistributionType = 'first' | 'fifth'

  type DistributionSelectOption<T extends string> = SelectOption & {
    label: string
    title: string
    value: string
    type: T
    scopeKey?: string
  }

  const ChartMaximizeButton = defineComponent({
    props: {
      chartId: {
        type: String,
        required: true,
      },
      activeChart: {
        type: String,
        default: null,
      },
      chartTitle: {
        type: String,
        default: '',
      },
    },
    emits: ['toggle'],
    setup(props, { emit }) {
      const { t } = useI18n()
      return () => {
        const label = t(
          props.activeChart === props.chartId
            ? 'default.accessibility.collapse_chart'
            : 'default.accessibility.expand_chart',
          { chart: props.chartTitle }
        )
        return h(
          NButton,
          {
            quaternary: true,
            circle: true,
            size: 'small',
            class: 'shrink-0',
            title: label,
            'aria-label': label,
            type: props.activeChart === props.chartId ? 'primary' : 'default',
            onClick: () => emit('toggle', props.chartId),
          },
          {
            icon: () =>
              h(
                NIcon,
                { depth: 3 },
                {
                  default: () =>
                    h(
                      props.activeChart === props.chartId
                        ? CompressAlt
                        : ExpandAlt
                    ),
                }
              ),
          }
        )
      }
    },
  })

  const route = useRoute()
  const pageRef = ref<HTMLElement | null>(null)
  const requestEvent = useRequestEvent()
  const { t } = useI18n()
  const { intlLocale } = useNumberFormat()
  const localePath = useLocalePath()
  const { getImageSrc } = imageProvider()
  const nuxtImg = useImage()
  const { isDark } = useTheme()
  const palette = usePalette()
  const themeVars = useThemeVars()
  const breakpoints = useBreakpoints(breakpointsTailwind)
  const pullStore = usePullStore()
  const { processedPulls } = storeToRefs(pullStore)
  const { initFromIndexedDB } = usePullStoreData()

  const routeParam = computed(() =>
    Array.isArray(route.params.id) ? route.params.id[0] : route.params.id
  )
  const bannerId = computed(() => resolveBannerRouteId(routeParam.value))
  const canonicalGlobalStatsPath = computed(() =>
    Number.isFinite(bannerId.value)
      ? localePath(`/global/${getBannerSlug(bannerId.value)}`)
      : ''
  )
  const shouldRedirectToCanonicalSlug = computed(
    () =>
      Number.isFinite(bannerId.value) &&
      (String(routeParam.value ?? '') !== getBannerSlug(bannerId.value) ||
        route.query.scope !== undefined)
  )

  const redirectToCanonicalGlobalStatsSlug = () => {
    if (
      !shouldRedirectToCanonicalSlug.value ||
      !canonicalGlobalStatsPath.value
    ) {
      return
    }

    return navigateTo(
      {
        path: canonicalGlobalStatsPath.value,
      },
      {
        redirectCode: 301,
        replace: true,
      }
    )
  }

  await redirectToCanonicalGlobalStatsSlug()

  const banner = computed(() => BANNER_DATA[bannerId.value] ?? null)

  if (import.meta.server && requestEvent && !banner.value) {
    setResponseStatus(requestEvent, 404)
    applyPageCacheHeaders(requestEvent, 'noStore')
  }

  const bannerName = computed(() =>
    banner.value ? t(`banner.${banner.value.bannerId}.name`) : ''
  )
  const storedSelectedScopeValue = useState<string | null>(
    'global-banner-selected-scope',
    () => null
  )
  const selectedScopeValue = ref<string | null>(null)
  const expandedScopeKeys = ref<string[]>([])
  const selectedPullDistributionValue = ref('')
  const defaultPullInterval = 5
  const pullInterval = ref(defaultPullInterval)
  const selectedItemDistributionValue = ref('')
  const maximizedChart = ref<ChartId | null>(null)
  const hoveredCompletionLevel = ref<number | null>(null)

  const {
    data: bannerPayload,
    status,
    error,
  } = await useAsyncData<GlobalBannerPayload | null>(
    () => `global-banner-detail-${bannerId.value}`,
    () =>
      banner.value
        ? getBannerStats(banner.value.bannerId).then(({ payload }) => payload)
        : Promise.resolve(null),
    {
      default: () => null,
      server: false,
      watch: [bannerId],
    }
  )

  const statsData = computed<GlobalBannerPayload | null>(() => {
    const activeBanner = banner.value
    const payload = bannerPayload.value
    if (!activeBanner || !payload) return null

    return {
      date: payload.date,
      bannerId: payload.bannerId ?? activeBanner.bannerId,
      bannerType: payload.bannerType ?? activeBanner.bannerType,
      users: payload.users,
      totalPulls: payload.totalPulls,
      overallPullDistribution: payload.overallPullDistribution,
      completionLevels: payload.completionLevels,
      scopes: payload.scopes,
    }
  })

  interface BannerScopeOptionEntry {
    value: string
    bannerId: number
    quality: 4 | 5
    outfitId: string
    scopeKey: string
  }

  const createScopeKey = (quality: 4 | 5, outfitId: string) =>
    `${quality}:${outfitId}`
  const createScopeValue = (
    bannerIdValue: number,
    quality: 4 | 5,
    outfitId: string
  ) => `${bannerIdValue}:${createScopeKey(quality, outfitId)}`
  const createGlobalStatsPath = (bannerIdValue: number) =>
    localePath(`/global/${getBannerSlug(bannerIdValue)}`)
  const statsBannerIds = computed(() =>
    Object.values(BANNER_DATA)
      .filter(
        (bannerData) =>
          bannerData?.bannerId &&
          bannerData.bannerType !== 1 &&
          bannerData.bannerId <= LATEST_BANNER_ID
      )
      .map((bannerData) => bannerData.bannerId)
      .sort((left, right) => left - right)
  )
  const currentBannerIndex = computed(() =>
    statsBannerIds.value.indexOf(bannerId.value)
  )
  const prevBannerId = computed(() => {
    const index = currentBannerIndex.value
    return index > 0 ? statsBannerIds.value[index - 1] : null
  })
  const nextBannerId = computed(() => {
    const index = currentBannerIndex.value
    return index >= 0 && index < statsBannerIds.value.length - 1
      ? statsBannerIds.value[index + 1]
      : null
  })
  const prevBanner = computed(() =>
    prevBannerId.value ? BANNER_DATA[prevBannerId.value] : null
  )
  const nextBanner = computed(() =>
    nextBannerId.value ? BANNER_DATA[nextBannerId.value] : null
  )

  const allScopeEntries = computed<BannerScopeOptionEntry[]>(() => {
    const entries: BannerScopeOptionEntry[] = []

    Object.values(BANNER_DATA).forEach((bannerData) => {
      if (
        !bannerData?.bannerId ||
        bannerData.bannerType === 1 ||
        bannerData.bannerId > LATEST_BANNER_ID
      ) {
        return
      }

      const addEntry = (quality: 4 | 5, outfitId: string) => {
        entries.push({
          value: createScopeValue(bannerData.bannerId, quality, outfitId),
          bannerId: bannerData.bannerId,
          quality,
          outfitId,
          scopeKey: createScopeKey(quality, outfitId),
        })
      }

      bannerData.outfit5StarId.forEach((outfitId: string) =>
        addEntry(5, outfitId)
      )
      bannerData.outfit4StarId.forEach((outfitId: string) =>
        addEntry(4, outfitId)
      )
    })

    return entries.sort(
      (left, right) =>
        right.bannerId - left.bannerId ||
        right.quality - left.quality ||
        left.outfitId.localeCompare(right.outfitId)
    )
  })

  const scopeEntryByValue = computed(
    () => new Map(allScopeEntries.value.map((entry) => [entry.value, entry]))
  )
  const currentBannerScopeEntries = computed(() =>
    allScopeEntries.value.filter((entry) => entry.bannerId === bannerId.value)
  )
  const defaultScopeEntry = computed(() => {
    const availableScopes = statsData.value?.scopes ?? {}

    return (
      currentBannerScopeEntries.value.find((entry) =>
        Boolean(availableScopes[entry.scopeKey])
      ) ??
      currentBannerScopeEntries.value[0] ??
      null
    )
  })

  const scopeTreeOptions = computed<TreeSelectOption[]>(() =>
    Object.values(BANNER_DATA)
      .filter(
        (bannerData) =>
          bannerData?.bannerId &&
          bannerData.bannerType !== 1 &&
          bannerData.bannerId <= LATEST_BANNER_ID
      )
      .sort((left, right) => right.bannerId - left.bannerId)
      .map((bannerData) => {
        const children = allScopeEntries.value
          .filter((entry) => entry.bannerId === bannerData.bannerId)
          .map((entry) => ({
            ...createScopeLabels(entry),
            value: entry.value,
            key: entry.value,
          }))

        return {
          label: t(`banner.${bannerData.bannerId}.name`),
          value: `banner_${bannerData.bannerId}`,
          key: `banner_${bannerData.bannerId}`,
          children,
        }
      })
      .filter((option) => option.children.length > 0)
  )

  const overrideScopeNodeClick = (info: { option: TreeSelectOption }) =>
    info.option.children ? 'toggleExpand' : 'default'

  const renderScopeLabel = ({ option }: { option: TreeSelectOption }) =>
    option.children
      ? h('span', option.label)
      : renderRarityOption(option, '-ml-4')

  const handleScopeDropdownShow = (show: boolean) => {
    if (!show) {
      expandedScopeKeys.value = []
    }
  }

  const handleScopeSelect = (value: string | number | null) => {
    if (typeof value !== 'string') return

    const entry = scopeEntryByValue.value.get(value)
    if (!entry) return

    selectedScopeValue.value = value
    storedSelectedScopeValue.value = value

    if (entry.bannerId === bannerId.value) return

    navigateTo({
      path: createGlobalStatsPath(entry.bannerId),
    })
  }

  watch(
    [currentBannerScopeEntries, defaultScopeEntry, scopeEntryByValue],
    () => {
      const selectedEntry = selectedScopeValue.value
        ? scopeEntryByValue.value.get(selectedScopeValue.value)
        : null
      if (selectedEntry?.bannerId === bannerId.value) {
        storedSelectedScopeValue.value = selectedEntry.value
        return
      }

      const storedEntry = storedSelectedScopeValue.value
        ? scopeEntryByValue.value.get(storedSelectedScopeValue.value)
        : null
      selectedScopeValue.value =
        storedEntry?.bannerId === bannerId.value
          ? storedEntry.value
          : (defaultScopeEntry.value?.value ?? null)
    },
    { immediate: true }
  )

  watch(bannerId, () => {
    pullInterval.value = defaultPullInterval
    selectedPullDistributionValue.value = ''
    selectedItemDistributionValue.value = ''
  })

  const selectedScopeStats = computed(() => {
    const scopes = statsData.value?.scopes ?? {}
    const selectedEntry = selectedScopeValue.value
      ? scopeEntryByValue.value.get(selectedScopeValue.value)
      : null
    const selectedScopeKeyValue =
      selectedEntry?.bannerId === bannerId.value
        ? selectedEntry.scopeKey
        : defaultScopeEntry.value?.scopeKey

    return selectedScopeKeyValue
      ? (scopes[selectedScopeKeyValue] ?? Object.values(scopes)[0])
      : Object.values(scopes)[0]
  })

  const completionLevelStats = computed(() => {
    const stats = statsData.value
    const levels = stats?.completionLevels
    if (!stats || !levels || levels.base <= 0) return []

    const keys =
      stats.bannerType === 2
        ? (['base', 'evo1', 'evo2', 'evo3'] as const)
        : (['base', 'evo3'] as const)

    return keys.map((sourceKey, index) => {
      const key = sourceKey === 'evo3' && keys.length === 2 ? 'evo1' : sourceKey
      const value = levels[sourceKey]
      const nextKey = keys[index + 1]
      const nextValue = nextKey ? levels[nextKey] : 0

      return {
        key,
        index,
        label: t(`banner.outfit.level.${index + 1}`),
        value,
        percentage: value / levels.base,
        width: `${(Math.max(0, value - nextValue) / levels.base) * 100}%`,
        ...completionLevelStyles[key],
      }
    })
  })

  const effectiveDate = computed(() =>
    statsData.value?.date ? new Date(statsData.value.date) : null
  )

  const isMobile = computed(() => !breakpoints.greater('sm').value)
  const chartTooltipExtraCssText = computed(
    () => `box-shadow: ${themeVars.value.boxShadow2}; border-radius: 8px;`
  )
  const hasHistogramData = (histogram?: GlobalBannerHistogram) =>
    Object.keys(histogram ?? {}).length > 0

  const hasDistributionData = (distribution?: GlobalBannerItemDistribution) =>
    (distribution?.length ?? 0) > 0

  const hasOverallPullDistribution = computed(() =>
    hasHistogramData(statsData.value?.overallPullDistribution)
  )
  const hasCompletionPullDistribution = computed(() =>
    hasHistogramData(selectedScopeStats.value?.completionPullDistribution)
  )
  const currentScopeStatsEntries = computed(() =>
    currentBannerScopeEntries.value
      .map((entry) => ({
        entry,
        stats: statsData.value?.scopes[entry.scopeKey],
      }))
      .filter((row) => Boolean(row.stats))
  )
  const createScopeLabels = (
    entry: BannerScopeOptionEntry,
    statLabel?: string
  ) => {
    const displayQuality = getDisplayQuality(entry.quality, entry.outfitId)
    const outfitName = t(`outfit.${entry.outfitId}.name`, entry.outfitId)
    const displayLabel = statLabel ? `${outfitName} - ${statLabel}` : outfitName
    return {
      label: `${formatQualityLabel(displayQuality, t)} ${displayLabel}`,
      displayQuality,
      displayLabel,
    }
  }
  const renderRarityOption = (
    option: SelectOption | TreeSelectOption,
    className?: string
  ) => {
    const { displayLabel, displayQuality, label } = option
    if (
      typeof displayLabel !== 'string' ||
      typeof displayQuality !== 'number'
    ) {
      return typeof label === 'string' ? label : null
    }

    return h(
      'span',
      {
        class: [
          'inline-flex max-w-full min-w-0 items-center gap-1.5 align-middle',
          className,
        ],
      },
      [
        h(QualityLabel, { quality: displayQuality, class: 'shrink-0' }),
        h('span', { class: 'truncate' }, displayLabel),
      ]
    )
  }
  const renderDistributionLabel = (option: SelectOption) =>
    renderRarityOption(option)

  const pullDistributionOptions = computed<
    DistributionSelectOption<PullDistributionType>[]
  >(() => {
    const options: DistributionSelectOption<PullDistributionType>[] = []

    currentScopeStatsEntries.value.forEach(({ entry, stats }) => {
      if (!hasHistogramData(stats?.completionPullDistribution)) return

      options.push({
        ...createScopeLabels(
          entry,
          t('global.banner_stats.option_completed_set')
        ),
        title: t('global.banner_stats.completion_pull_distribution'),
        value: `completion:${entry.scopeKey}`,
        type: 'completion',
        scopeKey: entry.scopeKey,
      })
    })

    if (hasOverallPullDistribution.value) {
      options.push({
        label: t('common.all'),
        title: t('global.banner_stats.overall_pull_distribution'),
        value: 'overall',
        type: 'overall',
      })
    }

    return options
  })
  const itemDistributionOptions = computed<
    DistributionSelectOption<ItemDistributionType>[]
  >(() => {
    const options: DistributionSelectOption<ItemDistributionType>[] = []

    currentScopeStatsEntries.value.forEach(({ entry, stats }) => {
      if (hasDistributionData(stats?.firstItemDistribution)) {
        options.push({
          ...createScopeLabels(
            entry,
            t('global.banner_stats.option_first_item')
          ),
          title: t('global.charts.first_item_distribution'),
          value: `first:${entry.scopeKey}`,
          type: 'first',
          scopeKey: entry.scopeKey,
        })
      }

      if (hasDistributionData(stats?.fifthItemDistribution)) {
        options.push({
          ...createScopeLabels(
            entry,
            t('global.banner_stats.option_fifth_item')
          ),
          title: t('global.banner_stats.fifth_item_distribution'),
          value: `fifth:${entry.scopeKey}`,
          type: 'fifth',
          scopeKey: entry.scopeKey,
        })
      }
    })

    return options
  })
  const selectedPullDistributionOption = computed(
    () =>
      pullDistributionOptions.value.find(
        (option) => option.value === selectedPullDistributionValue.value
      ) ?? pullDistributionOptions.value[0]
  )
  const selectedItemDistributionOption = computed(
    () =>
      itemDistributionOptions.value.find(
        (option) => option.value === selectedItemDistributionValue.value
      ) ?? itemDistributionOptions.value[0]
  )
  const hasPullDistributionCharts = computed(
    () => pullDistributionOptions.value.length > 0
  )
  const hasItemDistributionCharts = computed(
    () => itemDistributionOptions.value.length > 0
  )
  const hasGlobalStatsEnabled = computed(
    () => bannerId.value <= LATEST_BANNER_ID
  )
  const hasAnyStats = computed(
    () =>
      hasGlobalStatsEnabled.value &&
      (hasPullDistributionCharts.value || hasItemDistributionCharts.value)
  )

  watch(
    pullDistributionOptions,
    (options) => {
      if (
        !options.some(
          (option) => option.value === selectedPullDistributionValue.value
        )
      ) {
        selectedPullDistributionValue.value = options[0]?.value ?? ''
      }
    },
    { immediate: true }
  )

  watch(
    itemDistributionOptions,
    (options) => {
      if (
        !options.some(
          (option) => option.value === selectedItemDistributionValue.value
        )
      ) {
        selectedItemDistributionValue.value = options[0]?.value ?? ''
      }
    },
    { immediate: true }
  )

  watch(
    [selectedScopeValue, pullDistributionOptions, itemDistributionOptions],
    ([scopeValue, pullOptions, itemOptions]) => {
      const entry = scopeValue
        ? scopeEntryByValue.value.get(scopeValue)
        : undefined
      if (entry?.bannerId !== bannerId.value) return

      const pullOption = pullOptions.find(
        (option) => option.scopeKey === entry.scopeKey
      )
      if (pullOption) selectedPullDistributionValue.value = pullOption.value

      const itemOption =
        itemOptions.find(
          (option) =>
            option.scopeKey === entry.scopeKey &&
            option.type === selectedItemDistributionOption.value?.type
        ) ?? itemOptions.find((option) => option.scopeKey === entry.scopeKey)
      if (itemOption) selectedItemDistributionValue.value = itemOption.value
    },
    { immediate: true }
  )

  const getChartTextStyle = () => ({
    fontFamily:
      "'Outfit', ui-sans-serif, system-ui, sans-serif, 'Noto Color Emoji', 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol'",
    color: isDark.value ? palette.textDark : palette.textLight,
  })

  const selectedItemDistributionCount = computed(
    () => selectedItemDistribution.value.length
  )
  const itemDistributionChartHeight = computed(
    () => `${Math.max(320, selectedItemDistributionCount.value * 48 + 96)}px`
  )
  const itemDistributionSkeletonHeight = computed(() => {
    const outfitId =
      banner.value?.outfit5StarId?.[0] ?? banner.value?.outfit4StarId?.[0]
    const itemCount = outfitId
      ? (getOutfitData(outfitId)?.items.length ?? 0)
      : 0
    return `${Math.max(320, itemCount * 48 + 96)}px`
  })

  const chartHeightClass = (chartId: ChartId) => ({
    'relative flex flex-col gap-3': true,
    'h-[calc(100vh-156px)] sm:h-[calc(100vh-172px)]':
      maximizedChart.value === chartId,
    'h-80': maximizedChart.value !== chartId && chartId === 'pullDistribution',
    'h-[var(--item-distribution-height)] sm:h-[280px]':
      maximizedChart.value !== chartId && chartId === 'itemDistribution',
  })
  const chartHeightStyle = (chartId: ChartId) =>
    maximizedChart.value !== chartId && chartId === 'itemDistribution'
      ? { '--item-distribution-height': itemDistributionChartHeight.value }
      : undefined

  const toggleMaximize = (chartId: ChartId) => {
    maximizedChart.value = maximizedChart.value === chartId ? null : chartId
  }

  let scrollBeforeMaximize = 0
  let scrollOverflowBeforeMaximize = ''
  let maximizedScrollElement: HTMLElement | null = null
  watch(maximizedChart, async (activeChart, previousChart) => {
    if (!import.meta.client) return

    const scrollElement = pageRef.value?.closest<HTMLElement>(
      '.app-layout-native-scrollbar'
    )
    if (!scrollElement) return
    if (activeChart && !previousChart) {
      scrollBeforeMaximize = scrollElement.scrollTop
      scrollOverflowBeforeMaximize = scrollElement.style.overflow
      maximizedScrollElement = scrollElement
    }
    scrollElement.style.overflow = activeChart
      ? 'hidden'
      : scrollOverflowBeforeMaximize
    await nextTick()
    if (maximizedChart.value !== activeChart) return
    scrollElement.scrollTo({
      top: activeChart ? 0 : scrollBeforeMaximize,
      behavior: 'instant',
    })
    if (!activeChart) maximizedScrollElement = null
  })

  onBeforeUnmount(() => {
    if (maximizedScrollElement)
      maximizedScrollElement.style.overflow = scrollOverflowBeforeMaximize
  })

  const formatPercent = (value?: number) => {
    if (typeof value !== 'number') return '-'
    return `${(value * 100).toFixed(1)}%`
  }

  const medianFromHistogram = (histogram?: GlobalBannerHistogram) => {
    const entries = Object.entries(histogram ?? {})
      .map(([key, count]) => [Number.parseInt(key, 10), count] as const)
      .filter(([key, count]) => Number.isFinite(key) && count > 0)
      .sort(([left], [right]) => left - right)

    const total = entries.reduce((sum, [, count]) => sum + count, 0)
    if (total === 0) return 0

    const midpoint = Math.ceil(total / 2)
    let running = 0
    for (const [key, count] of entries) {
      running += count
      if (running >= midpoint) return key
    }

    return 0
  }

  const medianCompletionPulls = computed(() =>
    medianFromHistogram(selectedScopeStats.value?.completionPullDistribution)
  )
  const displayCompletionRate = computed(() =>
    hasCompletionPullDistribution.value
      ? selectedScopeStats.value?.completionRate
      : undefined
  )
  const userBannerPulls = computed(() => processedPulls.value[bannerId.value])
  const selectedItemScopeStats = computed(() => {
    const selectedOption = selectedItemDistributionOption.value
    if (!selectedOption?.scopeKey) return null

    return statsData.value?.scopes[selectedOption.scopeKey] ?? null
  })
  const selectedItemDistribution = computed(
    () =>
      (selectedItemDistributionOption.value?.type === 'fifth'
        ? selectedItemScopeStats.value?.fifthItemDistribution
        : selectedItemScopeStats.value?.firstItemDistribution) ?? []
  )
  const userFirstItemsForSelectedScope = computed(() => {
    const scopeStats = selectedItemScopeStats.value
    const currentPulls = userBannerPulls.value
    if (!scopeStats || !currentPulls) return []

    return currentPulls.pulls
      .filter(
        (pull) =>
          pull.count === 1 &&
          pull.quality === scopeStats.quality &&
          pull.outfitId === scopeStats.outfitId &&
          pull.pullIndex > 0
      )
      .sort((left, right) => left.pullIndex - right.pullIndex)
      .map((pull) => pull.itemId)
  })
  const selectedOutfitItemIds = computed(() => {
    const outfitId = selectedItemScopeStats.value?.outfitId
    return outfitId ? (getOutfitData(outfitId)?.items ?? []) : []
  })
  const itemLuckFactor = computed(() => {
    if (selectedItemDistributionOption.value?.type !== 'first') return null

    const scopeStats = selectedItemScopeStats.value
    if (!scopeStats) return null

    return calculateItemLuckFactor({
      userFirstItems: userFirstItemsForSelectedScope.value,
      outfitItemIds: selectedOutfitItemIds.value,
      firstItemDistribution: scopeStats.firstItemDistribution,
    })
  })
  const itemLuckItemIds = computed(() =>
    itemLuckFactor.value
      ? userFirstItemsForSelectedScope.value.slice(
          0,
          itemLuckFactor.value.usedItemCount
        )
      : []
  )
  const userPullMarkerValue = computed(() => {
    const selectedOption = selectedPullDistributionOption.value
    const currentPulls = userBannerPulls.value
    if (!selectedOption || !currentPulls?.stats.totalPulls) return null

    if (selectedOption.type === 'overall') return currentPulls.stats.totalPulls

    const scopeStats = selectedOption.scopeKey
      ? statsData.value?.scopes[selectedOption.scopeKey]
      : undefined
    if (!scopeStats) return null

    const piecePullIndices = currentPulls.pulls
      .filter(
        (pull) =>
          pull.count > 0 &&
          pull.quality === scopeStats.quality &&
          pull.outfitId === scopeStats.outfitId &&
          pull.pullIndex > 0
      )
      .map((pull) => pull.pullIndex)

    if (isStarCrownOutfit(scopeStats.outfitId)) {
      return getStarCrownCompletionPull(
        scopeStats.outfitId,
        scopeStats.itemCount,
        currentPulls.stats.totalPulls,
        piecePullIndices
      )
    }

    return (
      piecePullIndices.sort((left, right) => left - right)[
        scopeStats.itemCount - 1
      ] ?? currentPulls.stats.totalPulls
    )
  })

  type PullDistributionBin = {
    start: number
    end: number
    count: number
  }

  const createPullDistributionBins = (
    histogram: GlobalBannerHistogram | undefined,
    binSize: number
  ) => {
    const entries = Object.entries(histogram ?? {})
      .map(([key, count]) => [Number(key), count] as const)
      .filter(
        ([key, count]) =>
          Number.isInteger(key) &&
          key >= 0 &&
          Number.isFinite(count) &&
          count > 0
      )
      .sort(([left], [right]) => left - right)
    const firstEntry = entries[0]
    const lastEntry = entries[entries.length - 1]
    if (!firstEntry || !lastEntry) return { bins: [], binSize, total: 0 }

    const total = entries.reduce((sum, [, count]) => sum + count, 0)
    if (binSize === 1) {
      return {
        bins: entries.map(([pulls, count]) => ({
          start: pulls,
          end: pulls,
          count,
        })),
        binSize,
        total,
      }
    }

    const counts = new Map<number, number>()
    for (const [pulls, count] of entries) {
      const start =
        pulls === 0 ? 0 : Math.floor((pulls - 1) / binSize) * binSize + 1
      counts.set(start, (counts.get(start) ?? 0) + count)
    }
    const bins: PullDistributionBin[] = []
    const zeroCount = counts.get(0)
    if (zeroCount) bins.push({ start: 0, end: 0, count: zeroCount })
    const firstStart =
      firstEntry[0] === 0
        ? 1
        : Math.floor((firstEntry[0] - 1) / binSize) * binSize + 1
    const lastStart = Math.floor((lastEntry[0] - 1) / binSize) * binSize + 1
    for (let start = firstStart; start <= lastStart; start += binSize) {
      bins.push({
        start,
        end: start + binSize - 1,
        count: counts.get(start) ?? 0,
      })
    }
    return { bins, binSize, total }
  }

  const pullDistributionData = computed(() => {
    const selected = selectedPullDistributionOption.value
    const histogram =
      selected?.type === 'completion' && selected.scopeKey
        ? statsData.value?.scopes[selected.scopeKey]?.completionPullDistribution
        : statsData.value?.overallPullDistribution
    return createPullDistributionBins(histogram, pullInterval.value)
  })

  const pullIntervalOptions = computed(() => [
    {
      type: 'group' as const,
      key: 'pull-interval',
      label: t('global.banner_stats.group_pulls_by'),
      children: [1, 5, 10].map((value) => ({
        value,
        label: t('global.banner_stats.pull_interval', value),
      })),
    },
  ])

  const createHistogramChartOption = (
    color: string,
    userPullValue?: number | null,
    quality: number = 5
  ) => {
    const { bins, binSize, total } = pullDistributionData.value
    const firstBin = bins[0]
    const lastBin = bins[bins.length - 1]
    if (!firstBin || !lastBin) return {}

    const textStyle = getChartTextStyle()
    const hasUserMarker =
      typeof userPullValue === 'number' &&
      Number.isFinite(userPullValue) &&
      userPullValue > 0

    const getAccentColor = (q: number) => {
      if (q === STAR_CROWN_QUALITY) return '#7c3aed' // Violet-600: related to Violet (Star Crown)
      if (q === 5) return '#ea580c' // Orange-600: related to Amber (5★)
      if (q === 4) return '#4f46e5' // Indigo-600: related to Sky (4★)
      return '#0d9488' // Teal-600
    }
    const accentColor = getAccentColor(quality)

    return {
      textStyle,
      tooltip: {
        trigger: 'axis',
        confine: true,
        formatter: (
          params: {
            data: PullDistributionBin
          }[]
        ) => {
          const bin = params[0]?.data
          if (!bin) return ''
          const pulls =
            bin.start === bin.end ? bin.start : `${bin.start}–${bin.end}`

          const isUserData =
            typeof userPullValue === 'number' &&
            userPullValue >= bin.start &&
            userPullValue <= bin.end
          const userDataHtml = isUserData
            ? `<div style="margin-top: 4px; color: ${accentColor}; font-weight: bold;">
                ★ ${t('default.your_data')}: ${userPullValue}
              </div>`
            : ''

          return `
            <div style="font-weight: bold; margin-bottom: 4px;">
              ${t('common.charts.number_of_pulls')}: ${pulls}
            </div>
            <div>${t('common.charts.occurrences')}: <strong>${bin.count}</strong></div>
            <div>${t('common.charts.percentage')}: <strong>${((bin.count / total) * 100).toFixed(2)}%</strong></div>
            ${userDataHtml}
          `
        },
        backgroundColor: isDark.value ? palette.dark : palette.light,
        borderColor: isDark.value ? '#555' : '#ddd',
        borderWidth: 1,
        padding: 10,
        textStyle,
        extraCssText: chartTooltipExtraCssText.value,
      },
      grid: {
        top: 8,
        bottom: 24,
        left: 8,
        right: 8,
        outerBoundsMode: 'same',
        outerBoundsContain: 'axisLabel',
      },
      xAxis: {
        type: 'value',
        min: firstBin.start - 0.5,
        max: lastBin.end + 0.5,
        minInterval: binSize,
        splitNumber: isMobile.value ? 4 : 8,
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: {
          ...textStyle,
          fontSize: 12,
          hideOverlap: true,
          showMinLabel: false,
          showMaxLabel: false,
        },
      },
      yAxis: {
        type: 'value',
        show: false,
        min: 0,
        splitLine: { show: false },
      },
      series: [
        {
          type: 'bar',
          barCategoryGap: '20%',
          barMaxWidth: 56,
          data: bins.map((bin) => ({
            ...bin,
            value: [(bin.start + bin.end) / 2, bin.count],
            itemStyle: {
              color:
                typeof userPullValue === 'number' &&
                userPullValue >= bin.start &&
                userPullValue <= bin.end
                  ? accentColor
                  : color,
              borderRadius: [4, 4, 0, 0],
            },
          })),
          markLine: hasUserMarker
            ? {
                symbol: 'none',
                silent: true,
                label: { show: false },
                lineStyle: {
                  color: accentColor,
                  type: 'dashed',
                  width: 2,
                },
                data: [{ xAxis: userPullValue }],
              }
            : undefined,
        },
      ],
    }
  }

  const createItemDistributionChartOption = (
    distribution: GlobalBannerItemDistribution | undefined
  ) => {
    const entries = [...(distribution ?? [])].sort(
      (left, right) => right.users - left.users
    )
    if (entries.length === 0) return {}

    const totalOccurrences = entries.reduce((sum, item) => sum + item.users, 0)
    const occurrenceValues = entries.map((item) => item.users)
    const minOccurrence = Math.min(...occurrenceValues)
    const maxOccurrence = Math.max(...occurrenceValues)
    const colorShades = isDark.value
      ? ['#6366F1', '#818CF8', '#A5B4FC']
      : ['#4338CA', '#4F46E5', '#8B5CF6']
    const pickColor = (value: number) => {
      const ratio =
        maxOccurrence === minOccurrence
          ? 0.5
          : (value - minOccurrence) / (maxOccurrence - minOccurrence)
      const index = Math.round(ratio * (colorShades.length - 1))
      return `${colorShades[index]}80`
    }
    const imageSize = isMobile.value ? 36 : 64
    const imageRequestSize = isMobile.value ? 60 : 120
    const textStyle = getChartTextStyle()
    const itemIds = entries.map((item) => item.itemId)
    const richLabels: Record<
      string,
      {
        height: number
        width: number
        backgroundColor: { image: string }
        align: string
        shadowBlur?: number
        shadowColor?: string
        shadowOffsetY?: number
      }
    > = {}

    itemIds.forEach((itemId) => {
      richLabels[`img${itemId}`] = {
        height: imageSize,
        width: imageSize,
        backgroundColor: {
          image: nuxtImg(
            getImageSrc('itemIcon', itemId),
            {},
            {
              preset: imageRequestSize === 60 ? 'iconSm' : 'iconLg',
            }
          ),
        },
        align: 'center',
        shadowBlur: isMobile.value ? 8 : 10,
        shadowColor: isDark.value
          ? 'rgba(255, 255, 255, 0.36)'
          : 'rgba(71, 85, 105, 0.26)',
        shadowOffsetY: 1,
      }
    })

    return {
      animationDuration: 500,
      textStyle,
      tooltip: {
        trigger: 'axis',
        confine: true,
        formatter: (
          params: {
            data?: {
              itemId?: string
              value: number
              percentage: string
            }
          }[]
        ) => {
          const itemId = params[0]?.data?.itemId
          if (!itemId) return ''

          return `
            <div style="display: flex; flex-direction: column;">
              <div style="font-weight: bold; margin-bottom: 5px;">
                ${t(`item.${itemId}.name`, itemId)}
              </div>
              <div>${t('common.slot')}: <strong>${t(`type.${getItemType(itemId)}`)}</strong></div>
              <div>${t('common.charts.occurrences')}: <strong>${params[0]?.data?.value ?? 0}</strong></div>
              <div>${t('common.charts.percentage')}: <strong>${params[0]?.data?.percentage ?? '0.00'}%</strong></div>
            </div>
          `
        },
        backgroundColor: isDark.value ? palette.dark : palette.light,
        borderColor: isDark.value ? '#555' : '#ddd',
        borderWidth: 1,
        padding: 10,
        textStyle,
        extraCssText: chartTooltipExtraCssText.value,
      },
      grid: {
        left: isMobile.value ? 8 : 0,
        right: isMobile.value ? 12 : 0,
        bottom: isMobile.value ? 0 : 12,
        top: 0,
        outerBoundsMode: 'same',
        outerBoundsContain: 'axisLabel',
      },
      xAxis: isMobile.value
        ? {
            type: 'value',
            axisLabel: { show: false },
            axisTick: { show: false },
            axisLine: { show: false },
            splitLine: { show: false },
          }
        : {
            type: 'category',
            data: itemIds,
            axisLabel: {
              show: true,
              formatter: (value: string) => `{img${value}|}`,
              rich: richLabels,
              interval: 0,
              margin: imageSize / 4,
            },
            axisTick: { show: false },
            axisLine: { show: false },
          },
      yAxis: isMobile.value
        ? {
            type: 'category',
            data: itemIds,
            inverse: true,
            axisLabel: {
              show: true,
              formatter: (value: string) => `{img${value}|}`,
              rich: richLabels,
              interval: 0,
              margin: 10,
            },
            axisTick: { show: false },
            axisLine: { show: false },
          }
        : {
            type: 'value',
            axisLabel: { show: false },
            axisTick: { show: false },
            axisLine: { show: false },
            splitLine: { show: false },
          },
      series: [
        {
          type: 'bar',
          barWidth: isMobile.value ? 28 : '60%',
          data: entries.map((item) => ({
            value: item.users,
            percentage:
              totalOccurrences > 0
                ? ((item.users / totalOccurrences) * 100).toFixed(2)
                : '0.00',
            itemId: item.itemId,
            itemStyle: {
              color: pickColor(item.users),
              borderRadius: isMobile.value ? [0, 4, 4, 0] : [4, 4, 4, 4],
            },
          })),
        },
      ],
    }
  }

  const pullDistributionChartOption = computed(() => {
    const selectedOption = selectedPullDistributionOption.value
    if (!selectedOption) return {}

    if (selectedOption.type === 'completion') {
      const scopeStats = selectedOption.scopeKey
        ? statsData.value?.scopes[selectedOption.scopeKey]
        : undefined

      // Star Crown outfits sit on the 5-star track but show their own rarity
      const scopeQuality = scopeStats
        ? getDisplayQuality(scopeStats.quality, scopeStats.outfitId)
        : 5
      return createHistogramChartOption(
        getQualityColor(scopeQuality) + 'CC',
        userPullMarkerValue.value,
        scopeQuality
      )
    }

    const q = banner.value?.bannerType === 2 ? 5 : 4
    return createHistogramChartOption(
      getQualityColor(q) + 'CC',
      userPullMarkerValue.value,
      q
    )
  })

  onMounted(async () => {
    if (Object.keys(processedPulls.value).length > 0) return

    try {
      await initFromIndexedDB()
    } catch (error) {
      console.error('Failed to load local pull data:', error)
    }
  })

  const itemDistributionChartOption = computed(() => {
    return createItemDistributionChartOption(selectedItemDistribution.value)
  })

  useSeoMeta({
    title: () =>
      banner.value
        ? `${bannerName.value} - ${t('global.banner_stats.title')} - ${t('meta.game_title')} - ${t('navigation.title')}`
        : `${t('global.banner_stats.title')} - ${t('meta.game_title')} - ${t('navigation.title')}`,
    description: () =>
      banner.value
        ? t('meta.description.global_banner', { name: bannerName.value })
        : t('meta.description.global'),
    ogTitle: () =>
      banner.value
        ? `${bannerName.value} - ${t('global.banner_stats.title')}`
        : t('global.banner_stats.title'),
    ogDescription: () =>
      banner.value
        ? t('meta.description.global_banner', { name: bannerName.value })
        : t('meta.description.global'),
  })
</script>
