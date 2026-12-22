export interface DeferredSectionRenderOptions {
  rootMargin?: string
  threshold?: number
}

export const useDeferredSectionRender = (
  target: Ref<HTMLElement | null>,
  options: DeferredSectionRenderOptions = {}
) => {
  const shouldRender = ref(false)
  // The page scrolls inside the layout, and a margin only counts for the
  // observer's own root, not for a scroller inside the window.
  const root = shallowRef<HTMLElement | null>(null)
  let stopObserver: (() => void) | null = null

  const renderNow = () => {
    if (shouldRender.value) return

    shouldRender.value = true
    stopObserver?.()
  }

  const { stop } = useIntersectionObserver(
    target,
    (entries) => {
      if (entries[0]?.isIntersecting) {
        renderNow()
      }
    },
    {
      root,
      rootMargin: options.rootMargin ?? '400px',
      threshold: options.threshold ?? 0,
    }
  )
  stopObserver = stop

  onMounted(() => {
    root.value =
      target.value?.closest<HTMLElement>('.app-layout-native-scrollbar') ?? null

    if (!('IntersectionObserver' in window)) {
      renderNow()
    }
  })

  onUnmounted(() => {
    stopObserver?.()
  })

  return {
    shouldRender,
    renderNow,
  }
}
