<template>
  <n-popover
    v-model:show="open"
    trigger="click"
    placement="bottom-end"
    :show-arrow="false"
    internal-trap-focus
    class="rounded-2xl! border border-slate-200 bg-white! shadow-xl! dark:border-white/10 dark:bg-[#24263d]!"
    role="dialog"
    :aria-label="label"
    @clickoutside="dismiss"
  >
    <template #trigger>
      <button
        type="button"
        class="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full bg-slate-100 pr-3 pl-1.5 outline-offset-2 outline-(--accent-text-primary) focus-visible:outline-2 @min-[26rem]:pr-3.5 dark:bg-slate-800"
        aria-haspopup="dialog"
        :aria-expanded="open"
        :aria-label="label + ', ' + value"
      >
        <slot name="current" />
        <!-- The word instead of the arrow where the row fits it in every language. -->
        <span
          class="hidden text-sm @min-[26rem]:inline"
          aria-hidden="true"
          >{{ short }}</span
        >
        <n-icon
          class="text-slate-500 transition-transform @min-[26rem]:hidden! dark:text-slate-400"
          :class="{ 'rotate-180': open }"
          size="9"
          aria-hidden="true"
          ><ChevronDown
        /></n-icon>
      </button>
    </template>
    <div @keydown.esc.stop.prevent="open = false">
      <slot />
    </div>
  </n-popover>
</template>
<script setup lang="ts">
  import { ChevronDown } from '@vicons/fa'
  defineProps<{
    label: string
    /** The word beside the picture. */
    short: string
    /** What is chosen, read out with the label. */
    value: string
  }>()
  const open = ref(false)
  // As in the surprise options: the click after a closing tap would reopen this.
  function dismiss(event: Event) {
    if (event.type === 'touchend' && event.cancelable) event.preventDefault()
  }
</script>
