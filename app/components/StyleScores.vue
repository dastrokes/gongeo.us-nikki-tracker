<template>
  <!-- Rows share the grid's columns, so long labels keep the values lined up.
       They stack in one column, or two per row on phones that have the room. -->
  <div
    class="grid w-max min-w-40 shrink-0 grid-cols-[minmax(6rem,auto)_1fr] gap-x-2 gap-y-1 min-[22.5rem]:max-sm:w-full min-[22.5rem]:max-sm:max-w-sm min-[22.5rem]:max-sm:grid-cols-[minmax(6rem,auto)_1fr_minmax(6rem,auto)_1fr] min-[22.5rem]:max-sm:gap-x-1.5"
  >
    <div
      v-for="score in scores"
      :key="score.key"
      class="col-span-2 grid grid-cols-subgrid min-[22.5rem]:max-sm:even:pl-2"
    >
      <n-tag
        size="small"
        :bordered="false"
        type="default"
        :color="score.theme"
        class="justify-center text-sm font-semibold shadow-[inset_0_-2px_0_rgba(0,0,0,0.18)]"
      >
        {{ score.label }}
      </n-tag>
      <div
        class="rounded-md bg-black/5 px-2 py-0.5 text-right text-sm font-semibold tabular-nums opacity-80 dark:bg-white/10"
      >
        {{ score.value }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  defineProps<{
    scores: {
      key: string
      label: string
      value: number
      theme: ReturnType<typeof getStyleTagTheme>
    }[]
  }>()
</script>
