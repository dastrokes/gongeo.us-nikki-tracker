<template>
  <figure
    v-if="hasTurntable"
    class="turntable-layout m-0 grid w-full min-w-0 gap-2"
  >
    <div
      class="relative aspect-3/4 w-full self-center overflow-hidden rounded-xl bg-slate-100 ring-1 ring-black/5 dark:bg-slate-950 dark:ring-white/10"
    >
      <img
        :src="posterUrl"
        :alt="$t('common.turntable_image', { name })"
        width="720"
        height="960"
        class="absolute inset-0 size-full object-cover"
      />
      <ClientOnly>
        <outfit-spin
          :key="loadAttempt"
          ref="spin"
          :srcset="`${videoUrl} ${TURNTABLE_WIDTH}w`"
          :frames="TURNTABLE_FRAMES"
          :fps="TURNTABLE_FPS"
          turn="3"
          aria-hidden="true"
          class="block w-full"
          @spinloading="status = 'loading'"
          @rendition="status = 'ready'"
          @spinerror="status = 'error'"
          @spinplayback="updatePlayback"
          @spinprogress="updateProgress"
          @spinplaybackerror="playbackError = true"
        />
      </ClientOnly>
      <div
        v-if="status === 'loading'"
        class="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3"
        aria-hidden="true"
      >
        <span
          class="inline-flex items-center gap-2 rounded-full bg-white/95 px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm dark:bg-slate-900/95 dark:text-slate-100"
        >
          <span
            class="size-3.5 shrink-0 rounded-full border-2 border-current border-t-transparent text-rose-700 motion-safe:animate-spin dark:text-rose-300"
          />
          {{ $t('common.loading') }}
        </span>
      </div>
      <div
        v-if="isPlaying"
        class="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-slate-950/60"
        aria-hidden="true"
      >
        <div
          class="h-full origin-left bg-rose-500"
          :style="{ transform: `scaleX(${progress})` }"
        />
      </div>
    </div>

    <figcaption class="flex min-w-0 flex-col items-center justify-center gap-2">
      <p
        ref="statusMessage"
        role="status"
        tabindex="-1"
        class="m-0 flex items-center justify-center gap-1.5 rounded text-center text-xs leading-snug"
        :class="
          status === 'error' || playbackError
            ? 'text-red-700 dark:text-red-200'
            : 'sr-only'
        "
      >
        <template v-if="status === 'loading'">
          {{ $t('common.loading') }}
        </template>
        <template v-else-if="status === 'error'">
          {{ $t('common.turntable_error') }}
        </template>
        <template v-else-if="playbackError">
          {{ $t('common.turntable_playback_error') }}
        </template>
        <template v-else-if="status === 'ready'">
          {{ $t('common.turntable_ready') }}
        </template>
      </p>
      <n-button
        v-if="status === 'error'"
        size="small"
        type="primary"
        secondary
        round
        class="min-h-8 px-3 font-medium text-rose-700 dark:text-rose-200 pointer-coarse:min-h-11"
        @click="retry"
      >
        {{ $t('common.retry') }}
      </n-button>
      <div
        v-else
        class="flex max-w-full flex-wrap items-center justify-center gap-0.5 rounded-full border border-slate-200/70 bg-slate-100/80 px-1 py-0.5 dark:border-white/10 dark:bg-white/5"
        role="group"
        :aria-label="$t('common.turntable_controls')"
      >
        <n-button
          size="small"
          quaternary
          circle
          class="size-8 shrink-0 px-0 pointer-coarse:size-11"
          :aria-label="$t('common.turntable_left')"
          :disabled="status !== 'ready'"
          @click="rotate(-buttonStep)"
        >
          <template #icon>
            <n-icon
              size="13"
              aria-hidden="true"
              ><ChevronLeft
            /></n-icon>
          </template>
        </n-button>
        <n-button
          size="small"
          type="primary"
          secondary
          round
          class="h-8 min-w-18 px-3 font-semibold text-rose-700 dark:text-rose-200 pointer-coarse:h-11"
          :disabled="status !== 'ready'"
          @click="togglePlayback"
        >
          <template #icon>
            <n-icon
              size="12"
              aria-hidden="true"
            >
              <Stop v-if="isPlaying" />
              <Play v-else />
            </n-icon>
          </template>
          {{
            $t(isPlaying ? 'common.turntable_stop' : 'common.turntable_play')
          }}
        </n-button>
        <n-button
          size="small"
          quaternary
          circle
          class="size-8 shrink-0 px-0 pointer-coarse:size-11"
          :aria-label="$t('common.turntable_right')"
          :disabled="status !== 'ready'"
          @click="rotate(buttonStep)"
        >
          <template #icon>
            <n-icon
              size="13"
              aria-hidden="true"
              ><ChevronRight
            /></n-icon>
          </template>
        </n-button>
        <span
          class="h-4 w-px shrink-0 bg-slate-300/80 dark:bg-white/15"
          aria-hidden="true"
        />
        <n-tooltip
          ><template #trigger
            ><n-button
              size="small"
              quaternary
              circle
              class="size-8 shrink-0 px-0 pointer-coarse:size-11"
              :aria-label="$t('common.turntable_reset_label')"
              :disabled="status !== 'ready'"
              @click="resetView"
            >
              <template #icon>
                <n-icon
                  size="13"
                  aria-hidden="true"
                  ><UndoAlt
                /></n-icon>
              </template> </n-button></template
          >{{ $t('common.turntable_reset_label') }}</n-tooltip
        >
      </div>
    </figcaption>
  </figure>
