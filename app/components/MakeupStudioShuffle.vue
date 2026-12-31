<template>
  <div class="absolute right-2 bottom-2 z-20 flex items-center gap-1">
    <button
      type="button"
      class="shuffle-button gap-2 px-3 max-sm:w-9.5 @max-[24rem]:w-9.5"
      :disabled="!canShuffle"
      @click="shuffle"
    >
      <n-icon
        class="die"
        size="16"
        :style="{ transform: `rotate(${45 + rolls * 360}deg)` }"
        aria-hidden="true"
        ><component :is="faces[face]" /></n-icon
      ><span class="max-sm:sr-only @max-[24rem]:sr-only">{{
        t('studio.surprise')
      }}</span>
    </button>
    <n-popover
      v-model:show="open"
      trigger="click"
      :placement="short ? 'right' : 'top-end'"
      :show-arrow="false"
      internal-trap-focus
      class="rounded-2xl! border border-slate-200 bg-white! shadow-xl! dark:border-white/10 dark:bg-[#24263d]!"
      role="dialog"
      :aria-label="t('studio.surprise_options')"
      @clickoutside="dismiss"
    >
      <template #trigger>
        <button
          type="button"
          class="shuffle-button min-w-9.5 gap-1 px-2.5"
          aria-haspopup="dialog"
          :aria-expanded="open"
          :aria-label="
            [t('studio.surprise_options'), locked.length || '']
              .filter(Boolean)
              .join(', ')
          "
        >
          <n-icon aria-hidden="true"
            ><Lock v-if="locked.length" /><SlidersH v-else
          /></n-icon>
          <span
            v-if="locked.length"
            class="tabular-nums"
            >{{ locked.length }}</span
          >
        </button>
      </template>
      <div
        class="w-64 max-w-[80vw] py-1"
        @keydown.esc.stop.prevent="open = false"
      >
        <div
          :id="keepId"
          class="text-sm font-medium"
        >
          {{ t('studio.surprise_keep') }}
        </div>
        <div
          class="mt-2 flex flex-wrap gap-1.5"
          role="group"
          :aria-labelledby="keepId"
        >
          <button
            v-for="slot in studioSlots"
            :key="slot"
            type="button"
            class="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-slate-100 px-3 text-sm text-slate-700 outline-offset-2 outline-(--accent-text-primary) focus-visible:outline-2 aria-pressed:bg-rose-500 aria-pressed:text-white dark:bg-slate-700 dark:text-slate-200 dark:aria-pressed:bg-rose-500 dark:aria-pressed:text-white"
            :aria-pressed="locked.includes(slot)"
            @click="toggle(slot)"
          >
            <n-icon
              :key="String(locked.includes(slot))"
              :class="{ pop: locked.includes(slot) }"
              size="12"
              aria-hidden="true"
              ><Lock v-if="locked.includes(slot)" /><LockOpen v-else /></n-icon
            >{{
              te('studio.short.' + slot)
                ? t('studio.short.' + slot)
                : t('type.' + slot)
            }}
          </button>
        </div>
        <div class="mt-3 flex min-h-9 items-center justify-between gap-3">
          <span
            :id="ownedId"
            class="text-sm font-medium"
            >{{ t('studio.surprise_owned') }}</span
          >
          <n-switch
            v-model:value="ownedOnly"
            :disabled="!hasOwned"
            :aria-labelledby="ownedId"
          />
        </div>
        <p
          v-if="initialized && !hasOwned"
          class="text-xs text-slate-500 dark:text-slate-400"
        >
          {{ t('studio.surprise_no_owned') }}
          <NuxtLinkLocale
            :to="{ path: '/makeups', query: { edit: 1 } }"
            class="inline-block py-1 font-medium text-rose-600 underline-offset-2 outline-(--accent-text-primary) hover:underline focus-visible:outline-2 dark:text-rose-300"
            >{{ t('navigation.makeup') }}</NuxtLinkLocale
          >
        </p>
      </div>
    </n-popover>
  </div>
