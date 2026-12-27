export interface TimelineRun {
  start: string
  begin: number
  finish: number
  month: string
  caption: string
  title: string
  dates: string
  style: { left: string; width: string }
  gap: { days: number; begin: number } | null
}

export type TimelineView = ReturnType<typeof useTimelineWindow>['view']

// All rows, the date axis and the grid share a single time window. Only the
// plotted part of a row moves, leaving the page's vertical scroll native.
export function useTimelineWindow(origin: number, end: ComputedRef<number>) {
  const presets = [6, 12, 24, 0] as const
  type Range = (typeof presets)[number]
  const history = computed(() => end.value - origin)
  const range = ref<Range>(24)
  const span = computed(() => {
    if (!range.value) return history.value
    const date = new Date(end.value)
    const month = date.getUTCMonth() - range.value
    const year = date.getUTCFullYear()
    const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
    const from = Date.UTC(year, month, Math.min(date.getUTCDate(), lastDay))
    return Math.min(end.value - from, history.value)
  })
  const limit = computed(() => end.value - span.value)
  // `start` and `shown` are what is on screen; `goal` is where the window
  // settles, so repeated clicks add up while it is still moving.
  const start = ref(limit.value)
  const shown = ref(span.value)
  const goal = ref(start.value)
  const finish = computed(() => start.value + shown.value)
  const zoomed = computed(() => limit.value > origin)
  const axis = ref<HTMLElement>()
  const { width } = useElementSize(axis)
  const reducedMotion = usePreferredReducedMotion()
  const clamp = (value: number) =>
    Math.max(origin, Math.min(limit.value, value))
  let frame: number | undefined
  let gliding = false
  function cancelFrame() {
    if (frame !== undefined) cancelAnimationFrame(frame)
    frame = undefined
    gliding = false
  }
  onScopeDispose(cancelFrame)
  function panTo(value: number) {
    cancelFrame()
    goal.value = clamp(value)
    start.value = goal.value
    shown.value = span.value
  }
  watch(end, (_, previous) => {
    const latest = goal.value + shown.value >= previous
    panTo(latest ? limit.value : goal.value)
  })
  // Ease the position and zoom together so a pinned edge stays in place.
  function glideTo(value: number) {
    if (reducedMotion.value === 'reduce') return panTo(value)
    cancelFrame()
    goal.value = clamp(value)
    const from = { start: start.value, span: shown.value }
    const to = { start: goal.value, span: span.value }
    if (from.start === to.start && from.span === to.span) return
    gliding = true
    let began: number | undefined
    const step = (time: number) => {
      began ??= time
      const progress = Math.min(1, (time - began) / 600)
      if (progress === 1) return panTo(to.start)
      const eased = 1 - (1 - progress) ** 3
      start.value = from.start + (to.start - from.start) * eased
      shown.value = from.span + (to.span - from.span) * eased
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
  }
  // Direct input takes over from wherever the animation has reached.
  function interrupt() {
    if (gliding) panTo(start.value)
  }
  // Coalesce high-frequency pointer events, keeping the full wheel distance.
  function schedulePan(value: number) {
    interrupt()
    goal.value = clamp(value)
    if (frame !== undefined) return
    frame = requestAnimationFrame(() => {
      frame = undefined
      start.value = goal.value
    })
  }
  function setRange(value: Range) {
    const left = goal.value === origin
    const right = goal.value === limit.value
    const center = goal.value + span.value / 2
    range.value = value
    if (left || right) glideTo(right ? limit.value : origin)
    else glideTo(center - span.value / 2)
  }
  function page(direction: -1 | 1) {
    glideTo(goal.value + direction * span.value)
  }
  function reveal(time: number) {
    glideTo(time - span.value / 2)
  }
  // Position on the full-width plot, independent of the visible window.
  const place = (from: number, to: number) => ({
    left: `${(100 * (from - origin)) / history.value}%`,
    width: `${(100 * (to - from)) / history.value}%`,
  })
  // Keep the off-screen chevrons clear of any bars at the viewport edges.
  const edgeInset = computed(
    () => (16 * shown.value) / Math.max(1, width.value)
  )
  // Handed to each row as refs, so a pan updates the rows without re-rendering
  // the page around them.
  const view = { start, finish, range, zoomed, edgeInset, place }
  const plotStyle = computed(() => ({
    '--plot-width': `${(100 * history.value) / shown.value}%`,
    '--plot-offset': `${(100 * (origin - start.value)) / history.value}%`,
  }))

  // A drag must not fire the surrounding row's expand action on release.
  let drag: { id: number; x: number; time: number } | undefined
  let moved = false
  function pointerdown(event: PointerEvent) {
    moved = false
    if (!zoomed.value || !event.isPrimary || event.button !== 0) return
    drag = {
      id: event.pointerId,
      x: event.clientX,
      time: goal.value,
    }
    const target = event.currentTarget as HTMLElement
    target.setPointerCapture(event.pointerId)
  }
  function pointermove(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id || !width.value) return
    const delta = drag.x - event.clientX
    if (!moved && Math.abs(delta) < 5) return
    if (!moved) {
      interrupt()
      drag.time = goal.value
    }
    moved = true
    schedulePan(drag.time + (delta * span.value) / width.value)
  }
  function release() {
    drag = undefined
  }
  function click(event: MouseEvent) {
    if (moved && event.detail) event.stopPropagation()
    moved = false
  }
  function wheel(event: WheelEvent) {
    if (!zoomed.value || !width.value || event.ctrlKey || event.metaKey) return
    const delta = event.shiftKey ? event.deltaX || event.deltaY : event.deltaX
    if (!delta || (!event.shiftKey && Math.abs(delta) < Math.abs(event.deltaY)))
      return
    event.preventDefault()
    const unit =
      event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? width.value : 1
    interrupt()
    schedulePan(goal.value + (delta * unit * span.value) / width.value)
  }
  const panEvents = {
    pointerdown,
    pointermove,
    pointerup: release,
    pointercancel: release,
    lostpointercapture: release,
    click,
    wheel,
  }
  return {
    axis,
    width,
    presets,
    range,
    setRange,
    span: shown,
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
  }
}
