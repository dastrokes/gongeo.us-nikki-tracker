<template>
  <section
    class="relative min-w-0"
    :aria-label="previewLabel"
  >
    <MakeupStudioPreview
      :look="look"
      :initial-portrait="initialPortrait"
      :url="url"
      :label="previewLabel"
      :set="set"
      @retry="emit('retry')"
    />
    <div
      v-if="toneHint"
      role="status"
      class="pointer-events-none absolute inset-x-0 bottom-14 z-30 flex justify-center"
    >
      <span class="rounded-full bg-slate-900/75 px-3 py-1 text-xs text-white">{{
        toneHint
      }}</span>
    </div>
    <div
      class="view-controls flex flex-wrap items-center justify-between gap-1 lg:mt-2"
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
      <div class="flex">
        <n-popover
          v-if="studioHairs.length > 1"
          v-model:show="hairOpen"
          trigger="click"
          placement="top"
        >
          <template #trigger>
            <button
              type="button"
              class="swatch grid size-10 place-items-center rounded-full"
              :aria-label="t('type.hair') + ', ' + hairLabel(look.hair)"
              :aria-expanded="hairOpen"
              :title="t('type.hair')"
            >
              <img
                :src="hairImage(look.hair)"
                alt=""
                class="size-7 rounded-full object-cover object-top ring-1 ring-black/10 lg:size-8"
              />
            </button>
          </template>
          <div
            class="grid gap-1"
            role="group"
            :aria-label="t('type.hair')"
          >
            <button
              v-for="{ id } in studioHairs"
              :key="id"
              type="button"
              :aria-pressed="look.hair === id"
              class="flex min-h-14 items-center gap-3 rounded-xl p-1 pr-3 text-left text-sm font-medium hover:bg-rose-50 aria-pressed:text-rose-700 aria-pressed:ring-2 aria-pressed:ring-rose-500 aria-pressed:ring-inset dark:hover:bg-rose-400/10 dark:aria-pressed:text-rose-200"
              @click="selectHair(id)"
            >
              <img
                :src="hairImage(id)"
                alt=""
                class="size-14 rounded-lg object-cover object-top"
              />
              <span class="flex-1">{{ hairLabel(id) }}</span>
              <n-icon v-if="look.hair === id"><Check /></n-icon>
            </button>
          </div>
        </n-popover>
        <div
          class="flex"
          role="group"
          :aria-label="t('type.skinTones')"
        >
          <button
            v-for="tone in studioTones"
            :key="tone"
            type="button"
            :aria-label="toneName(tone)"
            :title="toneName(tone)"
            :aria-pressed="look.tone === tone"
            class="swatch grid size-10 place-items-center rounded-full"
            @click="selectTone(tone)"
          >
            <span
              class="grid size-6 place-items-center rounded-full shadow-inner ring-1 ring-black/10 lg:size-7"
              :class="{
                'ring-2! ring-rose-500! ring-offset-2 dark:ring-offset-slate-900':
                  look.tone === tone,
              }"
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
    url: StudioLayerUrl
  }>()
  const emit = defineEmits<{
    retry: []
    update: [change: Partial<StudioLook>]
  }>()
  const { t } = useI18n()
  const update = (change: Partial<StudioLook>) => emit('update', change)
  const hairOpen = ref(false)
  // The bare portrait in the chosen skin tone doubles as the hairstyle's picture.
  const hairImage = (hair: string) =>
    props.url(studioBasePath(hair, props.look.tone), 160)
  const hairLabel = (hair: string) =>
    t(
      studioHairs.find(({ id }) => id === hair)!.bangs
        ? 'compendium.search_field.bangs'
        : 'filter.bangs.no_bangs'
    )
  function selectHair(hair: string) {
    update({ hair })
    hairOpen.value = false
  }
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
      width: 34px !important;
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
