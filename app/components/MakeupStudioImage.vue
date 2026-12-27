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
      :class="{
        invisible: crop && !loaded,
        'transition-transform duration-200 motion-reduce:transition-none':
          !!label,
      }"
      :style="style"
    >
      <canvas
        v-if="images && !useLayers"
        ref="portrait"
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
    images?: HTMLImageElement[]
    label?: string
    crop?: StudioSlot | 'fullMakeup'
  }>()
  const canvas = useTemplateRef('canvas')
  const portrait = useTemplateRef('portrait')
  const useLayers = ref(false)
  // Composite the main preview before scaling so eye layers can't round
  // to different device pixels. Thumbnails and the backdrop stay lazy.
  watchPostEffect(() => {
    const images = props.images
    if (!images || !portrait.value) return
    const ctx = portrait.value.getContext('2d')
    if (!ctx) {
      useLayers.value = true
      return
    }
    ctx.clearRect(0, 0, props.scene.width, props.scene.height)
    props.scene.layers.forEach((layer, i) =>
      ctx.drawImage(images[i]!, ...layer.rect)
    )
  })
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
    if (!props.crop)
      return { transform: props.scene.transform, transformOrigin: 'top left' }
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
