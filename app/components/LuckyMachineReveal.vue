<template>
  <div
    class="lucky-machine-reveal absolute inset-0 grid place-items-center"
    :class="{
      'is-spinning': phase === 'spinning',
      'is-holding': phase === 'holding',
      'is-revealing': phase === 'revealing',
    }"
    aria-hidden="true"
  >
    <div class="lucky-machine-frame relative aspect-4/5 w-[min(90%,18rem)]">
      <GachaponMachineSvg
        class="h-full w-full drop-shadow-lg"
        :pulling="reducedMotion !== 'reduce'"
        @pulled="leverReady = true"
      />
    </div>

    <div class="lucky-icon-reel">
      <div
        class="lucky-icon-track"
        :style="{ '--reel-count': Math.max(images.length, 1) }"
        @animationend.self="holdWinner"
      >
        <NuxtImg
          v-for="(src, index) in images"
          :key="`${index}-${src}`"
          :src="src"
          alt=""
          class="lucky-icon-image box-border block aspect-square w-full object-contain"
          preset="iconLg"
          sizes="120px"
          fit="contain"
          loading="eager"
          @load="markReady(index)"
          @error="markReady(index)"
        />
      </div>
    </div>

    <div
      v-if="winnerImage"
      class="lucky-machine-winner"
    >
      <NuxtImg
        :src="winnerImage"
        alt=""
        preset="iconLg"
        sizes="120px"
        fit="contain"
        class="h-full w-full object-contain"
        loading="eager"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
  import { usePreferredReducedMotion } from '@vueuse/core'

  const props = defineProps<{ images: string[]; previewReady: boolean }>()
  const emit = defineEmits<{ settled: [] }>()
  const reducedMotion = usePreferredReducedMotion()
  const phase = ref<'waiting' | 'spinning' | 'holding' | 'revealing'>('waiting')
  const leverReady = ref(false)
  const imagesReady = ref(false)
  const holdFinished = ref(false)
  const winnerImage = computed(() => props.images.at(-1))
  const readyImages = new Set<number>()
  const timers = new Set<ReturnType<typeof setTimeout>>()
  let preloadTimeout: ReturnType<typeof setTimeout> | undefined
  let isDisposed = false

  const schedule = (callback: () => void, duration: number) => {
    const timer = setTimeout(() => {
      timers.delete(timer)
      callback()
    }, duration)
    timers.add(timer)
    return timer
  }

  const markReady = (index: number) => {
    readyImages.add(index)
    if (readyImages.size !== props.images.length) return
    clearTimeout(preloadTimeout)
    imagesReady.value = true
  }

  watch(
    () => props.images,
    (images) => {
      if (!images.length) return
      // Images prepare during the lever movement; a slow asset cannot block a pull.
      preloadTimeout = schedule(() => (imagesReady.value = true), 1200)
    },
    { immediate: true }
  )

  watch([leverReady, imagesReady], ([lever, images]) => {
    if (lever && images && phase.value === 'waiting') phase.value = 'spinning'
  })

  const holdWinner = () => {
    if (phase.value !== 'spinning') return
    phase.value = 'holding'
    schedule(
      () => (holdFinished.value = true),
      reducedMotion.value === 'reduce' ? 0 : 160
    )
  }

  watch([holdFinished, () => props.previewReady], async ([held, ready]) => {
    if (!held || !ready || phase.value !== 'holding') return
    phase.value = 'revealing'
    // Keep this same icon mounted as the preview fades in behind it.
    await nextTick()
    if (!isDisposed) emit('settled')
  })

  watch(
    reducedMotion,
    (motion) => {
      if (motion === 'reduce') leverReady.value = true
    },
    { immediate: true }
  )

  onUnmounted(() => {
    isDisposed = true
    for (const timer of timers) clearTimeout(timer)
  })
</script>

<style scoped>
  /* Sizes as fractions; everything below is derived from these. */
  .lucky-machine-reveal {
    --reel-width: 0.9; /* reel cell, relative to the card */
    --icon-inset: 0.1; /* margin around an icon, relative to its cell */
    --edge-trim: 0.01; /* clipped past the image edge, see below */
  }

  .lucky-machine-frame {
    transition:
      opacity 450ms ease,
      transform 450ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  :is(.is-spinning, .is-holding, .is-revealing) .lucky-machine-frame {
    opacity: 0;
    transform: scale(0.98);
  }

  .lucky-icon-reel {
    position: absolute;
    inset: 0;
    overflow: hidden;
    opacity: 0;
    mask-image: linear-gradient(transparent, black 22%, black 78%, transparent);
    transform: scale(0.98);
    transition:
      opacity 450ms ease,
      transform 450ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .is-spinning .lucky-icon-reel {
    opacity: 1;
    transform: scale(1);
  }

  .is-holding .lucky-icon-reel,
  .is-revealing .lucky-icon-reel {
    opacity: 0;
    transform: scale(1);
    transition: none;
  }

  .lucky-icon-track {
    position: absolute;
    top: 50%;
    left: calc((1 - var(--reel-width)) * 50%);
    width: calc(var(--reel-width) * 100%);
    transform: translateY(calc(-50% / var(--reel-count)));
  }

  :is(.is-spinning, .is-holding, .is-revealing) .lucky-icon-track {
    animation: lucky-icon-spin 2s forwards;
    will-change: transform;
  }

  /* Firefox Android draws a hairline around the scaled image box. Clip just
     inside it; the icons have transparent margins, so no artwork is lost. */
  .lucky-icon-image {
    padding: calc(var(--icon-inset) * 100%);
    clip-path: inset(calc((var(--icon-inset) + var(--edge-trim)) * 100%));
  }

  .lucky-machine-winner img {
    clip-path: inset(calc(var(--edge-trim) * 100%));
  }

  .lucky-machine-winner {
    position: absolute;
    left: 50%;
    /* Match the final reel cell before expanding into the preview. */
    top: 50%;
    width: calc(var(--reel-width) * 100%);
    aspect-ratio: 1;
    /* Padding percentages are relative to the card, not to this box. */
    padding: calc(var(--reel-width) * var(--icon-inset) * 100%);
    box-sizing: border-box;
    opacity: 0;
    transform: translate(-50%, -50%);
    transition:
      width 650ms cubic-bezier(0.22, 1, 0.36, 1),
      padding 650ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .is-holding .lucky-machine-winner,
  .is-revealing .lucky-machine-winner {
    opacity: 1;
  }

  .is-revealing .lucky-machine-winner {
    width: 100%;
    padding: 0;
  }

  /* Long slow-down, a slight overshoot past the winner, then settle back. */
  @keyframes lucky-icon-spin {
    from {
      transform: translateY(calc(-50% / var(--reel-count)));
      filter: blur(4px);
      animation-timing-function: cubic-bezier(0.2, 0.6, 0.25, 1);
    }
    65% {
      filter: blur(0);
    }
    88% {
      transform: translateY(calc(-100% + 45% / var(--reel-count)));
      animation-timing-function: ease-in-out;
    }
    to {
      transform: translateY(calc(-100% + 50% / var(--reel-count)));
      filter: blur(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .lucky-machine-frame,
    .lucky-icon-reel,
    .lucky-machine-winner {
      transition: none;
    }

    .lucky-machine-frame,
    .lucky-icon-reel {
      transform: none;
    }

    :is(.is-spinning, .is-holding, .is-revealing) .lucky-icon-track {
      animation-duration: 1ms;
    }
  }
</style>
