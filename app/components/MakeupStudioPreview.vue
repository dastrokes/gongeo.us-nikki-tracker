<template>
  <div
    class="preview flex flex-col overflow-hidden rounded-2xl"
    :class="{ surprised: stages.length, restyled }"
    :aria-busy="loading"
  >
    <div
      class="picture relative isolate min-h-0 flex-auto overflow-hidden"
      :class="ready?.frame"
    >
      <Transition name="reveal"
        ><n-skeleton
          v-if="!ready"
          class="absolute! inset-0"
          height="100%"
      /></Transition>
      <!-- The first portrait and its sky fade in as one, already in place. -->
      <Transition name="reveal"
        ><div
          v-if="ready"
          class="absolute inset-0"
        >
          <div
            class="sky"
            :style="focus"
          />
          <div
            class="plate"
            :style="focus"
          >
            <div class="portrait">
              <Transition name="apply"
                ><MakeupStudioImage
                  :key="ready.key"
                  :scene="ready"
                  :portrait="ready"
                  :label="label"
              /></Transition>
              <Transition name="bare"
                ><MakeupStudioImage
                  v-if="bare"
                  :key="bare.key"
                  class="z-2"
                  :scene="bare"
                  :portrait="bare"
              /></Transition>
              <!-- A surprise look goes on piece by piece, over the look before it. -->
              <MakeupStudioImage
                v-for="({ portrait }, i) in stages"
                :key="portrait.key"
                class="stage z-2"
                :style="{ '--turn': i }"
                :scene="portrait"
                :portrait="portrait"
              />
            </div>
          </div></div
      ></Transition>
      <NuxtLinkLocale
        v-if="set && ready && !error"
        :to="getMakeupDetailPath(set)"
        class="look-title overlay absolute top-2 left-2"
      >
        <span class="truncate">{{
          studioSetLabel(t('makeup.' + set + '.name'), locale)
        }}</span><n-icon><ChevronRight /></n-icon>
      </NuxtLinkLocale>
      <MakeupStudioViewer
        v-if="ready && !error"
        :portrait="ready"
        :label="label"
      />
      <slot v-if="ready && !error" />
      <div
        v-if="error"
        role="alert"
        class="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 text-white"
      >
        {{ t('studio.preview_error')
        }}<n-button
          type="primary"
          size="small"
          @click="retry"
          >{{ t('common.retry') }}</n-button
        >
      </div>
      <Transition name="pending">
        <n-spin
          v-if="loading && !error"
          class="absolute top-3 right-3"
          size="small"
          :aria-label="t('common.loading')"
        />
      </Transition>
    </div>
    <!-- The share card's strips, one fixed column per slot. -->
    <ul class="pieces @container flex shrink-0 gap-2 px-2.5">
      <li
        v-for="({ slot, name, outfit, source, to }, i) in columns"
        :key="slot"
        :style="{ '--order': i, '--turn': turnOf(slot) }"
        class="min-w-0 flex-1"
        @pointerenter="$event.pointerType === 'mouse' && preview(slot)"
        @pointerleave="$event.pointerType === 'mouse' && closePreview()"
        @focusin="isKeyboardFocus($event) && preview(slot)"
        @focusout="!opened?.tapped && closePreview()"
        @pointerdown="touched = $event.pointerType === 'touch'"
        @click.capture="touched && tap($event, slot)"
      >
        <component
          :is="to ? NuxtLinkLocale : 'div'"
          :to="to"
          class="group block rounded-md"
        >
          <n-tooltip
            trigger="manual"
            placement="bottom"
            :show="!!to && opened?.slot === slot"
            style="margin-top: 0"
            @clickoutside="closeOutside"
            ><template #trigger
              ><span class="block py-2.5 lg:py-3">
                <span
                  class="relative isolate block h-2.5 rounded-full border border-slate-400/70 lg:h-3 dark:border-slate-500"
                  :class="{ natural: !(slot in strips) }"
                >
                  <Transition name="strip"
                    ><span
                      v-if="slot in strips"
                      :key="strips[slot]"
                      class="strip absolute -inset-px rounded-full bg-slate-300 dark:bg-slate-600"
                      :style="{ backgroundImage: strips[slot] }"
                  /></Transition>
                </span>
                <span
                  class="mt-1 flex items-center gap-0.5 text-[11px] leading-tight font-medium text-[#695869] transition-opacity duration-300 lg:mt-1.5 @min-[22rem]:text-xs dark:text-slate-300"
                  :class="to ? 'group-hover:underline' : 'opacity-70'"
                  aria-hidden="true"
                >
                  <span class="min-w-0 wrap-break-word hyphens-auto">{{
                    te('studio.short.' + slot)
                      ? t('studio.short.' + slot)
                      : t('type.' + slot)
                  }}</span><n-icon
                    v-if="to"
                    class="shrink-0 @max-[17rem]:hidden!"
                    size="8"
                    ><ChevronRight
                  /></n-icon>
                </span> </span
            ></template>
            <component
              :is="opened?.tapped ? NuxtLinkLocale : 'div'"
              :to="opened?.tapped ? to : undefined"
              class="flex min-h-10 items-center gap-2.5"
            >
              <NuxtImg
                v-if="outfit"
                :src="getImageSrc('outfit', outfit.id)"
                alt=""
                class="h-20 w-14 shrink-0 object-contain"
                preset="tallSm"
                sizes="50px"
              />
              <div class="max-w-40">
                <div class="font-medium">{{ name }}</div>
                <div
                  v-if="outfit"
                  class="mt-0.5 text-xs opacity-75"
                >
                  {{ outfit.name }}
                </div>
                <div
                  v-for="line in source"
                  :key="line"
                  class="mt-0.5 text-xs opacity-75"
                >
                  {{ line }}
                </div>
              </div>
              <n-icon
                v-if="opened?.tapped"
                class="shrink-0"
                size="12"
                ><ChevronRight
              /></n-icon>
            </component>
          </n-tooltip>
          <span class="sr-only">{{
            [t('type.' + slot), name, outfit?.name, ...source]
              .filter(Boolean)
              .join(', ')
          }}</span>
        </component>
      </li>
    </ul>
  </div>
