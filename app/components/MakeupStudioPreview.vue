<template>
  <div
    class="preview relative isolate overflow-hidden rounded-2xl bg-slate-200 dark:bg-slate-800"
    :aria-busy="loading"
  >
    <n-skeleton
      v-if="!ready"
      height="100%"
    />
    <MakeupStudioImage
      v-if="ready"
      :scene="ready"
      aria-hidden="true"
      class="scale-125 blur-xl lg:hidden"
    />
    <div
      class="plate"
      :class="{ whole: ready?.frame === 'full' }"
    >
      <Transition name="apply"
        ><MakeupStudioImage
          v-if="ready"
          :key="ready.key"
          :scene="ready"
          :images="ready.images"
          :label="label"
      /></Transition>
    </div>
    <template v-if="ready && !error">
      <NuxtLinkLocale
        v-if="set"
        :to="getMakeupDetailPath(set)"
        class="look-title overlay absolute top-2 left-2"
      >
        <span class="truncate">{{
          studioSetLabel(t('makeup.' + set + '.name'), locale)
        }}</span><n-icon><ChevronRight /></n-icon>
      </NuxtLinkLocale>
      <!-- The share card's strips, one fixed column per slot. -->
      <ul
        class="pieces @container absolute inset-x-0 bottom-0 z-20 flex gap-2 px-2.5"
      >
        <li
          v-for="{ slot, name, outfit, to } in columns"
          :key="slot"
          class="min-w-0 flex-1"
        >
          <component
            :is="to ? NuxtLinkLocale : 'div'"
            :to="to"
            class="group block rounded-md"
          >
            <n-tooltip :disabled="!to"
              ><template #trigger
                ><span class="block py-2.5 lg:py-3">
                  <span
                    class="block h-2.5 rounded-full lg:h-3"
                    :class="
                      to
                        ? 'bg-slate-300 dark:bg-slate-600'
                        : 'border border-slate-400/70 dark:border-slate-500'
                    "
                    :style="{ backgroundImage: to && strips[slot] }"
                  />
                  <span
                    class="mt-1 flex items-center gap-0.5 text-[11px] leading-tight font-medium text-[#695869] lg:mt-1.5 @min-[22rem]:text-xs dark:text-slate-300"
                    :class="to ? 'group-hover:underline' : 'opacity-70'"
                    aria-hidden="true"
                  >
                    <span class="min-w-0 wrap-break-word hyphens-auto">{{
                      te('studio.short.' + slot)
                        ? t('studio.short.' + slot)
                        : t('type.' + slot)
                    }}</span><n-icon
                      v-if="to"
                      class="shrink-0 @max-[17rem]:hidden!"
                      size="8"
                      ><ChevronRight
                    /></n-icon>
                  </span> </span
              ></template>
              <div class="flex items-center gap-2.5">
                <NuxtImg
                  v-if="outfit"
                  :src="getImageSrc('outfit', outfit.id)"
                  alt=""
                  class="h-20 w-14 shrink-0 object-contain"
                  preset="tallSm"
                  fit="inside"
                  sizes="60px"
                />
                <div class="max-w-40">
                  <div class="font-medium">{{ name }}</div>
                  <div
                    v-if="outfit"
                    class="mt-0.5 text-xs opacity-75"
                  >
                    {{ outfit.name }}
                  </div>
                </div>
              </div>
            </n-tooltip>
            <span class="sr-only">{{
              [t('type.' + slot), name, outfit?.name].filter(Boolean).join(', ')
            }}</span>
          </component>
        </li>
      </ul>
    </template>
    <div
      v-if="error"
      role="alert"
      class="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 text-white"
    >
      {{ t('studio.preview_error')
      }}<n-button
        type="primary"
        size="small"
        @click="retry"
        >{{ t('common.retry') }}</n-button
      >
    </div>
    <Transition name="pending">
      <n-spin
        v-if="loading && !error"
        class="absolute top-3 right-3"
        size="small"
        :aria-label="t('common.loading')"
      />
    </Transition>
  </div>
