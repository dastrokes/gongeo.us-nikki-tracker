<template>
  <div class="space-y-1.5">
    <div class="flex items-center justify-between gap-3 text-sm">
      <span
        class="min-w-0 truncate font-medium text-gray-800 dark:text-gray-100"
      >
        {{ label }}
      </span>
      <span
        class="shrink-0 text-xs text-slate-500 tabular-nums dark:text-slate-400"
      >
        {{ formatNumber(owned) }}/{{ formatNumber(total) }}
      </span>
    </div>
    <div
      class="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
      :class="compact ? 'h-1.5' : 'h-2'"
    >
      <div
        class="h-full rounded-full transition-[width] duration-500 ease-out"
        :class="{ 'bg-rose-400': !color }"
        :style="{ width: `${clampedPercent}%`, backgroundColor: color }"
      ></div>
    </div>
  </div>
</template>

<script setup lang="ts">
  const props = defineProps<{
    label: string
    owned: number
    total: number
    percent: number
    compact?: boolean
    color?: string
  }>()

  const { formatNumber } = useNumberFormat()

  const clampedPercent = computed(() =>
    Math.min(Math.max(props.percent, 0), 100)
  )
</script>
