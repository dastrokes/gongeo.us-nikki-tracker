<template>
  <div
    ref="carouselRef"
    class="banner-carousel group relative h-full w-full touch-pan-y overflow-hidden rounded-2xl shadow-[0_8px_24px_rgb(15_23_42/0.10)] ring-1 ring-black/5 dark:ring-white/10"
    role="group"
    aria-roledescription="carousel"
  >
    <div
      v-for="(banner, slideIndex) in banners"
      :key="getSlideKey(slideIndex)"
      class="banner-slide absolute inset-0"
      :class="
        slideIndex === activeIndex
          ? 'is-active pointer-events-auto'
          : 'pointer-events-none'
      "
      :aria-hidden="slideIndex === activeIndex ? 'false' : 'true'"
    >
      <NuxtLinkLocale
        no-prefetch
        :to="getBannerDetailPath(banner.bannerId)"
        :aria-label="t(`banner.${banner.bannerId}.name`)"
        :tabindex="slideIndex === activeIndex ? undefined : -1"
        class="relative block h-full w-full overflow-hidden rounded-2xl focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:outline-hidden focus-visible:ring-inset"
        @click.capture="handleSlideClickCapture"
      >
        <div
          class="absolute inset-0 z-0 overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-800"
        >
          <NuxtImg
            v-if="shouldRenderSlideImage(slideIndex)"
            :src="getImageSrc('banner', banner.bannerId)"
            :alt="t(`banner.${banner.bannerId}.name`)"
            class="h-full w-full object-cover transition-[scale] duration-500 ease-out will-change-transform motion-safe:group-hover:scale-[1.02]"
            preset="bannerHero"
            fit="cover"
            :loading="slideIndex === activeIndex ? 'eager' : 'lazy'"
            :fetchpriority="getSlideFetchPriority(slideIndex)"
            sizes="300px sm:600px"
          />
          <div
            class="pointer-events-none absolute inset-0 bg-linear-to-t from-slate-950/60 via-transparent via-45% to-transparent"
          />
        </div>
      </NuxtLinkLocale>

      <n-tag
        v-if="formattedTime"
        round
        :bordered="false"
        size="small"
        class="absolute right-2 bottom-2 z-20 origin-bottom-right scale-90 bg-white/80! text-slate-700! shadow-sm ring-1 ring-black/10 backdrop-blur-md sm:scale-100 dark:bg-slate-950/70! dark:text-white! dark:ring-white/15"
      >
        {{ formattedTime }}
        <template #icon>
          <n-icon size="12">
            <HourglassHalf />
          </n-icon>
        </template>
      </n-tag>
      <n-tag
        v-if="banner.runs.length > 1"
        round
        :bordered="false"
        size="small"
        class="absolute top-2 left-2 z-20 origin-top-left scale-90 bg-white/80! text-slate-700! shadow-sm ring-1 ring-black/10 backdrop-blur-md sm:scale-100 dark:bg-slate-950/70! dark:text-white! dark:ring-white/15"
      >
        {{ $t('default.rerun') }}
      </n-tag>
      <div
        class="pointer-events-none absolute left-3 z-20 max-w-[60%]"
        :class="hasMultipleSlides ? 'bottom-9' : 'bottom-3'"
      >
        <span
          class="line-clamp-2 text-base/tight font-semibold text-white drop-shadow-[0_1px_4px_rgba(15,23,42,0.9)] lg:text-lg/tight"
        >
          {{ t(`banner.${banner.bannerId}.name`) }}
        </span>
      </div>
    </div>

    <div
      v-if="hasMultipleSlides"
      class="absolute bottom-1.5 left-2 z-20 flex"
    >
      <button
        v-for="(banner, index) in banners"
        :key="`dot-${banner.bannerId}`"
        type="button"
        class="group/dot flex h-6 shrink-0 cursor-pointer items-center justify-center rounded-full px-1 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-hidden"
        :aria-label="t(`banner.${banner.bannerId}.name`)"
        :aria-current="activeIndex === index ? 'true' : undefined"
        @click="goTo(index)"
      >
        <span
          class="block h-1.5 overflow-hidden rounded-full bg-white/50 transition-[width,background-color] duration-500 group-hover/dot:bg-white/80 motion-reduce:transition-none"
          :class="activeIndex === index ? 'w-7' : 'w-2'"
        >
          <!-- Fills up while the slide shows; its end advances the carousel -->
          <span
            v-if="activeIndex === index"
            class="block h-full origin-left rounded-full bg-white"
            :class="{ 'slide-progress': isMounted }"
            @animationend="next"
          />
        </span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { HourglassHalf } from '@vicons/fa'
  import { intlLocaleMap } from '~/locales/locales'

  const props = defineProps<{
    banners: Banner[]
    targetTime: Date
    priority?: boolean
  }>()

  const { t, locale } = useI18n()
  const { getImageSrc } = imageProvider()
  const initialNow = useState<number>('banner-carousel-now', () => Date.now())

  const carouselRef = ref<HTMLElement | null>(null)
  const activeIndex = ref(0)
  const loadedSlideIndexes = ref<number[]>([0])
  const hasMultipleSlides = computed(() => props.banners.length > 1)
  const isMounted = useMounted()
  const didSwipe = ref(false)
  const now = ref(initialNow.value)

  const normalizeIndex = (value: number) => {
    const total = props.banners.length
    if (total <= 0) return 0
    return ((value % total) + total) % total
  }

  const getBanner = (index: number) => props.banners[index] as Banner

  const getSlideKey = (index: number) => {
    const banner = getBanner(index)
    return `${banner.bannerId}-${index}`
  }

  const goTo = (index: number) => {
    if (props.banners.length === 0) return
    activeIndex.value = normalizeIndex(index)
  }

  // The next slide loads ahead, so it never fades in before its art is ready.
  const shouldRenderSlideImage = (index: number) =>
    index === activeIndex.value ||
    loadedSlideIndexes.value.includes(index) ||
    (isMounted.value && index === normalizeIndex(activeIndex.value + 1))

  const getSlideFetchPriority = (index: number) =>
    props.priority && index === activeIndex.value ? 'high' : 'auto'

  const next = () => {
    if (!hasMultipleSlides.value) return
    goTo(activeIndex.value + 1)
  }

  const prev = () => {
    if (!hasMultipleSlides.value) return
    goTo(activeIndex.value - 1)
  }

  useSwipe(carouselRef, {
    threshold: 50,
    onSwipeStart() {
      didSwipe.value = false
    },
    onSwipeEnd(_, direction) {
      if (!hasMultipleSlides.value) return

      if (direction === 'left') {
        didSwipe.value = true
        next()
        return
      }

      if (direction === 'right') {
        didSwipe.value = true
        prev()
      }
    },
  })

  const handleSlideClickCapture = (event: MouseEvent) => {
    if (!didSwipe.value) return
    event.preventDefault()
    event.stopPropagation()
    didSwipe.value = false
  }

  watch(
    () => props.banners.length,
    () => {
      activeIndex.value = normalizeIndex(activeIndex.value)
      loadedSlideIndexes.value = [activeIndex.value]
    }
  )

  watch(activeIndex, (nextIndex) => {
    if (!loadedSlideIndexes.value.includes(nextIndex)) {
      loadedSlideIndexes.value = [...loadedSlideIndexes.value, nextIndex]
    }
  })

  const formattedTime = computed(() => {
    const diffInMs = props.targetTime.getTime() - now.value
    if (diffInMs <= 0) return ''

    const diffInHours = diffInMs / (1000 * 60 * 60)
    const days = Math.floor(diffInHours / 24)
    const hours = Math.floor(diffInHours % 24)
    const intlLocale = intlLocaleMap[locale.value] || 'en-US'
    const parts: string[] = []

    try {
      const dayFormatter = new Intl.NumberFormat(intlLocale, {
        style: 'unit',
        unit: 'day',
        unitDisplay: 'long',
      })
      const hourFormatter = new Intl.NumberFormat(intlLocale, {
        style: 'unit',
        unit: 'hour',
        unitDisplay: 'long',
      })

      if (days > 0) {
        parts.push(dayFormatter.format(days))
      }
      if (hours > 0) {
        parts.push(hourFormatter.format(hours))
      }
    } catch {
      const rtf = new Intl.RelativeTimeFormat(intlLocale, {
        numeric: 'always',
        style: 'long',
      })

      if (days > 0) {
        parts.push(rtf.format(days, 'day').replace(/^in /, ''))
      }
      if (hours > 0) {
        parts.push(rtf.format(hours, 'hour').replace(/^in /, ''))
      }
    }

    return parts.join(' ')
  })

  onMounted(() => {
    now.value = Date.now()
  })
</script>

<style scoped>
  /* The new slide fades in over the old one, which stays opaque until it is
     covered; fading both would let the background flash through. */
  .banner-slide {
    z-index: 0;
    opacity: 0;
    transition: opacity 0s linear 700ms;
    will-change: opacity;
  }

  .banner-slide.is-active {
    z-index: 1;
    opacity: 1;
    transition: opacity 700ms ease-in-out;
  }

  .slide-progress {
    animation: slide-progress 10s linear;
  }

  .banner-carousel:has(:focus-visible) .slide-progress {
    animation-play-state: paused;
  }

  @media (hover: hover) {
    .banner-carousel:hover .slide-progress {
      animation-play-state: paused;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .slide-progress {
      animation: none;
    }
  }

  @keyframes slide-progress {
    from {
      transform: scaleX(0);
    }
  }
</style>