</template>
<script setup lang="ts">
  import {
    DiceOne,
    DiceTwo,
    DiceThree,
    DiceFour,
    DiceFive,
    DiceSix,
    Lock,
    LockOpen,
    SlidersH,
  } from '@vicons/fa'
  import {
    studioSlots,
    type StudioSlot,
  } from '~~/shared/utils/makeupStudioAssets'
  const props = defineProps<{
    studio: ReturnType<typeof studioCatalog>
    pieces: StudioPieces
  }>()
  const emit = defineEmits<{ shuffle: [pieces: StudioPieces] }>()
  const { t, te } = useI18n()
  const { index } = useCatalogIndex()
  const { activeRegionScope } = useWardrobeSettings()
  // The makeup grid beside the portrait loads the wardrobe.
  const { initialized, error, isMakeupOwned } = useWardrobe()

  // A phone on its side has no room above the button.
  const short = useMediaQuery('(max-height: 540px)')
  const open = ref(false)
  // A tap outside closes the options as the finger lifts. Its click would then
  // land on what is underneath: the button would open them again.
  function dismiss(event: Event) {
    if (event.type === 'touchend' && event.cancelable) event.preventDefault()
  }
  const keepId = useId()
  const ownedId = useId()
  const locked = ref<StudioSlot[]>([])
  const ownedOnly = ref(false)
  function toggle(slot: StudioSlot) {
    locked.value = locked.value.includes(slot)
      ? locked.value.filter((value) => value !== slot)
      : [...locked.value, slot]
  }

  // The same region rules as the grid, so nothing hidden there turns up here.
  const available = computed(() =>
    studioSlots.map((slot) => {
      const drawn = new Set(props.studio.idsFor(slot))
      const { ids } = getLocalStaticCatalogListingMatchingIds({
        index: index.value!,
        query: {
          entity: 'makeup',
          page: 1,
          pageSize: 1,
          regionScope: activeRegionScope.value,
          filters: { type: slot },
        },
      })
      return { slot, ids: ids.filter((id) => drawn.has(id)) }
    })
  )
  const owned = computed(() =>
    initialized.value && !error.value
      ? available.value.map(({ slot, ids }) => ({
          slot,
          ids: ids.filter((id) => isMakeupOwned(id)),
        }))
      : []
  )
  const hasOwned = computed(() => owned.value.some(({ ids }) => ids.length))
  watch(hasOwned, (value) => {
    if (!value) ownedOnly.value = false
  })
  // What each unlocked slot can change to. A slot without choices stays as it is.
  const choices = computed(() =>
    (ownedOnly.value ? owned.value : available.value)
      .filter(({ slot }) => !locked.value.includes(slot))
      .map(({ slot, ids }) => ({
        slot,
        ids: ids.filter((id) => id !== props.pieces[slot]),
      }))
      .filter(({ ids }) => ids.length)
  )
  const canShuffle = computed(() => choices.value.length > 0)
  // Rests on its corner and rolls in quarter turns like DiceAnimation.
  const faces = [DiceOne, DiceTwo, DiceThree, DiceFour, DiceFive, DiceSix]
  const face = ref(4)
  const rolls = ref(0)
  const reducedMotion = usePreferredReducedMotion()
  const turnFace = () => {
    face.value = (face.value + 1 + Math.floor(Math.random() * 5)) % 6
  }
  // The faces change more slowly as the die comes to rest.
  const gaps = [90, 130, 190]
  let step = 0
  const { start: nextFace } = useTimeoutFn(
    () => {
      turnFace()
      if (++step < gaps.length) nextFace()
    },
    () => gaps[step]!,
    { immediate: false }
  )
  function roll() {
    rolls.value++
    turnFace()
    if (reducedMotion.value === 'reduce') return
    step = 0
    nextFace()
  }
  function shuffle() {
    roll()
    const pieces = { ...props.pieces }
    for (const { slot, ids } of choices.value)
      pieces[slot] = ids[Math.floor(Math.random() * ids.length)]!
    emit('shuffle', pieces)
  }
</script>
<style scoped>
  /* Matches the set's name on the opposite corner of the portrait. */
  .shuffle-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 38px;
    border-radius: 999px;
    background: rgb(15 23 42/0.72);
    color: white;
    font-size: 13px;
    font-weight: 500;
    white-space: nowrap;
    transition: background-color 150ms ease;
  }
  .shuffle-button:enabled:hover {
    background: rgb(15 23 42/0.88);
  }
  .shuffle-button:disabled {
    color: rgb(255 255 255/0.6);
  }
  .shuffle-button:focus-visible {
    outline: 2px solid white;
    outline-offset: -4px;
  }
  @media (prefers-reduced-motion: no-preference) {
    .shuffle-button {
      transition:
        background-color 150ms ease,
        scale 150ms ease;
    }
    .shuffle-button:enabled:active {
      scale: 0.96;
    }
    .die {
      transition: transform 700ms cubic-bezier(0.15, 0.65, 0.2, 1);
    }
    .pop {
      animation: pop 220ms ease-out;
    }
  }
  @keyframes pop {
    from {
      transform: scale(0.6) rotate(-12deg);
    }
    60% {
      transform: scale(1.2);
    }
  }
</style>
