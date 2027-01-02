<template>
  <span
    class="absolute inset-0 block"
    :class="{ 'overflow-hidden': crop }"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="!label && !failed"
    @pointerenter="hovered = $event.pointerType === 'mouse'"
    @pointerleave="hovered = false"
  >
    <span
      v-if="crop && failed"
      class="absolute inset-0 grid place-items-center p-1 text-center text-xs"
      ><span
        >{{ t('studio.preview_error')
        }}<span class="block underline">{{ t('common.retry') }}</span></span
      ></span
    ><n-skeleton
      v-else-if="crop && !loaded"
      height="100%"
    />
    <span
      ref="canvas"
      class="canvas absolute isolate block"
      :class="{ invisible: crop && !loaded }"
      :style="style"
    >
      <canvas
        v-if="portrait && !useLayers"
        ref="plate"
        :width="scene.width + 2 * scene.margin"
        :height="scene.height"
        :style="plateStyle"
        class="pointer-events-none absolute h-full max-w-none"
        @contextlost="useLayers = true"
      />
      <template v-else>
        <template
          v-for="(layer, i) in scene.layers"
          :key="layer.src"
        >
          <img
            :src="layer.src"
            :style="layer.style"
            alt=""
            draggable="false"
            :loading="label ? 'eager' : 'lazy'"
            class="layer pointer-events-none absolute max-w-none select-none"
            @load="check"
            @error="check"
          />
          <template v-if="lensPhase && i === scene.lens.layer">
            <img
              v-for="(src, color) in scene.lens.colors"
              :key="src"
              :src="src"
              :style="{ ...layer.style, opacity: colorOpacity(color + 1) }"
              alt=""
              draggable="false"
              class="pointer-events-none absolute max-w-none select-none"
            />
          </template>
        </template>
      </template>
      <img
        v-for="effect in scene.effects"
        :key="effect.id"
        :src="effectSrc(effect)"
        :style="effect.style"
        alt=""
        draggable="false"
        :loading="crop ? 'lazy' : 'eager'"
        class="pointer-events-none absolute max-w-none select-none"
      />
    </span>
  </span>
