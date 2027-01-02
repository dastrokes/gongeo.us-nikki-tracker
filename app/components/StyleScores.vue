<template>
  <!-- One row that never takes width from what follows. The last two scores wrap
       together, so narrow screens always get 3 + 2. -->
  <div class="flex flex-wrap gap-x-3 gap-y-1.5">
    <div
      v-for="(group, index) in scoreGroups"
      :key="index"
      class="flex flex-wrap gap-x-3 gap-y-1.5"
    >
      <div
        v-for="score in group"
        :key="score.key"
        class="flex items-stretch gap-1"
      >
        <n-tag
          size="small"
          :bordered="false"
          type="default"
          :color="score.theme"
          class="text-xs font-semibold shadow-[inset_0_-2px_0_rgba(0,0,0,0.18)]"
        >
          {{ score.label }}
        </n-tag>
        <div
          class="flex items-center rounded-md bg-black/5 px-1.5 text-xs font-semibold tabular-nums opacity-80 dark:bg-white/10"
        >
          {{ score.value }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  const props = defineProps<{
    scores: {
      key: string
      label: string
      value: number
      theme: ReturnType<typeof getStyleTagTheme>
    }[]
  }>()

  const scoreGroups = computed(() => [
    props.scores.slice(0, 3),
    props.scores.slice(3),
  ])
</script>
