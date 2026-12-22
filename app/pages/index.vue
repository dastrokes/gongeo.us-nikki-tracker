<template>
  <div
    class="landing-page mx-auto max-w-7xl space-y-10 pb-6 sm:space-y-14 sm:pb-8"
  >
    <!-- ═══ Hero Section ═══ -->
    <section
      class="relative grid items-center gap-7 overflow-x-clip px-4 py-6 text-center sm:py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-x-4 lg:gap-y-0 lg:overflow-visible lg:px-0 lg:text-left"
    >
      <!-- The selected look's banner art lights the hero -->
      <div
        aria-hidden="true"
        class="hero-light pointer-events-none absolute inset-0 opacity-45 dark:opacity-55"
      >
        <div
          v-for="bannerId in litBannerIds"
          :key="bannerId"
          class="absolute inset-0 transition-opacity duration-1000 motion-reduce:transition-none"
          :class="bannerId === activeBannerId ? 'opacity-100' : 'opacity-0'"
        >
          <NuxtImg
            :src="getImageSrc('bannerThumb', bannerId)"
            preset="bannerThumb"
            sizes="200px"
            fit="cover"
            alt=""
            class="hero-light-image"
          />
        </div>
      </div>

      <div class="hero-copy relative lg:self-end">
        <div
          class="mb-5 flex items-center justify-center gap-3 lg:justify-start"
        >
          <button
            type="button"
            :aria-label="$t('navigation.title')"
            class="group h-12 w-12 shrink-0 cursor-help rounded-2xl focus-visible:ring-2 focus-visible:ring-purple-500/70 focus-visible:outline-hidden"
            @click="handleHeroLogoClick"
          >
            <span
              class="flex h-full w-full items-center justify-center rounded-2xl bg-white/75 p-2 shadow-[0_10px_26px_rgba(109,40,217,0.14)] ring-1 ring-purple-200/50 backdrop-blur-xs transition-all duration-300 group-active:scale-95 dark:bg-slate-900/60 dark:shadow-[0_8px_22px_rgba(0,0,0,0.3)] dark:ring-purple-800/20"
            >
              <NuxtImg
                src="images/logo.webp"
                preset="iconSm"
                sizes="60px"
                fit="cover"
                loading="eager"
                alt=""
                class="h-full w-full transition-[scale] duration-300 ease-out will-change-transform motion-safe:group-hover:scale-105"
                :style="heroLogoStyle"
              />
            </span>
          </button>
          <p class="text-2xl leading-tight font-bold">
            {{ $t('navigation.title') }}
          </p>
        </div>
        <h1
          class="hero-title bg-linear-to-r from-[#d946ef] via-[#f472b6] to-[#fb7185] bg-clip-text pb-3 font-bold whitespace-pre text-transparent dark:from-[#f0abfc] dark:via-[#f9a8d4] dark:to-[#fb7185]"
          :style="{ '--title-em': heroTitle.em }"
        >
          {{ heroTitle.text }}
        </h1>
        <p
          class="mx-auto mb-7 max-w-lg text-base text-pretty text-slate-600 sm:text-lg/relaxed lg:mx-0 dark:text-slate-200"
        >
          {{ $t('meta.description.default') }}
        </p>
        <div
          class="flex flex-wrap items-center justify-center gap-4 lg:justify-start"
        >
          <NuxtLinkLocale
            no-prefetch
            to="/tracker"
            class="group inline-block h-11 min-w-40 rounded-full focus-visible:ring-2 focus-visible:ring-rose-500/80 focus-visible:ring-offset-2 focus-visible:outline-hidden dark:focus-visible:ring-offset-slate-950"
          >
            <span
              class="after:animate-button-shimmer relative flex h-full w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-rose-500 px-5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(244,63,94,0.20)] transition-all duration-300 group-hover:bg-rose-400 group-hover:shadow-[0_12px_26px_rgba(244,63,94,0.25)] group-active:bg-rose-600 after:absolute after:inset-y-0 after:-left-full after:w-[60%] after:bg-linear-to-r after:from-transparent after:via-white/18 after:to-transparent after:content-[''] motion-reduce:after:animate-none"
            >
              <n-icon><Book /></n-icon>
              <span>{{ $t('default.your_data') }}</span>
            </span>
          </NuxtLinkLocale>
          <NuxtLinkLocale
            no-prefetch
            to="/global"
            class="group inline-block h-11 min-w-40 rounded-full focus-visible:ring-2 focus-visible:ring-rose-500/80 focus-visible:ring-offset-2 focus-visible:outline-hidden dark:focus-visible:ring-offset-slate-950"
          >
            <span
              class="flex h-full w-full items-center justify-center gap-2 rounded-full border border-rose-300/50 bg-rose-50 px-5 text-sm font-semibold text-rose-600 shadow-[0_6px_16px_rgba(244,63,94,0.12)] transition-all duration-300 group-hover:bg-rose-100 group-hover:shadow-[0_10px_22px_rgba(244,63,94,0.18)] group-active:bg-rose-200 dark:border-rose-300/15 dark:bg-rose-950/40 dark:text-rose-300 dark:group-hover:bg-rose-950/65"
            >
              <n-icon><Globe /></n-icon>
              <span>{{ $t('navigation.global') }}</span>
            </span>
          </NuxtLinkLocale>
        </div>

        <!-- Kept out of the grid: its placeholder would add an empty row -->
        <n-modal
          :show="showGongeousEasterEgg"
          class="pointer-events-auto mx-auto w-full max-w-sm"
          :mask-closable="true"
          :auto-focus="false"
          @update:show="handleGongeousModalShow"
        >
          <GongeousCard />
        </n-modal>
      </div>

      <LandingOutfitStage
        v-model:active-index="activeLookIndex"
        class="lg:col-start-2 lg:row-span-2 lg:row-start-1"
        :looks="looks"
      />

      <div
        class="relative mx-auto grid w-full max-w-md grid-cols-2 gap-2 sm:flex sm:max-w-full sm:flex-wrap sm:justify-center lg:col-start-1 lg:row-start-2 lg:mx-0 lg:mt-6 lg:justify-start lg:self-start"
      >
        <NuxtLinkLocale
          v-for="quickLink in quickLinks"
          :key="quickLink.path"
          no-prefetch
          :to="quickLink.path"
          class="inline-flex min-w-0 items-center justify-center gap-2 rounded-full border border-slate-200/80 bg-white/75 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs backdrop-blur-md transition-colors duration-300 ease-out hover:border-rose-200 hover:bg-white hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-rose-500/70 focus-visible:outline-hidden sm:px-4 dark:border-white/10 dark:bg-slate-950/40 dark:text-slate-100 dark:hover:border-rose-300/25 dark:hover:bg-slate-900/60"
        >
          <n-icon>
            <component
              :is="quickLink.icon"
              v-if="quickLink.icon"
            />
            <SvgIcon
              v-else
              name="wardrobe"
            />
          </n-icon>
          {{ $t(quickLink.label) }}
        </NuxtLinkLocale>
      </div>
    </section>

    <!-- ═══ Current Banners ═══ -->
    <section
      ref="bannersSectionRef"
      class="scroll-mt-16 px-4 sm:px-0"
    >
      <div
        class="mb-3 flex flex-wrap items-center justify-between gap-x-4 sm:mb-4"
      >
        <h2 class="text-2xl font-semibold text-slate-900 dark:text-slate-50">
          {{ $t('default.current_banners') }}
        </h2>
        <NuxtLinkLocale
          no-prefetch
          to="/banners"
          class="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-rose-600 transition-colors duration-300 ease-out hover:text-rose-500 focus-visible:ring-2 focus-visible:ring-rose-500/70 focus-visible:outline-hidden dark:text-rose-300 dark:hover:text-rose-200"
        >
          {{ $t('navigation.banner') }}
          <n-icon size="12"><ChevronRight /></n-icon>
        </NuxtLinkLocale>
      </div>
      <div
        v-if="displayedBannerGroups.length > 0"
        class="flex flex-col gap-4 sm:flex-row lg:gap-6"
      >
        <div
          v-for="group in displayedBannerGroups"
          :key="group.key"
          class="aspect-2/1 w-full sm:w-1/2"
          :class="displayedBannerGroups.length === 1 ? 'sm:mx-auto' : ''"
        >
          <LazyBannerCarousel
            :hydrate-on-visible="NEAR_SCREEN"
            :banners="group.banners"
            :target-time="group.targetTime"
          />
        </div>
      </div>
    </section>

    <!-- ═══ Compendium and Explore More ═══ -->
    <LazyLandingDiscover
      :hydrate-on-visible="NEAR_SCREEN"
      :outfit-keys="outfitKeys"
    />

    <!-- ═══ Community Stats ═══ -->
    <section
      ref="statsSectionRef"
      class="scroll-mt-16 px-4 sm:px-0"
    >
      <LazyLandingCommunityStats
        v-if="shouldRenderStatsSection"
        :current-banners="currentBanners"
        @ready="isStatsReady = true"
      />
      <!-- Stays until the section's code has loaded, so the page never jumps -->
      <div v-if="!isStatsReady">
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
                  <n-skeleton
                    text
                    round
                    class="mx-auto w-24 sm:w-32"
                  />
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
                  <n-skeleton
                    text
                    round
                    class="mx-auto w-16 sm:w-20"
                  />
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
                  class="col-span-full min-w-0 text-center text-base leading-6 font-semibold text-slate-900 @3xl:col-span-1 @3xl:col-start-2 dark:text-slate-100"
                >
                  {{ $t('global.charts.first_item_distribution') }}
                </h3>
                <div
                  class="flex min-h-11 items-center justify-self-center px-2 sm:min-h-8 @lg:justify-self-start @3xl:col-start-1 @3xl:row-start-1"
                >
                  <n-skeleton
                    height="20px"
                    width="104px"
                  />
                </div>
                <n-skeleton
                  height="28px"
                  class="rounded-md @lg:w-56! @lg:justify-self-end @3xl:col-start-3"
                />
              </div>
            </div>
            <div
              class="flex flex-col justify-end sm:hidden"
              :style="{ height: communityStatsSkeletonMobileHeight }"
            >
              <div class="flex flex-1 flex-col justify-around gap-5 py-2">
                <div
                  v-for="(width, index) in communityStatsSkeletonHeights"
                  :key="`community-stats-mobile-placeholder-${index}`"
                  class="flex h-7 min-w-0 items-center"
                >
                  <n-skeleton
                    class="h-full rounded-md"
                    :style="{ width: `${width}%` }"
                  />
                </div>
              </div>
            </div>
            <div class="hidden h-60 flex-col justify-end sm:flex">
              <div class="grid flex-1 grid-cols-10 items-end gap-4 lg:gap-8">
                <div
                  v-for="(height, index) in communityStatsSkeletonHeights"
                  :key="`community-stats-placeholder-${index}`"
                  class="flex min-w-0 items-end"
                  :style="{ height: `${height}%` }"
                >
                  <n-skeleton class="h-full w-full rounded-md" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
  import { BANNER_DATA } from '~~/data/banners'
  import { CURRENT_BANNER_GROUPS } from '~~/data/config'
  import type { OutfitKey } from '~~/data/outfits'
  import type { LandingLook } from '~/components/LandingOutfitStage.vue'
  import {
    Book,
    Globe,
    CalendarAlt,
    ListAlt,
    Search,
    ChevronRight,
    Star,
    Users,
  } from '@vicons/fa'

  const { t } = useI18n()
  const { getImageSrc } = imageProvider()
  const bannersSectionRef = ref<HTMLElement | null>(null)
  const statsSectionRef = ref<HTMLElement | null>(null)
  // The compendium's columns are included so they are ready before its code is.
  useScrollReveal(() => [
    bannersSectionRef.value,
    statsSectionRef.value,
    ...document.querySelectorAll<HTMLElement>('.discover-column'),
  ])
  // Banners and compendium are in the server's HTML and become interactive near
  // the screen. `scrollMargin` because the page scrolls inside the layout, where
  // `rootMargin` has no effect; browsers without it wait until they are visible.
  const NEAR_SCREEN = { scrollMargin: '300px' } as IntersectionObserverInit
  const isStatsReady = ref(false)
  const { shouldRender: shouldRenderStatsSection } = useDeferredSectionRender(
    statsSectionRef,
    {
      rootMargin: '500px',
    }
  )
  // The title is always two rows, broken next to the game's name. A linking word
  // before the name ("de", "d'") moves to the second row with it.
  const heroTitle = computed(() => {
    const title = t('navigation.subtitle').replace(/\s+/g, ' ').trim()
    const gameTitle = t('meta.game_title')
    const nameStart = title.indexOf(gameTitle)
    const breakAt =
      nameStart > 0
        ? title.lastIndexOf(' ', nameStart - 2)
        : title.indexOf(' ', nameStart === 0 ? gameTitle.length : 0)
    const rows =
      breakAt > 0
        ? [title.slice(0, breakAt), title.slice(breakAt + 1)]
        : [title]

    // Rough width of the longest row in em: CJK glyphs are 1em, the rest ~0.54.
    const em = Math.max(
      ...rows.map((row) =>
        [...row].reduce(
          (width, char) =>
            width + (/[\u3000-\u9fff\uac00-\ud7af]/.test(char) ? 1 : 0.54),
          0
        )
      )
    )

    return { text: rows.join('\n'), em: em.toFixed(2) }
  })

  const quickLinks = [
    { path: '/wardrobe', icon: null, label: 'navigation.wardrobe' },
    { path: '/banners', icon: CalendarAlt, label: 'navigation.banner' },
    { path: '/items', icon: ListAlt, label: 'navigation.compendium' },
    { path: '/search', icon: Search, label: 'search_page.title' },
  ] as const

  const heroLogoColorStep = ref(0)
  const heroLogoClickStreak = ref(0)
  const showGongeousEasterEgg = ref(false)

  const heroLogoHueSteps = [0, 90, 180, 270] as const

  const heroLogoStyle = computed(() => {
    const hue = heroLogoHueSteps[heroLogoColorStep.value]

    return {
      filter: `hue-rotate(${hue}deg) saturate(${hue === 0 ? 1 : 1.45})`,
    }
  })

  const showGongeous = () => {
    showGongeousEasterEgg.value = true
  }

  const handleGongeousModalShow = (value: boolean) => {
    showGongeousEasterEgg.value = value
  }

  const handleHeroLogoClick = () => {
    const nextClickStreak = (heroLogoClickStreak.value + 1) % 5
    const nextColorStep =
      nextClickStreak === 0
        ? 0
        : (heroLogoColorStep.value + 1) % heroLogoHueSteps.length

    heroLogoColorStep.value = nextColorStep
    heroLogoClickStreak.value = nextClickStreak

    if (nextClickStreak === 0) {
      showGongeous()
    }
  }

  // ── Current banners ────────────────────────────
  interface BannerGroup {
    key: string
    banners: Banner[]
    targetTime: Date
  }

  const createBannerGroup = (
    key: string,
    bannerIds: number[],
    targetTime: string
  ): BannerGroup => ({
    key,
    banners: bannerIds
      .map((bannerId) => BANNER_DATA[bannerId])
      .filter((banner): banner is Banner => Boolean(banner)),
    targetTime: new Date(targetTime),
  })

  const bannerGroups: BannerGroup[] = CURRENT_BANNER_GROUPS.map((group) =>
    createBannerGroup(group.key, group.bannerIds, group.targetTime)
  ).filter((group) => group.banners.length > 0)

  const currentBanners = bannerGroups.flatMap((group) => group.banners)
  const shouldSplitDoubleFiveStarGroup =
    currentBanners.length === 2 &&
    currentBanners.every((banner) => banner.bannerType === 2)
  const displayedBannerGroups = shouldSplitDoubleFiveStarGroup
    ? bannerGroups.flatMap((group) =>
        group.banners.map((banner) => ({
          key: `${group.key}-${banner.bannerId}`,
          banners: [banner],
          targetTime: group.targetTime,
        }))
      )
    : bannerGroups

  const newCurrentBanners = currentBanners.filter(
    (banner) => banner.runs.length === 1
  )
  const featuredCurrentBanners =
    newCurrentBanners.length > 0 ? newCurrentBanners : currentBanners

  // ── Hero looks ─────────────────────────────────
  // The headline outfit of each current banner, first runs and reruns alike.
  // Below five, the banners that debuted most recently fill in; their reruns do
  // not count.
  const MIN_LOOKS = 5

  const getPreviousBanners = () => {
    const today = new Date().toISOString().slice(0, 10)
    const currentBannerIds = new Set(
      currentBanners.map((banner) => banner.bannerId)
    )

    const getDebut = (banner: Banner) => banner.runs[0]?.start ?? ''

    return Object.values(BANNER_DATA)
      .filter(
        (banner) =>
          // Type 1 is the permanent banner.
          banner.bannerType !== 1 &&
          !currentBannerIds.has(banner.bannerId) &&
          getDebut(banner) <= today
      )
      .sort(
        (left, right) =>
          getDebut(right).localeCompare(getDebut(left)) ||
          left.bannerType - right.bannerType ||
          left.bannerId - right.bannerId
      )
  }

  const lookBanners =
    currentBanners.length < MIN_LOOKS
      ? [
          ...currentBanners,
          ...getPreviousBanners().slice(0, MIN_LOOKS - currentBanners.length),
        ]
      : currentBanners

  const looks: LandingLook[] = lookBanners.flatMap((banner) => {
    const outfitId = banner.outfit5StarId[0] ?? banner.outfit4StarId[0]
    if (!outfitId) return []

    return {
      outfitId,
      bannerId: banner.bannerId,
      quality: isStarCrownOutfit(outfitId)
        ? STAR_CROWN_QUALITY
        : banner.outfit5StarId.length > 0
          ? 5
          : 4,
    }
  })

  const activeLookIndex = ref(0)
  const activeBannerId = ref(looks[0]?.bannerId)
  const litBannerIds = ref(activeBannerId.value ? [activeBannerId.value] : [])

  // The light covers the whole hero, so it changes once the outfits settle.
  watchDebounced(
    activeLookIndex,
    (index) => {
      const bannerId = looks[index]?.bannerId
      if (!bannerId) return

      activeBannerId.value = bannerId
      if (!litBannerIds.value.includes(bannerId)) {
        litBannerIds.value = [...litBannerIds.value, bannerId]
      }
    },
    { debounce: 450 }
  )

  // The silhouette tile shows one of these.
  const outfitKeys = featuredCurrentBanners.flatMap((banner) => [
    ...banner.outfit5StarId,
    ...banner.outfit4StarId,
  ]) as OutfitKey[]
  // ── Community stats (from the Cloudflare data API) ─────────
  const communityStatsSkeletonHeights = [
    80, 80, 80, 80, 60, 60, 60, 60, 40, 40,
  ] as const
  const communityStatsSkeletonMobileHeight = `${Math.max(
    280,
    communityStatsSkeletonHeights.length * 48 + 16
  )}px`

  // ── SEO ────────────────────────────────────────
  useSeoMeta({
    title: () => t('meta.title'),
    description: () => t('meta.description.default'),
    ogTitle: () => t('meta.title'),
    ogDescription: () => t('meta.description.default'),
    twitterTitle: () => t('meta.title'),
    twitterDescription: () => t('meta.description.default'),
  })
