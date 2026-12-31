<template>
  <!-- Sits under the set's name and the shuffle buttons, which stay clickable. -->
  <button
    type="button"
    class="absolute inset-0 z-10 cursor-zoom-in focus-visible:-outline-offset-4! sm:hidden"
    :aria-label="t('compendium.view_larger_image')"
    aria-haspopup="dialog"
    @click="open = true"
  />
  <n-modal v-model:show="open">
    <div
      role="dialog"
      aria-modal="true"
      :aria-label="label"
      class="viewer relative h-[85dvh] w-[calc(100vw-2rem)] cursor-zoom-out overflow-hidden rounded-xl bg-[#98b6e0] shadow-2xl"
      :class="portrait.frame"
      @click="open = false"
    >
      <div class="plate absolute">
        <MakeupStudioImage
          :scene="portrait"
          :portrait="portrait"
          :label="label"
        />
      </div>
      <button
        type="button"
        class="absolute top-2 right-2 flex items-center justify-center rounded-full border border-white/20 bg-black/40 p-2 text-white backdrop-blur-md transition-colors hover:bg-black/60 focus-visible:outline-2 focus-visible:outline-rose-400"
        :aria-label="t('common.close')"
        @click.stop="open = false"
      >
        <n-icon size="16"><Times /></n-icon>
      </button>
    </div>
  </n-modal>
</template>
<script setup lang="ts">
  import { Times } from '@vicons/fa'
  defineProps<{ portrait: StudioPortrait; label: string }>()
  const { t } = useI18n()
  const open = ref(false)
</script>
<style scoped>
  .viewer {
    container-type: size;
  }
  /* Covers the window around the face, at least as large as in the preview.
     --unit is the displayed size of one pixel of the 1200 × 1562 portrait. */
  .plate {
    --unit: max(100cqw / 760, 100cqh / 1562);
    left: calc(50cqw - 596 * var(--unit));
    top: min(0px, max(50cqh - 900 * var(--unit), 100cqh - 1562 * var(--unit)));
    width: calc(1200 * var(--unit));
    height: calc(1562 * var(--unit));
  }
  .eyes .plate {
    --unit: max(100cqw / 690, 100cqh / 1562);
  }
</style>
