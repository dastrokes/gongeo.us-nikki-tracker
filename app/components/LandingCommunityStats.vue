<template>
  <div>
    <div
      class="mb-3 flex flex-wrap items-center justify-between gap-x-4 sm:mb-4"
    >
      <h2 class="text-2xl font-semibold text-slate-900 dark:text-slate-50">
        {{ $t('default.community_stats') }}
      </h2>
      <NuxtLinkLocale
        no-prefetch
        to="/global"
        class="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-rose-600 transition-colors duration-300 ease-out hover:text-rose-500 focus-visible:ring-2 focus-visible:ring-rose-500/70 focus-visible:outline-hidden dark:text-rose-300 dark:hover:text-rose-200"
      >
        {{ $t('default.view_all_stats') }}
        <n-icon size="12"><ChevronRight /></n-icon>
      </NuxtLinkLocale>
    </div>
    <div
      class="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,240px)_minmax(0,1fr)] lg:items-stretch"
    >
      <div class="flex flex-col gap-3">
        <div
          class="grid grid-cols-2 gap-3 text-center lg:flex lg:flex-1 lg:flex-col"
        >
          <div
            class="flex min-h-24 flex-col justify-center rounded-2xl border border-[#DDD2E8] bg-[#F5F0FA] p-4 lg:flex-1 dark:border-[#3A3858] dark:bg-[#1E2035]"
          >
            <div
              class="mb-1 flex items-center justify-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300"
            >
              <n-icon
                size="14"
                class="text-rose-500 dark:text-rose-300"
              >
                <Star />
              </n-icon>
              {{ $t('common.stats.total_pulls') }}
            </div>
            <div
              class="min-h-7 text-xl font-bold text-slate-900 tabular-nums sm:min-h-8 sm:text-2xl dark:text-white"
            >
              <n-number-animation
                v-if="globalStats"
                show-separator
                :from="0"
                :to="globalStats.pulls ?? 0"
                :duration="countUpDuration(2200)"
              />
              <n-skeleton
                v-else-if="globalStatsStatus !== 'error'"
                text
                round
                class="mx-auto w-24 sm:w-32"
              />
              <span v-else>-</span>
            </div>
          </div>
          <div
            class="flex min-h-24 flex-col justify-center rounded-2xl border border-[#DDD2E8] bg-[#F5F0FA] p-4 lg:flex-1 dark:border-[#3A3858] dark:bg-[#1E2035]"
          >
            <div
              class="mb-1 flex items-center justify-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300"
            >
              <n-icon
                size="14"
                class="text-rose-500 dark:text-rose-300"
              >
                <Users />
              </n-icon>
              {{ $t('global.stats.unique_users') }}
            </div>
            <div
              class="min-h-7 text-xl font-bold text-slate-900 tabular-nums sm:min-h-8 sm:text-2xl dark:text-white"
            >
              <n-number-animation
                v-if="globalStats"
                show-separator
                :from="0"
                :to="globalStats.users ?? 0"
                :duration="countUpDuration(1700)"
              />
              <n-skeleton
                v-else-if="globalStatsStatus !== 'error'"
                text
                round
                class="mx-auto w-16 sm:w-20"
              />
              <span v-else>-</span>
            </div>
          </div>
        </div>
      </div>
      <div
        class="rounded-2xl border border-[#DDD2E8] bg-[#F5F0FA] p-2 lg:p-3 dark:border-[#3A3858] dark:bg-[#1E2035]"
      >
        <div class="@container mb-3 px-1">
          <div
            class="grid grid-cols-1 items-center gap-2 @lg:grid-cols-[auto_minmax(0,1fr)] @3xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
          >
            <h3
              id="community-chart-title"
              class="col-span-full min-w-0 text-center text-base leading-6 font-semibold text-slate-900 @3xl:col-span-1 @3xl:col-start-2 dark:text-slate-100"
            >
              {{ $t('global.charts.first_item_distribution') }}
            </h3>
            <NuxtLinkLocale
              no-prefetch
              :to="bannerStatsPath"
              class="flex min-h-11 min-w-0 items-center gap-2 justify-self-center rounded-lg px-2 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-rose-500 lg:min-h-8 @lg:justify-self-start @3xl:col-start-1 @3xl:row-start-1 dark:text-rose-300 dark:hover:bg-white/5"
            >
              <n-icon
                size="16"
                class="shrink-0"
              >
                <ChartLine />
              </n-icon>
              {{ $t('global.banner_stats.title') }}
            </NuxtLinkLocale>
            <div
              role="group"
              aria-labelledby="community-chart-title"
              class="w-full @lg:max-w-56 @lg:justify-self-end @3xl:col-start-3"
            >
              <n-select
                v-model:value="selectedBannerId"
                size="small"
                :options="bannerOptions"
                :loading="isSwitchingBanner"
                :consistent-menu-width="false"
              />
            </div>
          </div>
        </div>
        <div
          v-if="globalStats"
          class="transition-opacity duration-200"
          :class="{ 'opacity-40': isSwitchingBanner }"
          :aria-busy="isSwitchingBanner"
          :style="{ height: communityFirstItemChartHeight }"
        >
          <StatsChart :option="communityFirstItemChartOption" />
        </div>
        <div
          v-else-if="globalStatsStatus !== 'error'"
          class="flex flex-col justify-end"
          :style="{ height: communityFirstItemSkeletonChartHeight }"
        >
          <div
            v-if="isMobile"
            class="flex flex-1 flex-col justify-around gap-5 py-2"
          >
            <div
              v-for="(width, index) in communityFirstItemSkeletonHeights"
              :key="`community-first-item-mobile-skeleton-bar-${index}`"
              class="flex h-7 min-w-0 items-center"
            >
              <n-skeleton
                class="h-full rounded-md"
                :style="{ width: `${width}%` }"
              />
            </div>
          </div>
          <div
            v-else
            class="grid flex-1 grid-cols-10 items-end gap-4 lg:gap-8"
          >
            <div
              v-for="(height, index) in communityFirstItemSkeletonHeights"
              :key="`community-first-item-skeleton-bar-${index}`"
              class="flex min-w-0 items-end"
              :style="{ height: `${height}%` }"
            >
              <n-skeleton class="h-full w-full rounded-md" />
            </div>
          </div>
        </div>
        <div
          v-else
          class="flex h-40 items-center justify-center"
        >
          <n-empty
            size="small"
            :description="$t('common.error')"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { ChevronRight, ChartLine, Star, Users } from '@vicons/fa'
  import { breakpointsTailwind } from '@vueuse/core'
  import { BANNER_DATA } from '~~/data/banners'
  import { LATEST_BANNER_ID, LATEST_FIVE_STAR_BANNER_ID } from '~~/data/config'
  import OUTFIT_DATA, { type OutfitKey } from '~~/data/outfits'

  interface ChartFormatterParam {
    data?: {
      itemId?: string
      value: number
      percentage: string
    }
  }

  interface SelectedBannerOutfit {
    quality: '4' | '5'
    outfitId: OutfitKey
  }

  const props = defineProps<{
    currentBanners: Banner[]
  }>()
  const emit = defineEmits<{ ready: [] }>()
  onMounted(() => emit('ready'))

  const { t } = useI18n()
  const countUpDuration = useCountUpDuration()
  const { getImageSrc } = imageProvider()
  const nuxtImg = useImage()
  const { isDark } = useTheme()
  const palette = usePalette()
  const themeVars = useThemeVars()
  const breakpoints = useBreakpoints(breakpointsTailwind)
  const isMobile = computed(() => !breakpoints.greater('sm').value)

  const communityFirstItemSkeletonHeights = [
    80, 80, 80, 80, 60, 60, 60, 60, 40, 40,
  ] as const
  const communityFirstItemMobileMinChartHeight =
    communityFirstItemSkeletonHeights.length * 48 + 16

  // Banners newer than LATEST_BANNER_ID have no community stats yet.
  const selectableBanners = props.currentBanners.filter(
    (banner) => banner.bannerId <= LATEST_BANNER_ID
  )
  const selectedBannerId = ref(
    selectableBanners.some(
      (banner) => banner.bannerId === LATEST_FIVE_STAR_BANNER_ID
    )
      ? LATEST_FIVE_STAR_BANNER_ID
      : (selectableBanners[0]?.bannerId ?? LATEST_FIVE_STAR_BANNER_ID)
  )
  const getBannerOptionLabel = (banner: Banner) => {
    const name = t(`banner.${banner.bannerId}.name`)
    return banner.runs.length > 1 ? `${name} (${t('default.rerun')})` : name
  }
  const bannerOptions = computed(() =>
    [
      { type: 2, label: t('global.charts.five_star_banners') },
      { type: 3, label: t('global.charts.four_star_banners') },
    ]
      .map(({ type, label }) => ({
        type: 'group' as const,
        key: `type-${type}`,
        label,
        children: selectableBanners
          .filter((banner) => banner.bannerType === type)
          .map((banner) => ({
            label: getBannerOptionLabel(banner),
            value: banner.bannerId,
          })),
      }))
      .filter((group) => group.children.length > 0)
  )

  const bannerStatsPath = computed(
    () => `/global/${getBannerSlug(selectedBannerId.value)}`
  )

  const fetchGlobalData = () => getGlobalLandingStats(selectedBannerId.value)

  const globalDataOptions = {
    default: () => null,
    server: false,
    lazy: true,
    watch: [selectedBannerId],
  }

  const { data: globalStats, status: globalStatsStatus } =
    useAsyncData<GlobalLandingStatsData | null>(
      'landing-global-stats',
      fetchGlobalData,
      globalDataOptions
    )

  // Loaded bars stay up while the next banner loads.
  const isSwitchingBanner = computed(
    () => Boolean(globalStats.value) && globalStatsStatus.value === 'pending'
  )

  const hasOutfit = (id: string): id is OutfitKey =>
    Object.prototype.hasOwnProperty.call(OUTFIT_DATA, id)

  // Follow the loaded data so the bars keep their own pieces while switching.
  const communityFirstItemBanner = computed(
    () => BANNER_DATA[globalStats.value?.bannerId ?? selectedBannerId.value]
  )

  const communitySelectedOutfit = computed<SelectedBannerOutfit | null>(() => {
    const banner = communityFirstItemBanner.value
    if (!banner) return null

    const firstFiveStarId = banner.outfit5StarId[0]
    if (firstFiveStarId && hasOutfit(firstFiveStarId)) {
      return {
        quality: '5',
        outfitId: firstFiveStarId,
      }
    }

    const firstFourStarId = banner.outfit4StarId[0]
    if (firstFourStarId && hasOutfit(firstFourStarId)) {
      return {
        quality: '4',
        outfitId: firstFourStarId,
      }
    }

    return null
  })

  const communityFirstItemSkeletonChartHeight = computed(() => {
    if (!isMobile.value) return '240px'

    return `${communityFirstItemMobileMinChartHeight}px`
  })

  const communityFirstItemEntries = computed<FirstItemDistribution[string]>(
    () => {
      const banner = communityFirstItemBanner.value
      const selectedOutfit = communitySelectedOutfit.value
      const distribution = globalStats.value?.firstItemDistribution

      if (!banner || !selectedOutfit || !distribution) return []

      let dataKey = banner.bannerId.toString()
      if (banner.bannerType === 2 && selectedOutfit.quality === '4') {
        dataKey = `${banner.bannerId}_4`
      }

      const bannerItems = distribution[dataKey]
      if (!bannerItems || bannerItems.length === 0) return []

      const outfitItems = OUTFIT_DATA[selectedOutfit.outfitId].items
      const bannerItemsMap = new Map(
        bannerItems.map((item) => [item.itemId, item])
      )
      const outfitItemsSet = new Set(outfitItems)

      const completeBannerItems = outfitItems.length
        ? [
            ...outfitItems.map((itemId) => ({
              users: bannerItemsMap.get(itemId)?.users ?? 0,
              itemId,
            })),
            ...bannerItems.filter((item) => !outfitItemsSet.has(item.itemId)),
          ]
        : [...bannerItems]

      completeBannerItems.sort((a, b) => b.users - a.users)
      return completeBannerItems
    }
  )

  const communityFirstItemImageSize = computed(() => (isMobile.value ? 36 : 64))
  const communityFirstItemImageRequestSize = computed(() =>
    isMobile.value ? 60 : 120
  )

  const communityFirstItemChartHeight = computed(() => {
    if (!isMobile.value) return '240px'

    return `${Math.max(
      communityFirstItemMobileMinChartHeight,
      communityFirstItemEntries.value.length * 48 + 16
    )}px`
  })
  const chartTooltipExtraCssText = computed(
    () => `box-shadow: ${themeVars.value.boxShadow2}; border-radius: 8px;`
  )

  const getChartTextStyle = () => ({
    fontFamily:
      "'Outfit', ui-sans-serif, system-ui, sans-serif, 'Noto Color Emoji', 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol'",
    color: isDark.value ? palette.textDark : palette.textLight,
  })

  const communityFirstItemChartOption = computed<ECOption>(() => {
    const chartItems = communityFirstItemEntries.value
    if (chartItems.length === 0) return {}

    const textStyle = getChartTextStyle()
    const imageSize = communityFirstItemImageSize.value
    const imageRequestSize = communityFirstItemImageRequestSize.value
    const occurrenceValues = chartItems.map((item) => item.users)
    const minOccurrence = Math.min(...occurrenceValues)
    const maxOccurrence = Math.max(...occurrenceValues)
    const totalOccurrences = chartItems.reduce(
      (sum, item) => sum + item.users,
      0
    )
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

    const dataArr = chartItems.map((item) => ({
      value: item.users,
      percentage:
        totalOccurrences > 0
          ? ((item.users / totalOccurrences) * 100).toFixed(2)
          : '0.00',
      itemId: item.itemId,
      itemStyle: {
        color: pickColor(item.users),
      },
    }))
    const itemsData = chartItems.map((item) => item.itemId)
    const richLabels: Record<
      string,
      {
        height: number
        width: number
        backgroundColor: { image: string }
        align: 'center'
        shadowBlur?: number
        shadowColor?: string
        shadowOffsetY?: number
      }
    > = {}

    itemsData.forEach((itemId) => {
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
        shadowBlur: isMobile.value ? 4 : 6,
        shadowColor: isDark.value
          ? 'rgba(255, 255, 255, 0.18)'
          : 'rgba(71, 85, 105, 0.14)',
        shadowOffsetY: 1,
      }
    })

    return {
      animationDuration: 500,
      textStyle,
      tooltip: {
        trigger: 'axis',
        confine: true,
        formatter: (params) => {
          const chartParams = (
            Array.isArray(params) ? params : [params]
          ) as ChartFormatterParam[]
          const itemId = chartParams[0]?.data?.itemId
          if (!itemId) return ''

          return `
                <div style="display: flex; flex-direction: column;">
                  <div style="font-weight: bold; margin-bottom: 5px;">
                    ${t(`item.${itemId}.name`, itemId)}
                  </div>
                  <div>
                    ${t('common.slot')}: <strong>${t(`type.${getItemType(itemId)}`)}</strong>
                  </div>
                  <div>
                    ${t('common.charts.occurrences')}: <strong>${chartParams[0]?.data?.value ?? 0}</strong>
                  </div>
                  <div>
                    ${t('common.charts.percentage')}: <strong>${chartParams[0]?.data?.percentage ?? '0.00'}%</strong>
                  </div>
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
            data: itemsData,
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
            data: itemsData,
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
          data: dataArr,
          itemStyle: {
            borderRadius: isMobile.value ? [0, 4, 4, 0] : [4, 4, 4, 4],
          },
        },
      ],
    }
  })
</script>
