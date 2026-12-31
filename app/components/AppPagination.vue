<template>
  <div
    class="@container w-full text-sm font-medium text-slate-700 tabular-nums dark:text-slate-200"
  >
    <div
      class="flex min-h-11 flex-wrap items-center justify-center gap-x-3 gap-y-1 @min-[40rem]:min-h-10 lg:@min-[40rem]:min-h-8"
    >
      <template v-if="$slots.count">
        <span
          v-if="firstLoad"
          aria-hidden="true"
          class="h-4 w-20"
          :class="skeleton"
        />
        <span
          v-else
          class="text-slate-600 dark:text-slate-300"
        >
          <slot name="count" />
        </span>
      </template>
      <nav
        v-if="pageCount > 1 || firstLoad"
        :aria-busy="loading"
        :aria-label="label"
        class="flex items-center gap-1 @min-[40rem]:gap-0.5 @min-[40rem]:text-[13px]"
      >
        <button
          type="button"
          class="flex"
          :class="[target, { 'opacity-45': dimmed || page <= 1 }]"
          :aria-label="t('common.previous')"
          :aria-disabled="locked || page <= 1"
          @click="go(page - 1)"
        >
          <n-icon aria-hidden="true"><ChevronLeft /></n-icon>
        </button>
        <span
          v-if="firstLoad"
          aria-hidden="true"
          class="mx-1 h-6 w-20 @min-[40rem]:w-40"
          :class="skeleton"
        />
        <template
          v-for="entry in entries"
          :key="entry.key"
        >
          <button
            v-if="!entry.hidden"
            type="button"
            class="hidden @min-[40rem]:flex"
            :class="[
              target,
              {
                'bg-[#f43f5e] font-semibold text-white': page === entry.key,
                [pulse]: loading && page === entry.key,
                'opacity-45': dimmed,
              },
            ]"
            :aria-label="label + ' ' + entry.key"
            :aria-current="page === entry.key ? 'page' : undefined"
            :aria-disabled="locked"
            @click="go(entry.key)"
          >
            {{ entry.key }}
          </button>
          <AppPageMenu
            v-else
            :pages="entry.hidden"
            :page="page"
            :label="label + ' ' + entry.hidden[0] + '–' + entry.hidden.at(-1)"
            :disabled="locked"
            class="hidden text-slate-500 aria-expanded:bg-rose-500/12 @min-[40rem]:flex dark:text-slate-400"
            :class="[target, { 'opacity-45': dimmed }]"
            @select="go"
          >
            <span aria-hidden="true">…</span>
          </AppPageMenu>
        </template>
        <AppPageMenu
          v-if="pageCount"
          v-slot="{ open }"
          :pages="range(1, pageCount)"
          :page="page"
          :label="label + ' ' + page + ' / ' + pageCount"
          :disabled="locked"
          class="flex gap-1.5 bg-slate-500/10 px-4! aria-expanded:bg-rose-500/12 @min-[40rem]:hidden"
          :class="[target, { [pulse]: loading, 'opacity-45': dimmed }]"
          @select="go"
        >
          <span class="font-semibold text-slate-900 dark:text-white">{{
            page
          }}</span>
          <span class="text-slate-600 dark:text-slate-300"
            >/ {{ pageCount }}</span
          >
          <n-icon
            aria-hidden="true"
            size="10"
            class="ml-0.5 transition-transform motion-reduce:transition-none"
            :class="{ 'rotate-180': open }"
            ><ChevronDown
          /></n-icon>
        </AppPageMenu>
        <button
          type="button"
          class="flex"
          :class="[target, { 'opacity-45': dimmed || page >= pageCount }]"
          :aria-label="t('common.next')"
          :aria-disabled="locked || page >= pageCount"
          @click="go(page + 1)"
        >
          <n-icon aria-hidden="true"><ChevronRight /></n-icon>
        </button>
      </nav>
      <span
        role="status"
        aria-atomic="true"
        class="sr-only"
      >
        {{
          loading
            ? t('common.loading')
            : pageCount > 0
              ? label + ' ' + page + ' / ' + pageCount
              : ''
        }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { ChevronDown, ChevronLeft, ChevronRight } from '@vicons/fa'

  // The delay keeps quick page changes from flickering.
  const pulse =
    'motion-safe:animate-[pulse_2s_cubic-bezier(0.4,0,0.6,1)_150ms_infinite]'
  const skeleton =
    'shrink-0 rounded-full bg-slate-500/20 motion-safe:animate-pulse dark:bg-slate-400/20'
  const target =
    'h-11 min-w-11 @min-[40rem]:h-10 @min-[40rem]:min-w-10 lg:@min-[40rem]:h-8 lg:@min-[40rem]:min-w-8 @min-[40rem]:px-1 cursor-pointer items-center justify-center rounded-full px-1.5 transition-colors outline-offset-2 outline-(--accent-text-primary) focus-visible:outline-2 aria-disabled:cursor-default [&:not([aria-disabled=true],[aria-current])]:hover:bg-rose-500/12'
  const page = defineModel<number>('page', { required: true })
  const props = defineProps<{
    pageCount: number
    disabled?: boolean
    loading?: boolean
  }>()
  const locked = computed(() => props.disabled || props.loading)
  // Loading locks the controls without dimming them, so the bar stays steady.
  const dimmed = computed(() => props.disabled && !props.loading)
  const firstLoad = computed(() => props.loading && !props.pageCount)
  const { t } = useI18n()
  const label = computed(() => t('wardrobe.scope.page'))

  function range(from: number, to: number) {
    return Array.from({ length: to - from + 1 }, (_, i) => from + i)
  }

  // Up to seven pages are all shown, so a menu never hides just a few of them.
  // Longer lists always use five slots, which keeps the arrows in place.
  const entries = computed<{ key: number; hidden?: number[] }[]>(() => {
    const last = props.pageCount
    const numbers = (from: number, to: number) =>
      range(from, to).map((key) => ({ key }))
    // Negative keys identify the two collapsed ranges.
    const before = (to: number) => ({ key: -1, hidden: range(2, to) })
    const after = (from: number) => ({ key: -2, hidden: range(from, last - 1) })

    if (last <= 7) return numbers(1, last)
    const current = page.value
    if (current <= 3) return [...numbers(1, 3), after(4), { key: last }]
    if (current >= last - 2)
      return [{ key: 1 }, before(last - 3), ...numbers(last - 2, last)]
    return [
      { key: 1 },
      before(current - 1),
      { key: current },
      after(current + 1),
      { key: last },
    ]
  })

  function go(next: number) {
    if (!locked.value && next >= 1 && next <= props.pageCount) page.value = next
  }
</script>