</template>
<script setup lang="ts">
  import type { StudioSlot } from '~~/shared/utils/makeupStudioAssets'
  type Props = {
    scene: ReturnType<typeof studioComposition>
    portrait?: StudioPortrait
    label?: string
    crop?: StudioSlot | 'fullMakeup'
  }
  const props = defineProps<Props>()
  const canvas = useTemplateRef('canvas')
  const plate = useTemplateRef('plate')
  const useLayers = ref(false)
  // Composite the main preview before scaling so eye layers can't round
  // to different device pixels. Thumbnails and the backdrop stay lazy.
  function draw(
    ctx: CanvasRenderingContext2D,
    portrait: StudioPortrait,
    lensImage?: CanvasImageSource
  ) {
    const { width, height, margin, images, lens } = portrait
    ctx.clearRect(-margin, 0, width + 2 * margin, height)
    drawStudioLayers(
      ctx,
      portrait,
      images.map((image, i) =>
        lensImage && i === lens.layer ? lensImage : image
      )
    )
  }
  const plateStyle = computed(() => {
    const { width, margin } = props.scene
    return {
      left: (-margin / width) * 100 + '%',
      width: (1 + (2 * margin) / width) * 100 + '%',
    }
  })
  const reducedMotion = usePreferredReducedMotion()
  const moves = computed(() => reducedMotion.value !== 'reduce')
  // The portrait's particles always move, those on a tile of face makeup while the
  // pointer is on it. Other tiles show a still: most of the particles are outside.
  const hovered = ref(false)
  function effectSrc({
    still,
    loop,
    hover,
  }: Props['scene']['effects'][number]) {
    if (!moves.value) return still
    if (!props.crop) return loop
    return (props.crop === 'baseMakeup' && hovered.value && hover) || still
  }
  watchPostEffect((onCleanup) => {
    const { portrait } = props
    if (!portrait || !plate.value) return
    const ctx = plate.value.getContext('2d')
    if (!ctx) {
      useLayers.value = true
      return
    }
    ctx.setTransform(1, 0, 0, 1, portrait.margin, 0)
    draw(ctx, portrait)
    if (portrait.lensImages.length && moves.value)
      onCleanup(changeLens(ctx, portrait))
  })
  // As in the game: a lens holds each color for a second and takes another to
  // fade to the next.
  function lensPhaseAt(since: number, colors: number) {
    const time = Math.max(0, performance.now() - since) / 2000
    return {
      from: Math.floor(time) % colors,
      share: Math.max(0, (time % 1) * 2 - 1),
    }
  }
  // A tile of such a lens does the same while the pointer is on it.
  const lensPhase = shallowRef<ReturnType<typeof lensPhaseAt>>()
  watch(hovered, async (_, __, onCleanup) => {
    const { colors } = props.scene.lens
    if (
      !hovered.value ||
      props.crop !== 'contactLenses' ||
      !colors.length ||
      !moves.value
    )
      return
    let frame = 0
    let left = false
    onCleanup(() => {
      left = true
      cancelAnimationFrame(frame)
      lensPhase.value = undefined
    })
    try {
      await Promise.all(colors.map(loadStudioImage))
    } catch {
      // The tile simply keeps its first color.
      return
    }
    const since = performance.now()
    const step = () => {
      if (left) return
      lensPhase.value = lensPhaseAt(since, colors.length + 1)
      frame = requestAnimationFrame(step)
    }
    step()
  })
  // Each color lies over the one before it; the last fades out to the first.
  function colorOpacity(color: number) {
    if (!lensPhase.value) return 0
    const { from, share } = lensPhase.value
    if (color === from)
      return color === props.scene.lens.colors.length ? 1 - share : 1
    return color === from + 1 ? share : 0
  }
  // On the portrait only the eyes are redrawn: composed on their own, then
  // painted over the portrait. Clearing or clipping it there left a see-through
  // line at the edge on Firefox for Android.
  function changeLens(ctx: CanvasRenderingContext2D, portrait: StudioPortrait) {
    const { images, lens, lensImages, lensSince, layers } = portrait
    const colors = [images[lens.layer]!, ...lensImages]
    const { rect } = layers[lens.layer]!
    const [left, top, width, height] = rect
    const createContext = () => {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      return canvas.getContext('2d')
    }
    const mixer = createContext()
    const eyes = createContext()
    if (!mixer || !eyes) return () => {}
    eyes.translate(-left, -top)
    let shown = 0
    let frame = 0
    const step = () => {
      const { from, share } = lensPhaseAt(lensSince, colors.length)
      if (from + share !== shown) {
        shown = from + share
        // Added up instead of layered, so the soft edge of the eye stays the same.
        mixer.clearRect(0, 0, width, height)
        mixer.globalAlpha = 1 - share
        mixer.drawImage(colors[from]!, 0, 0, width, height)
        mixer.globalCompositeOperation = 'lighter'
        mixer.globalAlpha = share
        mixer.drawImage(
          colors[(from + 1) % colors.length]!,
          0,
          0,
          width,
          height
        )
        mixer.globalCompositeOperation = 'source-over'
        mixer.globalAlpha = 1
        draw(eyes, portrait, mixer.canvas)
        ctx.drawImage(eyes.canvas, left, top)
      }
      frame = requestAnimationFrame(step)
    }
    step()
    return () => cancelAnimationFrame(frame)
  }
  const { t } = useI18n()
  const failed = ref(false)
  const loaded = ref(false)
  function check() {
    if (!props.crop || !canvas.value) return
    const images = Array.from(
      canvas.value.querySelectorAll<HTMLImageElement>('.layer')
    )
    failed.value = images.some((img) => img.complete && !img.naturalWidth)
    loaded.value = !failed.value && images.every((img) => img.complete)
  }
  watch(
    () => props.scene.key,
    () => {
      if (props.crop) {
        failed.value = false
        loaded.value = false
        nextTick(check)
      }
    }
  )
  onMounted(() => {
    if (props.crop) check()
  })
  // Center X, center Y and visible width in the original 1200 × 1562 portrait.
  const crops: Record<StudioSlot | 'fullMakeup', [number, number, number]> = {
    fullMakeup: [596, 922, 1040],
    baseMakeup: [596, 908, 808],
    eyebrows: [395, 694, 430],
    eyelashes: [376, 808, 384],
    contactLenses: [380, 826, 298],
    lips: [588, 1162, 324],
  }
  const style = computed(() => {
    if (!props.crop) return
    const [x, y, w] = crops[props.crop]
    return {
      width: (props.scene.width / w) * 100 + '%',
      top: '50%',
      left: '50%',
      transform:
        'translate(-' +
        (x / props.scene.width) * 100 +
        '%,-' +
        (y / props.scene.height) * 100 +
        '%)',
    }
  })
</script>
<style scoped>
  .canvas {
    width: 100%;
    aspect-ratio: 1200/1562;
    left: 0;
    top: 0;
  }
</style>