</script>

<style scoped>
  .hero-copy {
    container-type: inline-size;
  }

  /* Shrinks only when the longest row would not fit its column. */
  .hero-title {
    --title-size: 2.25rem;

    font-size: min(var(--title-size), 100cqw / var(--title-em));
    line-height: 1.25;
  }

  @media (min-width: 1024px) {
    .hero-title {
      --title-size: 3rem;
    }
  }

  .hero-light {
    --light-x: 50%;
    --light-y: 62%;

    mask-image: radial-gradient(
      ellipse closest-side at var(--light-x) var(--light-y),
      #000 0%,
      rgb(0 0 0 / 0.7) 35%,
      rgb(0 0 0 / 0.22) 70%,
      transparent 100%
    );
  }

  @media (min-width: 1024px) {
    .hero-light {
      --light-x: 58%;
      --light-y: 50%;
    }
  }

  /* Blurred at a quarter of the size, then scaled up: same look, cheap paint. */
  .hero-light-image {
    width: 25%;
    height: 25%;
    object-fit: cover;
    filter: blur(20px) saturate(1.7) brightness(1.7);
    transform: scale(4);
    transform-origin: 0 0;
  }

  :global(.dark .hero-light-image) {
    filter: blur(20px) saturate(2.4) brightness(0.55);
  }
</style>
