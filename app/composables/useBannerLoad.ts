export interface UseBannerLoadOptions {
  allBanners: Ref<Banner[]>
  batchSize?: number
  initialBatchSize?: number
  scrollThreshold?: number
  /**
   * The rendered rows, in order. Used to keep the visible rows still when
   * newer banners are added above them.
   */
  getRowElements?: () => HTMLElement[]
}

export interface UseBannerLoadReturn {
  displayedBanners: Readonly<Ref<Banner[]>>
  isLoading: Ref<boolean>
  hasMoreAbove: Readonly<Ref<boolean>>
  reset: () => void
  /**
   * Shows a short window of rows around the banner instead of every row
   * above it; the rest above load as the user scrolls up.
   */
  loadAroundBanner: (bannerId: number) => Promise<void>
  observerTarget: Ref<HTMLElement | null>
  topObserverTarget: Ref<HTMLElement | null>
}

// How long to hold off loading rows above after jumping to a banner, so a
// smooth scroll to it is not interrupted by the position correction.
const ABOVE_LOAD_HOLD_MS = 1000

const getScrollContainer = (element: HTMLElement): HTMLElement | null => {
  let current = element.parentElement
  while (current) {
    const { overflowY } = getComputedStyle(current)
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      current.scrollHeight > current.clientHeight
    ) {
      return current
    }
    current = current.parentElement
  }
  return (document.scrollingElement as HTMLElement | null) ?? null
}

export function useBannerLoad(
  options: UseBannerLoadOptions
): UseBannerLoadReturn {
  const {
    allBanners,
    batchSize = 4,
    initialBatchSize = batchSize,
    scrollThreshold = 500,
    getRowElements,
  } = options

  // The rows shown are allBanners[startIndex, endIndex).
  const startIndex = ref(0)
  const endIndex = ref(0)
  const isLoading = ref(false)
  const observerTarget = ref<HTMLElement | null>(null)
  const topObserverTarget = ref<HTMLElement | null>(null)
  let holdAboveUntil = 0
  let holdTimer: ReturnType<typeof setTimeout> | null = null

  const displayedBanners = computed(() =>
    allBanners.value.slice(startIndex.value, endIndex.value)
  )
  const hasMore = computed(() => endIndex.value < allBanners.value.length)
  const hasMoreAbove = computed(() => startIndex.value > 0)

  const loadMore = () => {
    if (isLoading.value || !hasMore.value) return
    endIndex.value = Math.min(
      endIndex.value + batchSize,
      allBanners.value.length
    )
  }

  const loadInitialBatch = () => {
    if (endIndex.value > 0) return
    startIndex.value = 0
    endIndex.value = Math.min(initialBatchSize, allBanners.value.length)
  }

  const reset = () => {
    startIndex.value = 0
    endIndex.value = Math.min(initialBatchSize, allBanners.value.length)
  }

  const isNearViewport = (element: HTMLElement | null) => {
    if (!element) return false
    const rect = element.getBoundingClientRect()
    return (
      rect.bottom >= -scrollThreshold &&
      rect.top <= window.innerHeight + scrollThreshold
    )
  }

  // Prepend the next newer batch, then scroll by however far the first
  // visible row moved, so nothing on screen jumps. Browsers that already
  // anchor the scroll position leave that distance at zero.
  const loadPrevious = async () => {
    if (isLoading.value || !hasMoreAbove.value) return
    if (Date.now() < holdAboveUntil) return
    isLoading.value = true

    const anchor = getRowElements?.().find(
      (row) => row.getBoundingClientRect().bottom > 0
    )
    const anchorTop = anchor?.getBoundingClientRect().top

    startIndex.value = Math.max(0, startIndex.value - batchSize)
    await nextTick()

    if (anchor && anchorTop !== undefined && anchor.isConnected) {
      const shift = anchor.getBoundingClientRect().top - anchorTop
      const container = getScrollContainer(anchor)
      if (container && Math.abs(shift) > 0.5) container.scrollTop += shift
    }

    isLoading.value = false

    // The observer only reports changes, so keep going while the top is
    // still close (short rows, tall screens).
    if (isNearViewport(topObserverTarget.value)) {
      requestAnimationFrame(() => void loadPrevious())
    }
  }

  const holdAboveLoading = () => {
    holdAboveUntil = Date.now() + ABOVE_LOAD_HOLD_MS
    if (holdTimer) clearTimeout(holdTimer)
    holdTimer = setTimeout(() => {
      holdTimer = null
      if (isNearViewport(topObserverTarget.value)) void loadPrevious()
    }, ABOVE_LOAD_HOLD_MS + 50)
  }

  const loadAroundBanner = async (bannerId: number) => {
    const targetIndex = allBanners.value.findIndex(
      (banner) => banner.bannerId === bannerId
    )
    if (targetIndex === -1) return
    if (targetIndex >= startIndex.value && targetIndex < endIndex.value) return

    // One row above for context, a batch below to fill the screen.
    holdAboveLoading()
    startIndex.value = Math.max(0, targetIndex - 1)
    endIndex.value = Math.min(
      allBanners.value.length,
      targetIndex + Math.max(batchSize, 2)
    )
    await nextTick()
  }

  const { stop } = useIntersectionObserver(
    observerTarget,
    (entries) => {
      const entry = entries[0]
      if (entry?.isIntersecting && !isLoading.value && hasMore.value) {
        loadMore()
      }
    },
    {
      rootMargin: `${scrollThreshold}px`,
      threshold: 0.1,
    }
  )

  // The layout's scroll-to-top button: when rows above are held back, show
  // the same number of rows from the newest instead of rendering every row
  // in between. Keeping the count keeps the page height, so the smooth
  // scroll that follows is not cut short and ends on the newest banner.
  useEventListener(
    () => (import.meta.client ? window : null),
    'app:scroll-to-top',
    () => {
      if (startIndex.value === 0) return
      const count = Math.max(
        endIndex.value - startIndex.value,
        initialBatchSize
      )
      startIndex.value = 0
      endIndex.value = Math.min(count, allBanners.value.length)
    }
  )

  const { stop: stopTop } = useIntersectionObserver(
    topObserverTarget,
    (entries) => {
      if (entries[0]?.isIntersecting) void loadPrevious()
    },
    {
      rootMargin: `${scrollThreshold}px`,
      threshold: 0,
    }
  )

  watch(
    () => allBanners.value.length,
    () => {
      loadInitialBatch()
    },
    { immediate: true }
  )

  onUnmounted(() => {
    stop()
    stopTop()
    if (holdTimer) clearTimeout(holdTimer)
  })

  return {
    displayedBanners,
    isLoading,
    hasMoreAbove,
    reset,
    loadAroundBanner,
    observerTarget,
    topObserverTarget,
  }
}
