<template>
  <div
    class="collapse-section w-full"
    :style="themeStyle"
  >
    <h2 class="collapse-section__heading">
      <button
        type="button"
        class="flex w-full cursor-pointer items-center rounded-sm text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500"
        :aria-expanded="open"
        :aria-controls="panelId"
        @click="open = !open"
      >
        <span
          v-if="arrowPlacement === 'right'"
          class="min-w-0"
        >
          {{ title }}
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="currentColor"
          class="collapse-section__arrow size-4.5 shrink-0 transition-transform duration-200 motion-reduce:transition-none"
          :class="[
            arrowPlacement === 'right' ? 'ml-1' : 'mr-1',
            { 'rotate-90': open },
          ]"
        >
          <path
            d="M5.646 3.146a.5.5 0 0 0 0 .708L9.793 8l-4.147 4.146a.5.5 0 0 0 .708.708l4.5-4.5a.5.5 0 0 0 0-.708l-4.5-4.5a.5.5 0 0 0-.708 0Z"
          />
        </svg>
        <span
          v-if="arrowPlacement === 'left'"
          class="min-w-0"
        >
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
        <div class="pt-4">
          <slot />
        </div>
      </n-collapse-transition>
    </div>
  </div>
</template>

<script setup lang="ts">
  const props = withDefaults(
    defineProps<{
      title: string
      defaultOpen?: boolean
      arrowPlacement?: 'left' | 'right'
    }>(),
    {
      defaultOpen: false,
      arrowPlacement: 'left',
    }
  )

  const open = ref(props.defaultOpen)
  const panelId = useId()

  const themeVars = useThemeVars()
  const themeStyle = computed(() => ({
    '--collapse-title-color': themeVars.value.textColor1,
    '--collapse-text-color': themeVars.value.textColor2,
    '--collapse-divider-color': themeVars.value.dividerColor,
    fontSize: themeVars.value.fontSize,
  }))
</script>

<style scoped>
  .collapse-section {
    color: var(--collapse-text-color);
  }

  /* Adjacent sections are separated by a divider, as in an accordion list */
  .collapse-section + .collapse-section {
    margin-top: 16px;
    border-top: 1px solid var(--collapse-divider-color);
  }

  .collapse-section + .collapse-section > .collapse-section__heading {
    padding-top: 16px;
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
