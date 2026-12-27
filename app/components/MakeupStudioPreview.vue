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
      :class="{ whole: look.frame === 'full' }"
    >
      <Transition name="apply"
        ><MakeupStudioImage
          v-if="ready"
          :key="ready.key"
          :scene="ready"
          :label="label"
      /></Transition>
    </div>
    <n-popover
      v-if="ready && !error"
      trigger="click"
      placement="bottom-start"
    >
      <template #trigger
        ><button
          type="button"
          class="look-title overlay absolute top-2 left-2"
          :aria-label="t('common.makeup') + ', ' + title"
        >
          <span class="truncate">{{ title }}</span><n-icon
            ><ChevronDown
          /></n-icon></button
      ></template>
      <div class="grid max-w-64 gap-1 text-sm">
        <NuxtLinkLocale
          v-if="set"
          class="flex min-h-9 items-center gap-1 font-semibold"
          :to="getMakeupDetailPath(set)"
          >{{ title }} <n-icon><ExternalLinkAlt /></n-icon
        ></NuxtLinkLocale>
        <div
          v-for="slot in studioSlots"
          :key="slot"
          class="flex min-h-9 items-center justify-between gap-3"
        >
          <span class="text-xs">{{ t('type.' + slot) }}</span>
          <NuxtLinkLocale
            v-if="look.pieces[slot]"
            :to="getMakeupDetailPath(look.pieces[slot])"
            class="text-right text-rose-700 hover:underline dark:text-rose-300"
            >{{ t('item.' + look.pieces[slot] + '.name') }}</NuxtLinkLocale
          >
          <span v-else>{{ t('studio.natural') }}</span>
        </div>
      </div>
    </n-popover>
    <div
      v-if="error"
      role="alert"
      class="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 text-white"
    >
      {{ t('studio.preview_error')
      }}<n-button
        type="primary"
        size="small"
        @click="attempt++"
        >{{ t('common.retry') }}</n-button
      >
    </div>
    <n-spin
      v-else-if="loading"
      class="absolute top-3 right-3"
      size="small"
      :aria-label="t('common.loading')"
    />
  </div>
</template>
<script setup lang="ts">
  import { ChevronDown, ExternalLinkAlt } from '@vicons/fa'
  import { studioSlots } from '~~/shared/utils/makeupStudioAssets'
  const props = defineProps<{
    look: StudioLook
    label: string
    set?: number
    url: StudioLayerUrl
  }>()
  const { t, locale } = useI18n()
  const ready = shallowRef<ReturnType<typeof studioComposition>>()

  const loading = ref(false)
  const error = ref(false)
  const attempt = ref(0)
  const empty = computed(() => !Object.values(props.look.pieces).some(Boolean))

  const title = computed(() =>
    props.set
      ? studioSetLabel(t('makeup.' + props.set + '.name'), locale.value)
      : t(empty.value ? 'studio.natural' : 'studio.custom')
  )
  function decode(src: string) {
    const image = new Image()
    image.src = src
    return image.decode()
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
        const next = studioComposition(props.look, props.url)
        const pending = next.layers.filter(
          (layer) =>
            !ready.value?.layers.some((existing) => existing.src === layer.src)
        )
        loading.value = !!pending.length
        await Promise.all(pending.map((layer) => decode(layer.src)))
        if (!stale) ready.value = next
      } catch {
        if (!stale) error.value = true
      } finally {
        if (!stale) loading.value = false
      }
    },
    { immediate: true }
  )
</script>
<style scoped>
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
  .look-title {
    max-width: 90%;
  }
  @media (prefers-reduced-motion: no-preference) {
    .preview {
      transition: height 0.22s ease;
    }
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
    width: min(100%, calc(var(--preview-height) * 1.49));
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
      top: 46%;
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