</template>
<script setup lang="ts">
  import { ChevronRight } from '@vicons/fa'
  import {
    studioSlots,
    type StudioSlot,
  } from '~~/shared/utils/makeupStudioAssets'
  const props = defineProps<{
    look: StudioLook
    initialPortrait?: StudioPortrait
    label: string
    set?: number
    url: StudioLayerUrl
  }>()
  const { t, te, locale } = useI18n()
  const ready = shallowRef<StudioPortrait>(props.initialPortrait)

  const loading = ref(false)
  const error = ref(false)
  const emit = defineEmits<{ retry: [] }>()
  const attempt = ref(0)
  function retry() {
    attempt.value++
    emit('retry')
  }
  watch(
    [() => props.look, attempt],
    async (_, __, onCleanup) => {
      let stale = false
      onCleanup(() => {
        stale = true
      })
      error.value = false
      try {
        const previous = ready.value
        const next = studioComposition(props.look, props.url)
        if (previous?.key === next.key) {
          ready.value = {
            ...next,
            images: previous.images,
          }
          return
        }
        loading.value = true
        const portrait = await loadStudioPortrait(next, previous)
        if (!stale) ready.value = portrait
      } catch {
        if (!stale) error.value = true
      } finally {
        if (!stale) loading.value = false
      }
    },
    { immediate: !props.initialPortrait }
  )

  const { getImageSrc } = imageProvider()
  const { index } = useCatalogIndex()
  // A set's outfits are one outfit and its evolutions; the lowest ID is the
  // base, or the evolution the makeup belongs to.
  function outfitOf(id: number) {
    const outfits = (
      index.value?.fullMakeupIdsByMakeupId.get(id) ?? []
    ).flatMap((set) => index.value!.outfitIdsByFullMakeupId.get(set) ?? [])
    if (!outfits.length) return
    const outfit = Math.min(...outfits)
    return { id: outfit, name: t('outfit.' + outfit + '.name') }
  }
  const NuxtLinkLocale = resolveComponent('NuxtLinkLocale')
  const columns = computed(() =>
    studioSlots.map((slot) => {
      const id = props.look.pieces[slot]
      return {
        slot,
        name: id ? t('item.' + id + '.name') : t('studio.natural'),
        outfit: id ? outfitOf(id) : undefined,
        to: id ? getMakeupDetailPath(id) : undefined,
      }
    })
  )
  const strips = shallowRef<Partial<Record<StudioSlot, string>>>({})
  watch(
    ready,
    async (scene, _, onCleanup) => {
      if (!scene) return
      let stale = false
      onCleanup(() => {
        stale = true
      })
      const entries = await Promise.all(
        scene.layers.flatMap(({ slot }) =>
          slot
            ? studioPalette(scene, slot).then(
                (colors) => [slot, stripGradient(colors)] as const,
                // The link still works on a plain strip.
                () => [slot, undefined] as const
              )
            : []
        )
      )
      if (!stale) strips.value = Object.fromEntries(entries)
    },
    { immediate: true }
  )
  function stripGradient(colors: string[]) {
    if (!colors.length) return
    const stops = colors.length > 1 ? colors : [colors[0], colors[0]]
    return 'linear-gradient(90deg, ' + stops.join(', ') + ')'
  }
</script>
<style scoped>
  .pending-enter-active {
    transition: opacity 100ms ease 150ms;
  }
  .pending-enter-from {
    opacity: 0;
  }
  @media (prefers-reduced-motion: no-preference) {
    .apply-enter-active {
      transition: opacity 180ms ease;
      z-index: 1;
    }
    .apply-leave-active {
      transition: opacity 180ms step-end;
    }
    .apply-enter-from,
    .apply-leave-to {
      opacity: 0;
    }
  }
  .overlay {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    background: rgb(15 23 42/0.72);
    color: white;
    padding: 0 12px;
    min-height: 38px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 500;
    z-index: 20;
  }
  .overlay:focus-visible {
    outline: 2px solid white;
    outline-offset: -4px;
  }
  .pieces {
    background: rgb(255 250 251/0.9);
  }
  .dark .pieces {
    background: rgb(30 32 53/0.88);
  }
  .look-title {
    max-width: 90%;
  }
  .preview {
    height: var(--preview-height);
    background: linear-gradient(135deg, #aaaed0, #efe2e6 55%, #f5d9c9);
  }
  .plate {
    display: block;
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    aspect-ratio: 4/5;
    width: min(100%, calc(var(--preview-height) * var(--plate-ratio, 1.49)));
  }
  .plate.whole {
    height: 100%;
    width: auto;
  }
  @media (max-width: 1023px) {
    .overlay {
      padding-inline: 8px;
    }
    .plate:not(.whole) {
      top: var(--plate-top, 44%);
    }
  }
  @media (max-height: 540px) and (min-width: 640px) and (max-width: 1023px) {
    .overlay {
      min-height: 34px;
    }
  }
  @media (min-width: 1024px) {
    .preview {
      height: auto;
      aspect-ratio: 4/5;
    }
    .plate,
    .plate.whole {
      height: auto;
      width: 100%;
    }
  }
</style>
