<template>
  <div
    class="grid min-w-0 grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center sm:w-fit sm:grid-cols-[2rem_minmax(0,1fr)_2rem] sm:gap-2"
  >
    <NuxtLink
      v-if="previous"
      no-prefetch
      :to="previous"
      :class="linkClass"
      class="col-start-1 row-start-1"
      :aria-label="$t('common.previous')"
    >
      <n-icon :size="16"><ChevronLeft /></n-icon>
    </NuxtLink>
    <div class="col-start-2 row-start-1 min-w-0 text-center">
      <slot />
    </div>
    <NuxtLink
      v-if="next"
      no-prefetch
      :to="next"
      :class="linkClass"
      class="col-start-3 row-start-1"
      :aria-label="$t('common.next')"
    >
      <n-icon :size="16"><ChevronRight /></n-icon>
    </NuxtLink>
  </div>
</template>

<script setup lang="ts">
  import { ChevronLeft, ChevronRight } from '@vicons/fa'

  defineProps<{
    previous?: string
    next?: string
  }>()

  const linkClass =
    'flex size-11 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-rose-500 sm:size-8 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-rose-300'
</script>
