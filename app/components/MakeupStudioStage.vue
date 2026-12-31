<template>
  <section
    class="@container min-w-0"
    :aria-label="previewLabel"
  >
    <MakeupStudioPreview
      :look="look"
      :initial-portrait="initialPortrait"
      :url="url"
      :label="previewLabel"
      :set="set"
      :surprise="surprise"
      @retry="emit('retry')"
    >
      <slot />
      <div
        v-if="toneHint"
        role="status"
        class="pointer-events-none absolute inset-x-0 z-30 flex justify-center"
        :class="$slots.default ? 'bottom-13' : 'bottom-2'"
      >
        <span
          class="rounded-full bg-slate-900/75 px-3 py-1 text-xs text-white"
          >{{ toneHint }}</span
        >
      </div>
    </MakeupStudioPreview>
    <div
      class="view-controls flex flex-wrap items-center justify-between gap-x-2 gap-y-1 py-1 lg:mt-2"
    >
      <n-button-group
        role="group"
        :aria-label="t('studio.frame')"
      >
        <n-button
          v-for="frame in studioFrames"
          :key="frame"
          size="small"
          :aria-pressed="look.frame === frame"
          :type="look.frame === frame ? 'primary' : 'default'"
          @click="update({ frame })"
          >{{ t('studio.' + frame) }}</n-button
        >
      </n-button-group>
      <!-- Keeps hair and skin on opposite edges when they wrap to their own row. -->
      <div class="flex grow items-center justify-between gap-2">
        <div
          v-if="studioHairs.length > 1"
          class="flex items-center rounded-full bg-slate-100 px-0.5 @min-[21rem]:mx-auto dark:bg-slate-800"
          role="group"
          :aria-label="t('type.hair')"
        >
          <button
            v-for="{ id } in studioHairs"
            :key="id"
            type="button"
            :aria-label="hairLabel(id)"
            :aria-pressed="look.hair === id"
            class="swatch grid h-10 place-items-center rounded-full"
            @click="update({ hair: id })"
          >
            <img
              :src="hairImage(id)"
              alt=""
              class="size-6 rounded-full object-cover object-top ring-1 ring-black/10 xl:size-7"
              :class="{ [selectedRing]: look.hair === id }"
            />
          </button>
        </div>
        <div
          class="flex items-center rounded-full bg-slate-100 px-0.5 dark:bg-slate-800"
          role="group"
          :aria-label="t('type.skinTones')"
        >
          <button
            v-for="tone in studioTones"
            :key="tone"
            type="button"
            :aria-label="toneName(tone)"
            :aria-pressed="look.tone === tone"
            class="swatch grid h-10 place-items-center rounded-full"
            @click="selectTone(tone)"
          >
            <span
              class="grid size-6 place-items-center rounded-full shadow-inner ring-1 ring-black/10 xl:size-7"
              :class="{ [selectedRing]: look.tone === tone }"
              :style="{ backgroundColor: studioToneInfo[tone]?.color }"
            >
              <n-icon
                v-if="look.tone === tone"
                :class="tone === '02' ? 'text-white' : 'text-slate-900'"
                size="12"
                ><Check
              /></n-icon>
            </span>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
<script setup lang="ts">
  import { Check } from '@vicons/fa'
  import { studioBasePath } from '~~/shared/utils/makeupStudioAssets'
  const props = defineProps<{
    initialPortrait?: StudioPortrait
    look: StudioLook
    set?: number
    /** Counts the looks that arrive with a flourish. */
    surprise?: number
    url: StudioLayerUrl
  }>()
  const emit = defineEmits<{
    retry: []
    update: [change: Partial<StudioLook>]
  }>()
  const { t } = useI18n()
  const update = (change: Partial<StudioLook>) => emit('update', change)
  const selectedRing =
    'ring-2! ring-rose-500! ring-offset-2 ring-offset-slate-100 dark:ring-offset-slate-800'
  // The bare portrait in the chosen skin tone doubles as the hairstyle's picture.
  const hairImage = (hair: string) =>
    props.url(studioBasePath(studioFolderOf(hair), props.look.tone), 160)
  const hairLabel = (hair: string) =>
    t(
      studioHairs.find(({ id }) => id === hair)!.bangs
        ? 'compendium.search_field.bangs'
        : 'filter.bangs.no_bangs'
    )
  const toneHint = ref('')
  const { start: hideTone } = useTimeoutFn(
    () => {
      toneHint.value = ''
    },
    1600,
    { immediate: false }
  )
  function selectTone(tone: string) {
    update({ tone })
    toneHint.value = toneName(tone)
    hideTone()
  }
  const toneName = (tone: string) =>
    t('item.' + studioToneInfo[tone]!.id + '.name')
  const previewLabel = computed(() =>
    [
      t('common.makeup'),
      toneName(props.look.tone),
      hairLabel(props.look.hair),
      ...Object.values(props.look.pieces)
        .filter(Boolean)
        .map((id) => t('item.' + id + '.name')),
    ].join(', ')
  )
</script>
<style scoped>
  .view-controls {
    min-height: 48px;
  }
  .view-controls :deep(.n-button) {
    height: 40px;
    padding-inline: 7px;
  }

  .swatch {
    width: 36px;
    cursor: pointer;
  }
  .swatch:focus-visible {
    outline: 2px solid var(--accent-text-primary);
    outline-offset: 2px;
  }
  @media (max-width: 389px) {
    .view-controls :deep(.n-button) {
      padding-inline: 4px;
    }
    .swatch {
      width: 34px;
    }
  }
  @media (min-width: 1024px) and (max-width: 1279px) {
    .view-controls :deep(.n-button) {
      padding-inline: 5px;
    }
    .swatch {
      width: 32px;
    }
  }
  @media (min-width: 640px) and (max-width: 1023px) and (orientation: landscape) {
    .view-controls :deep(.n-button) {
      padding-inline: 5px;
    }
    .swatch {
      width: 35px;
    }
  }
</style>