</template>

<script setup lang="ts">
  import { ChevronLeft, ChevronRight, Play, Stop, UndoAlt } from '@vicons/fa'
  import type { OutfitSpinElement } from '~/utils/outfitSpin'
  import {
    TURNTABLE_FPS,
    TURNTABLE_FRAMES,
    TURNTABLE_WIDTH,
    hasOutfitTurntable,
  } from '~~/shared/data/outfitTurntables'

  const props = defineProps<{
    outfitId: string | number
    name: string
  }>()

  const runtimeConfig = useRuntimeConfig()
  const baseUrl = computed(() =>
    String(runtimeConfig.public.turntableBaseUrl).replace(/\/+$/, '')
  )
  const hasTurntable = computed(() => hasOutfitTurntable(props.outfitId))
  const videoUrl = computed(() => `${baseUrl.value}/${props.outfitId}.mp4`)
  const posterUrl = computed(() => `${baseUrl.value}/${props.outfitId}.webp`)

  const spin = useTemplateRef<OutfitSpinElement>('spin')
  const statusMessage = useTemplateRef<HTMLElement>('statusMessage')
  const buttonStep = TURNTABLE_FRAMES / 12
  const loadAttempt = ref(0)
  const isPlaying = ref(false)
  const progress = ref(0)
  const playbackError = ref(false)
  const status = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')

  const rotate = (frames: number) => {
    playbackError.value = false
    if (status.value === 'ready') spin.value?.rotateBy(frames)
  }
  const resetView = () => {
    playbackError.value = false
    if (status.value === 'ready') spin.value?.resetView()
  }
  const togglePlayback = () => {
    if (status.value === 'ready') spin.value?.togglePlayback()
  }
  const stopPlayback = () => spin.value?.stopPlayback()
  const updatePlayback = (event: CustomEvent<boolean>) => {
    isPlaying.value = event.detail
    progress.value = 0
    playbackError.value = false
  }
  const updateProgress = (event: CustomEvent<number>) => {
    progress.value = event.detail
  }
  const retry = () => {
    statusMessage.value?.focus({ preventScroll: true })
    playbackError.value = false
    status.value = 'loading'
    loadAttempt.value++
  }

  onMounted(ensureOutfitSpinElement)
  defineExpose({ rotate, resetView, stopPlayback })
</script>

<style scoped>
  @media (min-width: 32rem) and (max-height: 30rem) {
    .turntable-layout {
      grid-template-columns: minmax(0, 1fr) var(--turntable-toolbar-width);
    }
  }
</style>
