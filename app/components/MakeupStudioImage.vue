<template>
  <span
    class="absolute inset-0 block overflow-hidden"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="!label && !failed"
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
      class="canvas absolute block"
      :class="{ invisible: crop && !loaded }"
      :style="style"
    >
      <canvas
        v-if="portrait && !useLayers"
        ref="plate"
        :width="scene.width"
        :height="scene.height"
        class="pointer-events-none block size-full"
        @contextlost="useLayers = true"
      />
      <template v-else>
        <img
          v-for="layer in scene.layers"
          :key="layer.src"
          :src="layer.src"
          :style="layer.style"
          alt=""
          draggable="false"
          :loading="label ? 'eager' : 'lazy'"
          class="pointer-events-none absolute max-w-none select-none"
          @load="check"
          @error="check"
        />
      </template>
    </span>
  </span>
</template>
<script setup lang="ts">
  import type { StudioSlot } from '~~/shared/utils/makeupStudioAssets'
  const props = defineProps<{
    scene: ReturnType<typeof studioComposition>
    portrait?: StudioPortrait
    label?: string
    crop?: StudioSlot | 'fullMakeup'
  }>()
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
    const { width, height, images, lens, hairColorImages } = portrait
    ctx.clearRect(0, 0, width, height)
    drawStudioLayers(
      ctx,
      portrait,
      images.map((image, i) =>
        lensImage && i === lens.layer ? lensImage : image
      ),
      hairColorImages
    )
  }
  const reducedMotion = usePreferredReducedMotion()
  watchPostEffect((onCleanup) => {
    const { portrait } = props
    if (!portrait || !plate.value) return
    const ctx = plate.value.getContext('2d')
    if (!ctx) {
      useLayers.value = true
      return
    }
    draw(ctx, portrait)
    if (portrait.lensImages.length && reducedMotion.value !== 'reduce')
      onCleanup(changeLens(ctx, portrait))
  })
  // As in the game: a lens holds each color for a second and takes another to
  // fade to the next. Only the eyes are redrawn: composed on their own, then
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
      const time = Math.max(0, performance.now() - lensSince) / 2000
      const share = Math.max(0, (time % 1) * 2 - 1)
      const position = (Math.floor(time) % colors.length) + share
      if (position !== shown) {
        shown = position
        const from = Math.floor(position)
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
    const images = Array.from(canvas.value.querySelectorAll('img'))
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