</template>
<script setup lang="ts">
  import { ChevronRight } from '@vicons/fa'
  import { promiseTimeout } from '@vueuse/core'
  import {
    studioSlots,
    type StudioSlot,
  } from '~~/shared/utils/makeupStudioAssets'
  const props = defineProps<{
    look: StudioLook
    initialPortrait?: StudioPortrait
    label: string
    set?: number
    surprise?: number
    url: StudioLayerUrl
  }>()
  const { t, te, locale } = useI18n()
  const ready = shallowRef<StudioPortrait>(props.initialPortrait)

  const reducedMotion = usePreferredReducedMotion()
  const loading = ref(false)
  const error = ref(false)
  const emit = defineEmits<{ retry: [] }>()
  const attempt = ref(0)
  function retry() {
    attempt.value++
    emit('retry')
  }
  // A surprise look as it comes together: each stage adds one new piece.
  const stages = shallowRef<{ slot: StudioSlot; portrait: StudioPortrait }[]>(
    []
  )
  const { start: endStages } = useTimeoutFn(
    () => {
      stages.value = []
    },
    1000,
    { immediate: false }
  )
  const turnOf = (slot: StudioSlot) =>
    Math.max(
      0,
      stages.value.findIndex((stage) => stage.slot === slot)
    )
  async function stagesBetween(
    previous: StudioPortrait,
    next: StudioPortrait,
    look: StudioLook
  ) {
    const images = new Map(
      [previous, next].flatMap((portrait) =>
        portrait.layers.map(({ src }, i) => [src, portrait.images[i]!] as const)
      )
    )
    const pieces = { ...previous.pieces }
    const result: typeof stages.value = []
    for (const slot of studioSlots) {
      if (pieces[slot] === look.pieces[slot]) continue
      pieces[slot] = look.pieces[slot]
      const scene = studioComposition(
        { ...look, pieces: { ...pieces } },
        props.url
      )
      const missing = scene.layers.filter(({ src }) => !images.has(src))
      // The skin tone or hairstyle changed as well: there is nothing to build on.
      if (missing.length > 1) return []
      // Face makeup can need the other drawing of lashes that are about to change.
      for (const { src } of missing) images.set(src, await loadStudioImage(src))
      const { lensImages, lensSince } =
        scene.lens.id === next.lens.id ? next : previous
      const stageImages = scene.layers.map(({ src }) => images.get(src)!)
      result.push({
        slot,
        portrait: {
          ...scene,
          images: stageImages,
          lensImages,
          lensSince,
        },
      })
    }
    return result
  }
  // Another hairstyle, hair color or skin changes most of the picture at once.
  const restyled = ref(false)
  let person = ''
  let seen = props.surprise
  watch(
    [() => props.look, attempt],
    async (_, __, onCleanup) => {
      const surprised = props.surprise !== seen
      seen = props.surprise
      let stale = false
      onCleanup(() => {
        stale = true
      })
      error.value = false
      try {
        const previous = ready.value
        const next = studioComposition(props.look, props.url)
        if (previous?.key === next.key) {
          ready.value = { ...previous, ...next }
          return
        }
        loading.value = true
        const portrait = await loadStudioPortrait(next, previous)
        if (stale) return
        const steps =
          surprised && previous && reducedMotion.value !== 'reduce'
            ? await stagesBetween(previous, portrait, props.look).catch(
                () => []
              )
            : []
        if (stale) return
        stages.value = steps
        if (stages.value.length) endStages()
        const { hair, hairColor, tone } = props.look
        const nextPerson = [hair, hairColor, tone].join()
        restyled.value = !!person && nextPerson !== person
        person = nextPerson
        ready.value = portrait
      } catch {
        if (!stale) error.value = true
      } finally {
        if (!stale) loading.value = false
      }
    },
    { immediate: !props.initialPortrait }
  )
  if (props.initialPortrait)
    person = [props.look.hair, props.look.hairColor, props.look.tone].join()

  const { getImageSrc } = imageProvider()
  const { sourceOf } = useStudioSources()
  const NuxtLinkLocale = resolveComponent('NuxtLinkLocale')
  const columns = computed(() =>
    studioSlots.map((slot) => {
      const id = props.look.pieces[slot]
      const source = id ? sourceOf(id) : undefined
      const outfit = source?.outfit
      return {
        slot,
        name: id ? t('item.' + id + '.name') : t('studio.natural'),
        outfit,
        // The outfit stands in for the source.
        source: [!outfit && source?.name, source?.version].filter(
          (line) => !!line
        ),
        to: id ? getMakeupDetailPath(id) : undefined,
      }
    })
  )
  // Hovering a strip fades its makeup to natural and back once.
  const bare = shallowRef<StudioPortrait>()
  const { start: holdBare, stop: releaseBare } = useTimeoutFn(
    () => {
      bare.value = undefined
    },
    900,
    { immediate: false }
  )
  let comparison = 0
  async function compare(slot: StudioSlot) {
    endCompare()
    const { look, url } = props
    if (!look.pieces[slot] || loading.value || reducedMotion.value === 'reduce')
      return
    const current = comparison
    // Passing over the strips should not set off every one of them.
    await promiseTimeout(120)
    if (current !== comparison) return
    try {
      const portrait = await loadStudioPortrait(
        studioComposition(
          { ...look, pieces: { ...look.pieces, [slot]: 0 } },
          url
        ),
        ready.value
      )
      if (current !== comparison) return
      bare.value = portrait
      holdBare()
    } catch {
      // The portrait simply stays as it is.
    }
  }
  function endCompare() {
    comparison++
    releaseBare()
    bare.value = undefined
  }
  // Hover and keyboard focus show a strip's makeup and outfit. On touch the first
  // tap does, and the card it opens is the link.
  const opened = shallowRef<{ slot: StudioSlot; tapped: boolean }>()
  const touched = ref(false)
  const { start: openSoon, stop: cancelOpen } = useTimeoutFn(
    (slot: StudioSlot) => {
      opened.value = { slot, tapped: false }
    },
    100,
    { immediate: false }
  )
  function closePreview() {
    cancelOpen()
    opened.value = undefined
    endCompare()
  }
  function preview(slot: StudioSlot) {
    closePreview()
    openSoon(slot)
    compare(slot)
  }
  function tap(event: MouseEvent, slot: StudioSlot) {
    event.preventDefault()
    const again = opened.value?.slot === slot
    closePreview()
    if (again || !props.look.pieces[slot]) return
    opened.value = { slot, tapped: true }
    compare(slot)
  }
  function closeOutside(event: MouseEvent) {
    // Taps on the strips are handled above.
    if (event.target instanceof Element && event.target.closest('.pieces'))
      return
    if (opened.value?.tapped) closePreview()
  }
  const isKeyboardFocus = (event: FocusEvent) =>
    event.target instanceof Element && event.target.matches(':focus-visible')
  watch(() => props.look, endCompare)
  onBeforeUnmount(endCompare)
  // What each view keeps in sight, in the original 1200 × 1562 portrait: center
  // X, center Y, width, height, and the lowest point to show. Eyes stops above
  // the lips instead of cutting through them.
  const focuses = {
    full: [600, 781, 1200, 1562, 1562],
    face: [596, 875, 1036, 990, 1562],
    eyes: [596, 800, 690, 480, 1105],
  }
  const focus = computed(() => {
    const [x, y, w, h, end] = focuses[ready.value?.frame ?? 'face']
    return {
      '--focus-x': x,
      '--focus-y': y,
      '--focus-w': w,
      '--focus-h': h,
      '--focus-end': end,
    }
  })
  // Slots without makeup have no entry; an entry without colors is a plain strip.
  const strips = shallowRef<Partial<Record<StudioSlot, string>>>({})
  watch(
    ready,
    async (scene, _, onCleanup) => {
      if (!scene) return
      let stale = false
      onCleanup(() => {
        stale = true
      })
      const entries = await Promise.all(
        scene.layers.flatMap(({ slot }) =>
          slot
            ? studioPalette(scene, slot).then(
                (colors) => [slot, stripGradient(colors)] as const,
                // The link still works on a plain strip.
                () => [slot, undefined] as const
              )
            : []
        )
      )
      if (!stale) strips.value = Object.fromEntries(entries)
    },
    { immediate: true }
  )
  function stripGradient(colors: string[]) {
    if (!colors.length) return
    const stops = colors.length > 1 ? colors : [colors[0], colors[0]]
    return 'linear-gradient(90deg, ' + stops.join(', ') + ')'
  }
