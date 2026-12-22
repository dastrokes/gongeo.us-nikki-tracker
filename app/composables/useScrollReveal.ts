// Longer than the transition in global.css, delay included.
const REVEAL_DURATION = 1200

/**
 * Fades in each target the first time it scrolls into view; global.css has the
 * styles. Only what is still below the screen gets hidden, so nothing flashes
 * on load and the page stays readable without JavaScript.
 */
export const useScrollReveal = (
  getTargets: () => Iterable<HTMLElement | null>
) => {
  let observer: IntersectionObserver | null = null

  onMounted(() => {
    // The page may already handle a target its section also asks for.
    const waiting = [...getTargets()].filter(
      (element): element is HTMLElement =>
        element !== null &&
        !element.dataset.reveal &&
        element.getBoundingClientRect().top >= window.innerHeight
    )
    if (!waiting[0] || !('IntersectionObserver' in window)) return

    const activeObserver = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, boundingClientRect, target } of entries) {
          // Also show what a jump down the page has skipped past.
          if (!isIntersecting && boundingClientRect.top > 0) continue

          activeObserver.unobserve(target)
          const element = target as HTMLElement
          element.dataset.reveal = 'shown'
          window.setTimeout(() => {
            delete element.dataset.reveal
          }, REVEAL_DURATION)
        }
      },
      {
        root: waiting[0].closest('.app-layout-native-scrollbar'),
        rootMargin: '0px 0px -15% 0px',
      }
    )
    observer = activeObserver

    for (const element of waiting) {
      element.dataset.reveal = 'waiting'
      activeObserver.observe(element)
    }
  })

  onBeforeUnmount(() => observer?.disconnect())
}
