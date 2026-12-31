<template>
  <template v-if="hasTurntable">
    <n-button
      text
      class="group/turntable h-7 shrink-0 rounded-full outline-offset-2 focus-visible:outline-2 focus-visible:outline-slate-600 max-lg:h-10 dark:focus-visible:outline-slate-300 pointer-coarse:h-10"
      :aria-label="$t('common.turntable_open', { name })"
      aria-haspopup="dialog"
      @click="openTurntable"
    >
      <OutfitTurntableLabel
        class="transition-colors group-hover/turntable:bg-slate-200/80 group-active/turntable:bg-slate-300/70 motion-reduce:transition-none dark:group-hover/turntable:bg-slate-400/20 dark:group-active/turntable:bg-slate-400/25"
      />
    </n-button>
    <n-modal
      v-model:show="show"
      :auto-focus="false"
      transform-origin="center"
      @before-leave="turntable?.stopPlayback()"
    >
      <div
        ref="dialog"
        class="turntable-modal app-layout-native-scrollbar max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] overflow-y-auto overscroll-contain rounded-3xl bg-white/95 p-3 text-slate-900 shadow-[0_12px_48px_rgba(244,114,182,0.15)] ring-1 ring-black/5 outline-hidden backdrop-blur-xl dark:bg-slate-900/95 dark:text-slate-50 dark:shadow-[0_12px_48px_rgba(2,6,23,0.5)] dark:ring-white/10"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        :aria-describedby="keyboardHintId"
        tabindex="-1"
        @keydown.left.exact.prevent="turntable?.rotate(-1)"
        @keydown.right.exact.prevent="turntable?.rotate(1)"
        @keydown.home.exact.prevent="turntable?.resetView()"
      >
        <p
          :id="keyboardHintId"
          class="sr-only"
        >
          {{ $t('common.turntable_keyboard') }}
        </p>
        <div class="mb-2 flex items-center justify-between gap-2">
          <OutfitTurntableLabel />
          <h2 class="m-0 flex min-w-0 flex-1 items-center">
            <n-tag
              :color="getQualityTextTheme(quality)"
              :bordered="false"
              round
              class="h-auto min-h-7 max-w-full rounded-full py-1 whitespace-normal"
            >
              <span class="flex items-center gap-1">
                <span
                  :id="titleId"
                  class="min-w-0 leading-snug wrap-anywhere"
                >
                  {{ name }}
                </span>
                <QualityLabel
                  :quality="quality"
                  class="shrink-0"
                />
              </span>
            </n-tag>
          </h2>
          <n-button
            size="small"
            quaternary
            circle
            class="size-8 shrink-0 px-0 pointer-coarse:size-11"
            :aria-label="$t('common.turntable_close')"
            @click="show = false"
          >
            <template #icon>
              <n-icon aria-hidden="true"><Times /></n-icon>
            </template>
          </n-button>
        </div>
        <OutfitTurntable
          :key="outfitId"
          ref="turntable"
          :outfit-id="outfitId"
          :name="name"
        />
      </div>
    </n-modal>
  </template>
</template>

<script setup lang="ts">
  import { Times } from '@vicons/fa'
  import { hasOutfitTurntable } from '~~/shared/data/outfitTurntables'

  const props = defineProps<{
    outfitId: string | number
    name: string
    quality: number
  }>()

  const show = ref(false)
  const dialog = useTemplateRef<HTMLElement>('dialog')
  const turntable = useTemplateRef('turntable')
  const titleId = useId()
  const keyboardHintId = useId()
  const hasTurntable = computed(() => hasOutfitTurntable(props.outfitId))

  const openTurntable = async (event: MouseEvent) => {
    // The focus trap restores the focused element on close, including after a tap.
    const trigger = event.currentTarget as HTMLButtonElement
    trigger.focus({ preventScroll: true })
    show.value = true
    await nextTick()
    dialog.value?.focus({ preventScroll: true })
  }
</script>

<style scoped>
  .turntable-modal {
    max-width: min(30rem, max(14rem, calc((100dvh - 11rem) * 0.75 + 2rem)));
  }

  .turntable-modal :deep(button:focus-visible) {
    outline: 2px solid var(--color-rose-500);
    outline-offset: 2px;
  }

  @media (min-width: 32rem) and (max-height: 30rem) {
    .turntable-modal {
      --turntable-toolbar-width: 15rem;
      max-width: min(
        36rem,
        calc((100dvh - 7rem) * 0.75 + var(--turntable-toolbar-width) + 2rem)
      );
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .turntable-modal {
      transition: none !important;
    }
  }
</style>
