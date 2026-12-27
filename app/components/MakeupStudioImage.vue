<template>
  <span
    class="absolute inset-0 block overflow-hidden"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="!label"
  >
    <span
      v-if="crop && failed"
      class="absolute inset-0 grid place-items-center p-1 text-center text-xs"
      >{{ t('studio.preview_error') }}</span><n-skeleton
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
    </span>
  </span>
</template>
<script setup lang="ts">
  import type { StudioSlot } from '~~/shared/utils/makeupStudioAssets'
  const props = defineProps<{
    scene: ReturnType<typeof studioComposition>
    label?: string
    crop?: StudioSlot | 'fullMakeup'
  }>()
  const canvas = useTemplateRef('canvas')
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
  const crops: Record<StudioSlot | 'fullMakeup', [number, number, number]> = {
    fullMakeup: [596, 915, 1120],
    baseMakeup: [596, 920, 960],
    eyebrows: [395, 712, 405],
    eyelashes: [398, 813, 420],
    contactLenses: [398, 833, 330],
    lips: [588, 1155, 420],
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
