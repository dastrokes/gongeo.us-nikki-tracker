<template>
  <div
    ref="stageRef"
    class="outfit-stage relative touch-pan-y select-none"
    :class="{ 'is-dragging': isDragging }"
    role="group"
    :aria-label="$t('common.outfits')"
    @pointerdown="handlePointerDown"
    @pointermove="handlePointerMove"
    @pointerup="handlePointerEnd"
    @pointercancel="handlePointerEnd"
    @pointerleave="setPointer(0, 0)"
    @click.capture="handleClickCapture"
    @keydown.left="step(-1)"
    @keydown.right="step(1)"
  >
    <div class="stage-windows relative">
      <div
        v-for="(look, index) in looks"
        :key="look.outfitId"
        class="stage-window group absolute bottom-0 left-1/2"
        :data-distance="Math.round(Math.abs(getOffset(index)))"
        :aria-hidden="index !== activeIndex"
        :style="getWindowStyle(look, index)"
      >
        <div
          class="stage-card absolute"
          :style="{ clipPath: getClipPath(getOffset(index)) }"
        >
          <div class="stage-arch stage-frame h-full w-full p-1.5">
            <div
              class="stage-arch stage-scene relative h-full w-full overflow-hidden"
            >
              <div class="stage-backdrop absolute -inset-5">
                <NuxtImg
                  :src="getImageSrc('bannerThumb', look.bannerId)"
                  preset="bannerThumb"
                  sizes="200px"
                  fit="cover"
                  loading="lazy"
                  alt=""
                  draggable="false"
                  class="h-full w-full object-cover blur-[5px]"
                  :style="getBannerFocalPointStyle(look.bannerId)"
                />
              </div>
              <div class="stage-figure">
                <NuxtImg
                  :src="getImageSrc('outfit', look.outfitId)"
                  preset="tallLg"
                  sizes="200px sm:300px"
                  fit="cover"
                  :loading="index === 0 ? 'eager' : 'lazy'"
                  :fetchpriority="index === 0 ? 'high' : 'auto'"
                  alt=""
                  draggable="false"
                  class="h-full w-full object-cover object-top"
                />
              </div>
              <span
                aria-hidden="true"
                class="stage-veil absolute inset-0"
              >
                <span
                  class="absolute inset-0 bg-violet-100 dark:bg-slate-950"
                />
              </span>
            </div>
          </div>

          <!-- The same art again, in front of the frame: only the head and
               headdress show, so the selected figure steps out of its window -->
          <div
            v-if="!WIDE_OUTFITS.has(look.outfitId)"
            aria-hidden="true"
            class="stage-pop pointer-events-none absolute"
          >
            <div class="stage-figure">
              <NuxtImg
                :src="getImageSrc('outfit', look.outfitId)"
                preset="tallLg"
                sizes="200px sm:300px"
                fit="cover"
                loading="lazy"
                alt=""
                draggable="false"
                class="stage-pop-image h-full w-full object-cover object-top"
              />
            </div>
          </div>

          <span
            class="stage-badge pointer-events-none absolute left-1/2 flex h-6 -translate-x-1/2 items-center rounded-full bg-white px-3 text-xs font-semibold dark:bg-[#2B2A45]"
            :style="{ color: getQualityTextColor(look.quality) }"
          >
            <QualityLabel :quality="look.quality" />
          </span>

          <!-- A side window's first click brings it forward; see the handler -->
          <NuxtLinkLocale
            no-prefetch
            :to="getOutfitDetailPath(look.outfitId)"
            :aria-label="$t(`outfit.${look.outfitId}.name`)"
            :tabindex="index === activeIndex ? undefined : -1"
            class="stage-arch stage-link absolute focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:outline-hidden"
            draggable="false"
            @click.capture="handleWindowClick($event, index)"
          />
        </div>
      </div>
    </div>

    <div
      v-if="activeLook"
      class="relative z-10 mt-6 grid text-center"
      aria-live="polite"
    >
      <Transition name="caption">
        <div
          :key="activeLook.outfitId"
          class="col-start-1 row-start-1 flex min-w-0 flex-col items-center"
        >
          <NuxtLinkLocale
            no-prefetch
            :to="getOutfitDetailPath(activeLook.outfitId)"
            class="max-w-full truncate rounded-md px-2 text-lg/7 font-semibold text-slate-900 transition-colors duration-300 hover:text-rose-600 focus-visible:ring-2 focus-visible:ring-rose-500/70 focus-visible:outline-hidden sm:text-xl/7 dark:text-slate-50 dark:hover:text-rose-300"
          >
            {{ $t(`outfit.${activeLook.outfitId}.name`) }}
          </NuxtLinkLocale>
          <span
            class="flex h-6 w-full max-w-80 items-center justify-center px-7"
          >
            <NuxtLinkLocale
              no-prefetch
              :to="getBannerDetailPath(activeLook.bannerId)"
              class="max-w-full truncate rounded-md px-1 text-sm font-medium text-slate-500 transition-colors duration-300 hover:text-rose-600 focus-visible:ring-2 focus-visible:ring-rose-500/70 focus-visible:outline-hidden dark:text-slate-300 dark:hover:text-rose-300"
            >
              {{ $t(`banner.${activeLook.bannerId}.name`) }}
            </NuxtLinkLocale>
          </span>
        </div>
      </Transition>

      <!-- On the banner line, at a fixed width, so they never move -->
      <div
        v-if="looks.length > 1"
        class="pointer-events-none absolute inset-x-0 bottom-0 mx-auto flex h-6 max-w-80 items-center justify-between *:pointer-events-auto"
      >
        <n-button
          quaternary
          circle
          size="small"
          :aria-label="$t('common.previous')"
          @click="step(-1)"
        >
          <template #icon>
            <n-icon size="14"><ChevronLeft /></n-icon>
          </template>
        </n-button>
        <n-button
          quaternary
          circle
          size="small"
          :aria-label="$t('common.next')"
          @click="step(1)"
        >
          <template #icon>
            <n-icon size="14"><ChevronRight /></n-icon>
          </template>
        </n-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { ChevronLeft, ChevronRight } from '@vicons/fa'

  export interface LandingLook {
    outfitId: string
    bannerId: number
    quality: number
  }

  // Reviewed outfits whose hat, wings or umbrella reach past the arch's
  // shoulders. They stay inside the frame; stepping out would half-cover it.
  const WIDE_OUTFITS = new Set([
    '10019',
    '10081',
    '10105',
    '10154',
    '10177',
    '10195',
    '10290',
    '10300',
    '10353',
    '10398',
    '10529',
  ])

  const props = defineProps<{ looks: LandingLook[] }>()
  const activeIndex = defineModel<number>('activeIndex', { default: 0 })

  const { getImageSrc } = imageProvider()
  const stageRef = ref<HTMLElement | null>(null)
  const activeLook = computed(() => props.looks[activeIndex.value])

  // ── Position ───────────────────────────────────
  // One number drives every window: 1.5 is halfway between looks 1 and 2. It
  // keeps counting past the ends, so the row loops in both directions.
  // Not reactive on purpose: a move changes it every frame, and rendering the
  // component that often drops frames on phones. `setPosition` writes the
  // styles itself; a render in between reads the same current values.
  let position = 0
  let target = 0
  let velocity = 0

  const modulo = (value: number, total: number) =>
    ((value % total) + total) % total

  const getOffset = (index: number) => {
    const total = props.looks.length
    return modulo(index - position + total / 2, total) - total / 2
  }

  // Values for a window 0, 1, 2 and 3 places from the middle.
  const SHIFT = [0, 72, 112, 132]
  const SCALE = [1, 0.8, 0.63, 0.5]
  const VEIL = [0, 0.22, 0.42, 0.6]

  const interpolate = (stops: number[], distance: number) => {
    const last = stops.length - 1
    const from = Math.min(Math.floor(distance), last - 1)
    const progress = Math.min(distance, last) - from
    return stops[from]! + (stops[from + 1]! - stops[from]!) * progress
  }

  // Two neighbours trade depth halfway between places. As they get close, the
  // front one's edge draws back to the middle of the overlap; at the halfway
  // point either order looks the same, so the swap does not flash. A clip is
  // much cheaper to change every frame than a mask.
  const getClipPath = (offset: number) => {
    const distance = Math.abs(offset)
    const isInFront = distance < 0.5 || (distance === 0.5 && offset > 0)
    const progress = isInFront ? Math.max(0, (distance - 0.2) / 0.3) : 0
    const cut = `calc((var(--bleed) + var(--overlap) / 2) * ${progress.toFixed(4)})`
    return offset < 0 ? `inset(0 ${cut} 0 0)` : `inset(0 0 0 ${cut})`
  }

  const getWindowStyle = (look: LandingLook, index: number) => {
    const offset = getOffset(index)
    const distance = Math.abs(offset)
    const side = Math.sign(offset)
    const front = Math.max(0, 1 - distance)

    return {
      '--accent': getQualityColor(look.quality),
      '--distance': distance.toFixed(4),
      // Windows fade before they wrap around to the other side.
      '--reach': Math.min(2, props.looks.length / 2 - 0.5),
      '--shift': `${(side * interpolate(SHIFT, distance)).toFixed(3)}%`,
      '--scale': interpolate(SCALE, distance).toFixed(4),
      '--veil': interpolate(VEIL, distance).toFixed(3),
      '--front': front.toFixed(4),
      '--rise': WIDE_OUTFITS.has(look.outfitId) ? 0 : front.toFixed(4),
      // Fine steps, so the trade happens exactly halfway.
      'z-index': Math.round(4000 - distance * 1000) + (offset > 0 ? 1 : 0),
    }
  }

  const setPosition = (next: number) => {
    position = next

    const windows =
      stageRef.value?.querySelectorAll<HTMLElement>('.stage-window') ?? []
    windows.forEach((element, index) => {
      const look = props.looks[index]
      if (!look) return

      const offset = getOffset(index)
      element.dataset.distance = String(Math.round(Math.abs(offset)))
      for (const [name, value] of Object.entries(getWindowStyle(look, index))) {
        element.style.setProperty(name, String(value))
      }
      const card = element.querySelector<HTMLElement>('.stage-card')
      if (card) card.style.clipPath = getClipPath(offset)
    })
  }

  // ── Movement ───────────────────────────────────
  const reducedMotion = usePreferredReducedMotion()
  const STIFFNESS = 130
  const DAMPING = 2 * Math.sqrt(STIFFNESS)

  // A spring rather than a CSS transition: it can take over from a drag at any
  // point, at the speed the finger left it.
  const { pause: stopSpring, resume: startSpring } = useRafFn(
    ({ delta }) => {
      const seconds = Math.min(delta, 32) / 1000 / 4
      let next = position
      for (let tick = 0; tick < 4; tick++) {
        const pull = (target - next) * STIFFNESS
        velocity += (pull - velocity * DAMPING) * seconds
        next += velocity * seconds
      }

      // Stopping any earlier shows as a small jump on the last frame.
      const isSettled =
        Math.abs(target - next) < 0.00002 && Math.abs(velocity) < 0.0002
      if (isSettled) {
        next = target
        velocity = 0
        stopSpring()
      }
      setPosition(next)
    },
    { immediate: false }
  )

  const moveTo = (next: number) => {
    target = next
    activeIndex.value = modulo(next, props.looks.length)

    if (reducedMotion.value === 'reduce') {
      setPosition(next)
      return
    }
    startSpring()
  }

  const step = (direction: 1 | -1) => {
    if (props.looks.length < 2) return
    moveTo(target + direction)
  }

  const goTo = (index: number) => {
    const total = props.looks.length
    const distance = modulo(index - target + total / 2, total) - total / 2
    moveTo(target + Math.round(distance))
  }

  // ── Dragging ───────────────────────────────────
  const isDragging = ref(false)
  let drag: {
    id: number
    startX: number
    startY: number
    startPosition: number
    startTarget: number
    maxSteps: number
    stepWidth: number
    lastPosition: number
    lastTime: number
  } | null = null
  let didDrag = false

  const setPointer = (x: number, y: number) => {
    stageRef.value?.style.setProperty('--pointer-x', x.toFixed(3))
    stageRef.value?.style.setProperty('--pointer-y', y.toFixed(3))
  }

  // Pixels before a drag starts. Fingers wobble more than a mouse does.
  const MOUSE_SLOP = 6
  const TOUCH_SLOP = 12
  // A slow drag goes to the nearest look. A flick changes it sooner: places per
  // second, and places moved.
  const FLICK_SPEED = 3
  const FLICK_DISTANCE = 0.2

  const clamp = (value: number, limit: number) =>
    Math.max(-limit, Math.min(limit, value))

  // Past the last place a drag may reach, the row gives a little, then holds.
  const resist = (value: number, limit: number) => {
    const extra = Math.abs(value) - limit
    if (extra <= 0) return value
    return Math.sign(value) * (limit + 0.15 * (1 - Math.exp(-extra * 2)))
  }

  const handlePointerDown = (event: PointerEvent) => {
    didDrag = false
    if (event.button !== 0 || !event.isPrimary || props.looks.length < 2) return

    const stageWindow =
      stageRef.value?.querySelector<HTMLElement>('.stage-window')
    const windowWidth = stageWindow?.offsetWidth ?? 200
    const spread = stageWindow
      ? Number(getComputedStyle(stageWindow).getPropertyValue('--spread')) || 1
      : 1
    const isMouse = event.pointerType === 'mouse'
    drag = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startPosition: position,
      startTarget: target,
      // One swipe, one look.
      maxSteps: isMouse ? props.looks.length : 1,
      // The middle window stays under the finger.
      stepWidth: (windowWidth * SHIFT[1]! * spread) / 100,
      lastPosition: position,
      lastTime: event.timeStamp,
    }
  }

  const handlePointerMove = (event: PointerEvent) => {
    if (!stageRef.value) return

    if (event.pointerType === 'mouse' && !isDragging.value) {
      const rect = stageRef.value.getBoundingClientRect()
      setPointer(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        ((event.clientY - rect.top) / rect.height) * 2 - 1
      )
    }

    if (!drag || event.pointerId !== drag.id) return

    if (!isDragging.value) {
      // Released outside the stage, before the pointer was captured.
      if (event.buttons === 0) {
        drag = null
        return
      }

      const moveX = Math.abs(event.clientX - drag.startX)
      const moveY = Math.abs(event.clientY - drag.startY)
      const isMouse = event.pointerType === 'mouse'
      // A slanted touch is more likely a page scroll.
      if (moveX < (isMouse ? MOUSE_SLOP : TOUCH_SLOP)) return
      if (moveX < moveY * (isMouse ? 1 : 1.5)) return

      stopSpring()
      velocity = 0
      isDragging.value = true
      didDrag = true
      // Start from here, so passing the threshold does not cause a jump.
      drag.startX = event.clientX
      drag.startPosition = position
      drag.lastPosition = position
      drag.lastTime = event.timeStamp
      stageRef.value.setPointerCapture(event.pointerId)
      return
    }

    const elapsed = Math.max(1, event.timeStamp - drag.lastTime) / 1000
    setPosition(
      drag.startPosition +
        resist((drag.startX - event.clientX) / drag.stepWidth, drag.maxSteps)
    )
    const speed = (position - drag.lastPosition) / elapsed
    velocity = velocity * 0.6 + speed * 0.4
    drag.lastPosition = position
    drag.lastTime = event.timeStamp

    // A touch moves one place at most, so its caption waits for the release.
    if (event.pointerType === 'mouse') {
      activeIndex.value = modulo(Math.round(position), props.looks.length)
    }
  }

  const handlePointerEnd = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.id) return

    const { startPosition, startTarget, maxSteps, lastTime } = drag
    drag = null
    if (!isDragging.value) return
    isDragging.value = false

    // Held still before letting go: no flick.
    if (event.timeStamp - lastTime > 80) velocity = 0
    velocity = clamp(velocity, 8)

    // The browser took over, usually to scroll the page: put the look back.
    if (event.type === 'pointercancel') {
      velocity = 0
      moveTo(startTarget)
      return
    }

    const travelled = position - startPosition
    const distance = Math.abs(travelled)
    const direction = Math.sign(travelled)
    const isFlick =
      distance > FLICK_DISTANCE && velocity * direction > FLICK_SPEED
    const steps = isFlick
      ? Math.max(1, Math.round(distance))
      : Math.round(distance)
    moveTo(startTarget + direction * Math.min(steps, maxSteps))
  }

  // A drag that ends over a link must not follow it.
  const handleClickCapture = (event: MouseEvent) => {
    if (!didDrag) return
    didDrag = false
    event.preventDefault()
    event.stopPropagation()
  }

  const handleWindowClick = (event: MouseEvent, index: number) => {
    const opensNewTab =
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey
    if (index === activeIndex.value || opensNewTab) return

    event.preventDefault()
    event.stopImmediatePropagation()
    goTo(index)
  }