</script>
<style scoped>
  .pending-enter-active {
    transition: opacity 100ms ease 150ms;
  }
  .pending-enter-from {
    opacity: 0;
  }
  .bare-enter-active,
  .bare-leave-active {
    transition: opacity 450ms ease-in-out;
  }
  .bare-enter-from,
  .bare-leave-to {
    opacity: 0;
  }
  .strip {
    z-index: 1;
  }
  /* New colors sweep over the old ones from the left with a soft edge, one strip
     after another. Removed makeup draws back the same way. */
  @media (prefers-reduced-motion: no-preference) {
    .strip {
      --sweep: 500ms cubic-bezier(0.4, 0, 0.2, 1) calc(var(--order) * 40ms);
      mask: linear-gradient(to right, #000 40%, transparent 60%) 0 0 / 250% 100%
        no-repeat;
    }
    .strip-enter-active {
      transition: mask-position var(--sweep);
    }
    .strip-leave-active {
      z-index: 0;
      /* Stays underneath until the new colors cover it. */
      transition:
        mask-position var(--sweep),
        opacity 550ms step-end calc(var(--order) * 40ms);
    }
    .strip-enter-from,
    .natural > .strip-leave-to {
      mask-position: 100% 0;
    }
    .strip-leave-to {
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    .reveal-enter-active {
      transition: opacity 300ms ease;
    }
    /* The skeleton stays underneath until the portrait covers it. */
    .reveal-leave-active {
      transition: opacity 300ms step-end;
    }
    .reveal-enter-from,
    .reveal-leave-to {
      opacity: 0;
    }
    .apply-enter-active {
      transition: opacity 180ms ease;
      z-index: 1;
    }
    .apply-leave-active {
      transition: opacity 180ms step-end;
    }
    .restyled .apply-enter-active,
    .restyled .apply-leave-active {
      transition-duration: 350ms;
    }
    .apply-enter-from,
    .apply-leave-to {
      opacity: 0;
    }
  }
  /* Five pieces take 0.7s. The finished portrait waits underneath until then. */
  @media (prefers-reduced-motion: no-preference) {
    .stage {
      animation: put-on 320ms ease-in-out calc(var(--turn) * 95ms) both;
    }
    .surprised .apply-enter-active,
    .surprised .apply-leave-active {
      transition: opacity 800ms step-end;
    }
    .surprised .strip {
      --sweep: 400ms cubic-bezier(0.4, 0, 0.2, 1) calc(var(--turn) * 95ms);
    }
    .surprised .strip-leave-active {
      transition:
        mask-position var(--sweep),
        opacity 450ms step-end calc(var(--turn) * 95ms);
    }
  }
  @keyframes put-on {
    from {
      opacity: 0;
    }
  }
  .overlay {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    background: rgb(15 23 42/0.72);
    color: white;
    padding: 0 12px;
    min-height: 38px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 500;
    z-index: 20;
  }
  .overlay:focus-visible {
    outline: 2px solid white;
    outline-offset: -4px;
  }
  .pieces {
    background: rgb(255 250 251);
  }
  .dark .pieces {
    background: rgb(39 42 68);
  }
  .look-title {
    max-width: 90%;
  }
  .preview {
    width: 100%;
    height: var(--preview-height);
  }
  .picture {
    container-type: size;
    aspect-ratio: 1200/1562;
  }
  /* Fit the view's focus area into the picture and center it.
     --unit is the displayed size of one portrait pixel. */
  .plate,
  .sky {
    --unit: calc(
      var(--zoom, 1) * min(100cqw / var(--focus-w), 100cqh / var(--focus-h))
    );
    position: absolute;
    height: calc(1562 * var(--unit));
    top: min(
      0px,
      max(
        100cqh / 2 - (var(--focus-y) + var(--lower, 0)) * var(--unit),
        100cqh - var(--end, var(--focus-end)) * var(--unit)
      )
    );
  }
  /* Continues the portraits' own sky where the picture is wider than they are. */
  .sky {
    inset-inline: 0;
    background: linear-gradient(
      #7899d2,
      #98b6e0 26%,
      #a7c4e7 51%,
      #b8d3ee 77%,
      #bfd9ef
    );
  }
  /* The portrait and what the hair needs beside it, 400 portrait pixels each side.
     The outer half of that is sky, which blends into the one behind it. */
  .plate {
    left: calc(50cqw - (var(--focus-x) + 400) * var(--unit));
    width: calc(2000 * var(--unit));
    --fade: clamp(0px, 50cqw - 1000 * var(--unit), 200 * var(--unit));
    mask-image: linear-gradient(
      to right,
      transparent,
      #000 var(--fade),
      #000 calc(100% - var(--fade)),
      transparent
    );
  }
  .portrait {
    position: absolute;
    inset: 0 20%;
  }
  @media (prefers-reduced-motion: no-preference) {
    .plate,
    .sky {
      transition: 350ms cubic-bezier(0.25, 0.8, 0.3, 1);
      transition-property: left, top, width, height;
    }
  }
  /* Elsewhere the picture is often tall, and the room beyond a close-up would go
     to the hair. Face runs from the hairline to the neck, Eyes from the forehead
     to below the lips, with the eyes in the middle. */
  @media (min-width: 640px) {
    @container (max-aspect-ratio: 16/15) {
      .face > div > .plate,
      .face > div > .sky {
        --zoom: 1.15;
      }
      .eyes > div > .plate,
      .eyes > div > .sky {
        --zoom: 0.97;
        --lower: 115;
        --end: 1265;
      }
    }
  }
  /* Phones spend the picture on the face instead of the hair above it. */
  @media (max-width: 639px) {
    .picture.face {
      --zoom: 1.12;
      --lower: 30;
    }
    /* Tall enough to go from the brows to below the lips. */
    @container (max-aspect-ratio: 16/15) {
      .eyes > div > .plate,
      .eyes > div > .sky {
        --lower: 115;
        --end: 1260;
      }
    }
  }
  @media (max-width: 1023px) {
    .overlay {
      padding-inline: 8px;
    }
  }
  @media (max-height: 540px) and (min-width: 640px) and (max-width: 1023px) {
    .overlay {
      min-height: 34px;
    }
  }
  @media (min-width: 1024px) {
    .preview {
      height: auto;
      /* Keeps the controls below on screen. */
      max-height: max(440px, 100dvh - 263px);
    }
  }
</style>
