<template>
  <div
    v-if="visibleSections.length > 0"
    class="space-y-2"
  >
    <div
      v-for="section in visibleSections"
      :key="section.key"
    >
      <h2 class="m-0 flex text-sm">
        <button
          :id="`${baseId}-${section.key}-pill`"
          type="button"
          class="flex min-h-9 max-w-full cursor-pointer items-center gap-1 rounded-full py-1.5 pr-3.5 pl-2.5 text-left font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500"
          :class="
            isOpen(section)
              ? 'bg-rose-500/12 text-rose-600 hover:bg-rose-500/20 active:bg-rose-500/20 dark:text-rose-300'
              : 'bg-black/5 hover:bg-black/10 active:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10 dark:active:bg-white/10'
          "
          :aria-expanded="isOpen(section)"
          :aria-controls="`${baseId}-${section.key}-panel`"
          @click="toggle(section)"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="currentColor"
            class="size-4.5 shrink-0 transition-transform duration-200 motion-reduce:transition-none"
            :class="{ 'rotate-90': isOpen(section) }"
          >
            <path
              d="M5.646 3.146a.5.5 0 0 0 0 .708L9.793 8l-4.147 4.146a.5.5 0 0 0 .708.708l4.5-4.5a.5.5 0 0 0 0-.708l-4.5-4.5a.5.5 0 0 0-.708 0Z"
            />
          </svg>
          <span class="min-w-0">
            {{ section.title }}
            <span class="ml-0.5 font-normal tabular-nums opacity-70">{{
              section.count
            }}</span>
          </span>
        </button>
      </h2>

      <div
        :id="`${baseId}-${section.key}-panel`"
        class="collapse-pills__panel"
        role="group"
        :aria-labelledby="`${baseId}-${section.key}-pill`"
      >
        <!-- Content mounts only while open, so closed sections load nothing -->
        <n-collapse-transition :show="isOpen(section)">
          <div class="py-2">
            <slot :name="section.key" />
          </div>
        </n-collapse-transition>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  interface CollapsePillSection {
    /** Also the name of the slot that holds the content */
    key: string
    title: string
    /** Sections with a count of 0 are left out */
    count: number
    /** Sections sharing a key stay open or closed while browsing */
    stateKey: string
  }

  const props = defineProps<{ sections: CollapsePillSection[] }>()

  const baseId = useId()
  const openState = useState<Record<string, boolean>>(
    'collapse-pills',
    () => ({})
  )

  const visibleSections = computed(() =>
    props.sections.filter((section) => section.count > 0)
  )
  const isOpen = (section: CollapsePillSection) =>
    openState.value[section.stateKey] ?? false
  const toggle = (section: CollapsePillSection) => {
    openState.value[section.stateKey] = !isOpen(section)
  }
</script>

<style scoped>
  .collapse-pills__panel :deep(.n-collapse-transition) {
    transition-duration: 0.15s !important;
  }

  @media (prefers-reduced-motion: reduce) {
    .collapse-pills__panel :deep(.n-collapse-transition) {
      transition: none !important;
    }
  }
</style>
