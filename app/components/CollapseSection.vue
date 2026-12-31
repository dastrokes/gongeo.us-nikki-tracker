<template>
  <div
    class="collapse-section w-full"
    :style="themeStyle"
  >
    <h2 class="collapse-section__heading">
      <button
        type="button"
        class="flex min-h-11 w-full cursor-pointer items-center rounded-lg px-3 py-2 text-left font-medium transition-colors duration-150 hover:bg-black/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-rose-500 active:bg-black/5 dark:hover:bg-white/5 dark:active:bg-white/5"
        :aria-expanded="open"
        :aria-controls="panelId"
        @click="open = !open"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="currentColor"
          class="collapse-section__arrow mr-1 size-4.5 shrink-0 transition-transform duration-200 motion-reduce:transition-none"
          :class="{ 'rotate-90': open }"
        >
          <path
            d="M5.646 3.146a.5.5 0 0 0 0 .708L9.793 8l-4.147 4.146a.5.5 0 0 0 .708.708l4.5-4.5a.5.5 0 0 0 0-.708l-4.5-4.5a.5.5 0 0 0-.708 0Z"
          />
        </svg>
        <span class="min-w-0">
          {{ title }}
        </span>
      </button>
    </h2>

    <div
      :id="panelId"
      class="collapse-section__panel"
    >
      <!-- Content mounts only while open, so closed sections load nothing -->
      <n-collapse-transition :show="open">
        <!-- Lines up with the title, past the chevron -->
        <div class="pt-1 pr-3 pb-4 pl-8.5">
          <slot />
        </div>
      </n-collapse-transition>
    </div>
  </div>
</template>

<script setup lang="ts">
  defineProps<{ title: string }>()

  const open = ref(false)
  const panelId = useId()

  const themeVars = useThemeVars()
  const themeStyle = computed(() => ({
    '--collapse-title-color': themeVars.value.textColor1,
    '--collapse-text-color': themeVars.value.textColor2,
    fontSize: themeVars.value.fontSize,
  }))
</script>

<style scoped>
  .collapse-section {
    color: var(--collapse-text-color);
  }

  .collapse-section__heading {
    margin: 0;
    color: var(--collapse-title-color);
    font-size: inherit;
    font-weight: 400;
  }

  .collapse-section__arrow {
    color: var(--collapse-text-color);
  }

  .collapse-section__panel :deep(.n-collapse-transition) {
    transition-duration: 0.15s !important;
  }

  @media (prefers-reduced-motion: reduce) {
    .collapse-section__panel :deep(.n-collapse-transition) {
      transition: none !important;
    }
  }
</style>
