<template>
  <n-popover
    v-model:show="open"
    trigger="click"
    :disabled="disabled"
    :show-arrow="false"
    internal-trap-focus
    class="rounded-2xl! border border-slate-200 bg-white! shadow-xl! dark:border-white/10 dark:bg-[#24263d]!"
    content-class="p-0!"
    role="dialog"
    :aria-label="label"
  >
    <template #trigger>
      <button
        type="button"
        aria-haspopup="dialog"
        :aria-label="label"
        :aria-expanded="open"
        :aria-disabled="disabled"
        v-bind="$attrs"
      >
        <slot :open="open" />
      </button>
    </template>
    <div
      ref="grid"
      class="relative -mx-2 grid max-h-60 [scrollbar-width:thin] [scrollbar-color:#94a3b880_transparent] gap-1 overflow-y-auto overscroll-contain p-1 text-[13px] font-medium text-slate-700 tabular-nums dark:text-slate-200"
      :style="{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }"
      @keydown.esc.stop.prevent="open = false"
      @keydown="moveFocus"
    >
      <button
        v-for="n in pages"
        :key="n"
        type="button"
        class="flex h-10 min-w-10 cursor-pointer items-center justify-center rounded-full px-1 -outline-offset-2 outline-(--accent-text-primary) transition-colors focus-visible:outline-2"
        :class="
          n === page
            ? 'bg-[#f43f5e] font-semibold text-white'
            : 'hover:bg-rose-500/12'
        "
        :tabindex="n === nearest ? 0 : -1"
        :aria-label="t('wardrobe.scope.page') + ' ' + n"
        :aria-current="n === page ? 'page' : undefined"
        @click="select(n)"
      >
        {{ n }}
      </button>
    </div>
  </n-popover>
</template>

<script setup lang="ts">
  defineOptions({ inheritAttrs: false })
  const props = defineProps<{
    /** Consecutive page numbers offered by this menu. */
    pages: number[]
    page: number
    label: string
    disabled?: boolean
  }>()
  const emit = defineEmits<{ select: [page: number] }>()
  const { t } = useI18n()
  const open = ref(false)
  const grid = useTemplateRef<HTMLElement>('grid')

  // The menu may cover only a collapsed range; start at the closest page.
  const nearest = computed(() =>
    Math.min(Math.max(props.page, props.pages[0]!), props.pages.at(-1)!)
  )

  // Short ranges get a snug, even grid instead of a mostly empty panel.
  const columns = computed(() => {
    const count = props.pages.length
    if (count <= 5) return count
    if (count === 6) return 3
    return count <= 8 ? 4 : 5
  })

  function focusPage(n: number) {
    const el = grid.value
    const button = el?.children[n - props.pages[0]!] as HTMLElement | undefined
    if (!el || !button) return
    button.focus({ preventScroll: true })
    el.scrollTop =
      button.offsetTop - (el.clientHeight - button.offsetHeight) / 2
  }

  watch(grid, (el) => {
    if (el) nextTick(() => focusPage(nearest.value))
  })

  function moveFocus(event: KeyboardEvent) {
    const index = Array.from(grid.value?.children ?? []).indexOf(
      event.target as Element
    )
    if (index < 0) return
    const last = props.pages.length - 1
    const next = {
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      ArrowUp: index - columns.value,
      ArrowDown: index + columns.value,
      Home: 0,
      End: last,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    if (next >= 0 && next <= last) focusPage(props.pages[next]!)
  }

  function select(n: number) {
    open.value = false
    emit('select', n)
  }
</script>
