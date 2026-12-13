<template>
  <!-- Place inside the detail image's relative, group-hovered frame. The
       transparent button covers the image; controls that should stay
       clickable on top of it need z-30 or higher. -->
  <button
    type="button"
    class="absolute inset-0 z-20 cursor-zoom-in rounded-lg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-rose-400"
    :aria-label="t('compendium.view_larger_image')"
    @click="open = true"
  />
  <div
    aria-hidden="true"
    class="pointer-events-none absolute right-2 bottom-2 z-30 flex items-center justify-center rounded-full border border-white/20 bg-black/30 p-1.5 text-white/90 opacity-0 backdrop-blur-md transition-opacity duration-300 group-hover:opacity-70"
  >
    <n-icon size="14"><SearchPlus /></n-icon>
  </div>

  <n-modal
    v-model:show="open"
    :aria-label="alt"
  >
    <div
      role="dialog"
      aria-modal="true"
      :aria-label="alt"
      class="relative max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl shadow-2xl"
      :style="{
        aspectRatio: `${width} / ${height}`,
        height: `min(85vh, ${height}px)`,
      }"
    >
      <div
        class="absolute inset-0 bg-slate-100 bg-cover bg-center"
        :style="{ backgroundImage: `url('${background}')` }"
      ></div>
      <div
        class="absolute inset-0"
        :style="getQualityOverlayStyle(quality)"
      ></div>
      <NuxtImg
        :src="src"
        :alt="alt"
        class="absolute inset-0 z-10 h-full w-full cursor-zoom-out object-cover"
        :width="width"
        :height="height"
        fit="cover"
        densities="x1"
        @click="open = false"
      />
      <button
        type="button"
        class="absolute top-2 right-2 z-20 flex items-center justify-center rounded-full border border-white/20 bg-black/40 p-2 text-white backdrop-blur-md transition-colors hover:bg-black/60 focus-visible:outline-2 focus-visible:outline-rose-400"
        :aria-label="t('common.close')"
        @click="open = false"
      >
        <n-icon size="16"><Times /></n-icon>
      </button>
    </div>
  </n-modal>
</template>

<script setup lang="ts">
  import { SearchPlus, Times } from '@vicons/fa'

  withDefaults(
    defineProps<{
      src: string
      alt: string
      quality: number
      /** Source image size; the viewer never scales past it. */
      width: number
      height: number
      background?: string
    }>(),
    { background: '/images/bg.webp' }
  )

  const { t } = useI18n()
  const open = ref(false)
</script>
