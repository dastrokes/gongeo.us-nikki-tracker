// Swipes that start this close to a side belong to the phone's back gesture.
const SCREEN_EDGE = 24

export function usePaginationSwipe(
  grid: Readonly<Ref<HTMLElement | null>>,
  page: Ref<number>,
  pageCount: Ref<number>,
  disabled?: Ref<boolean>
) {
  const { coordsStart, lengthX, lengthY } = useSwipe(grid, {
    threshold: 55,
    onSwipeEnd(event, direction) {
      if (
        disabled?.value ||
        event.type === 'touchcancel' ||
        coordsStart.x < SCREEN_EDGE ||
        coordsStart.x > window.innerWidth - SCREEN_EDGE ||
        Math.abs(lengthX.value) < Math.abs(lengthY.value) * 1.6
      )
        return

      if (direction === 'left' && page.value < pageCount.value) page.value++
      if (direction === 'right' && page.value > 1) page.value--
    },
  })
}