</script>

<style scoped>
  .outfit-stage {
    --pointer-x: 0;
    --pointer-y: 0;

    container-type: inline-size;
  }

  .is-dragging,
  .is-dragging :deep(*) {
    cursor: grabbing;
  }

  /* Sized from the stage itself, so the fan keeps its proportions. The space
     on top is for the headdress that rises above the arch. */
  .stage-windows {
    --window-width: clamp(10rem, 32cqw, 13.5rem);
    --spread: 1;
    /* Room around a card for its glow and headdress. */
    --bleed: 4rem;
    --max-reach: 2;

    /* The cards stack among themselves, never over menus or popups. */
    isolation: isolate;
    height: calc(var(--window-width) * 1.63);
  }

  /* Too narrow for five: show three, a little closer together. */
  @container (max-width: 28rem) {
    .stage-windows {
      --spread: 0.88;
      --max-reach: 1;
    }

    .stage-window[data-distance='2'] {
      visibility: hidden;
    }
  }

  .stage-window {
    width: var(--window-width);
    height: calc(var(--window-width) * 1.5);
    opacity: calc(
      (min(var(--reach), var(--max-reach)) + 0.45 - var(--distance)) / 0.4
    );
    transform: translateX(calc(-50% + var(--shift) * var(--spread)))
      scale(var(--scale));
    transform-origin: 50% 100%;
    /* Keeps its own layer, or the art jumps a pixel when the move ends. */
    will-change: transform, opacity;
  }

  .stage-window:not(
    [data-distance='0'],
    [data-distance='1'],
    [data-distance='2']
  ) {
    visibility: hidden;
  }

  /* Larger than the window, so the dissolve covers the glow too. */
  .stage-card {
    /* Neighbours always overlap by this much: half of each (1 + 0.8) minus the
       0.72 between their centres. */
    --overlap: calc(
      (0.9 - 0.72 * var(--spread)) * var(--window-width) / var(--scale)
    );

    inset: calc(var(--bleed) * -1);
    padding: var(--bleed);
    pointer-events: none;
  }

  .stage-link {
    inset: var(--bleed);
    pointer-events: auto;
  }

  .stage-pop {
    inset: calc(var(--bleed) + 0.375rem);
  }

  /* A true half circle on top of a 2:3 box; rounded-t-full would flatten the
     bottom corners. */
  .stage-arch {
    border-radius: 50% 50% 1.25rem 1.25rem / 33.33% 33.33% 1.25rem 1.25rem;
  }

  /* The frame takes a hint of the outfit's rarity. */
  .stage-frame {
    --frame: #fff;

    background: var(--frame);
    box-shadow:
      0 0 0 1px color-mix(in srgb, var(--accent) 38%, var(--frame)),
      0 12px 28px color-mix(in srgb, var(--accent) 16%, transparent);
  }

  :global(.dark .stage-frame) {
    --frame: #4a4670;
  }

  .stage-scene {
    background: linear-gradient(
      color-mix(in srgb, var(--accent) 45%, #fff),
      color-mix(in srgb, var(--accent) 12%, #fff)
    );
  }

  :global(.dark .stage-scene) {
    background: linear-gradient(
      color-mix(in srgb, var(--accent) 45%, #1e2035),
      #1e2035
    );
  }

  /* The position sets the outer opacity every frame; hover eases the inner one,
     so a window sliding under a still pointer does not flash. */
  .stage-veil {
    opacity: var(--veil);
  }

  .stage-veil > span {
    transition: opacity 300ms ease-out;
  }

  /* `transform` follows the position; `translate` drifts with the pointer. */
  .stage-figure {
    position: absolute;
    /* Runs past the bottom: the art's last row is half transparent and the
       pointer lifts it a little, so the backdrop would show as a seam. */
    inset: 0 0 -6px;
    transform: translateY(calc((1 - var(--rise)) * 5%))
      scale(calc(1.03 + var(--rise) * 0.07));
    transform-origin: 50% 100%;
    translate: calc(var(--pointer-x) * -3px) calc(var(--pointer-y) * -2px);
    will-change: transform;
    transition: translate 400ms ease-out;
  }

  .stage-backdrop {
    translate: calc(var(--pointer-x) * 5px) calc(var(--pointer-y) * 3px);
    will-change: transform;
    transition: translate 400ms ease-out;
  }

  .stage-pop {
    opacity: calc(var(--front) * 2 - 1);
  }

  /* A taller copy of the arch: wide art fades at the frame's shoulders and only
     what stands above the middle rises past it. */
  .stage-pop-image {
    mask-image:
      linear-gradient(transparent, #000 3%, #000 34%, transparent 42%),
      radial-gradient(ellipse 45% 48% at 50% 42%, #000 88%, transparent 100%);
    mask-composite: intersect;
  }

  .stage-badge {
    bottom: calc(var(--bleed) - 0.75rem);
    box-shadow:
      0 0 0 1px color-mix(in srgb, var(--accent) 38%, transparent),
      0 4px 12px color-mix(in srgb, var(--accent) 22%, transparent);
    opacity: calc(var(--front) * 2 - 1);
  }

  @media (hover: hover) {
    .stage-window:not([data-distance='0']):hover .stage-veil > span {
      opacity: 0.35;
    }
  }

  .caption-enter-active,
  .caption-leave-active {
    transition:
      opacity 260ms ease,
      translate 260ms ease-out;
  }

  .caption-enter-from {
    opacity: 0;
    translate: 0 6px;
  }

  .caption-leave-to {
    opacity: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    .stage-veil > span,
    .stage-figure,
    .stage-backdrop,
    .caption-enter-active,
    .caption-leave-active {
      translate: none;
      transition: none;
    }
  }
</style>
