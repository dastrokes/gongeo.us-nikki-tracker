<template>
  <div
    class="mx-auto flex flex-col gap-3"
    style="
      --preview-height: min(50svh, 480px);
      --plate-ratio: 0.8;
      --plate-top: 50%;
      max-width: clamp(240px, 40svh, 384px);
    "
  >
    <MakeupStudioStage
      :look="look"
      :set="studio.match(look.pieces)"
      :url="url"
      :initial-portrait="portrait"
      @update="look = { ...look, ...$event }"
    />
    <NuxtLinkLocale
      :to="{ path: '/vanity', query: studio.query(look) }"
      class="flex min-h-10 items-center justify-center gap-2 rounded-xl bg-rose-500 px-3 text-center font-semibold text-white hover:bg-rose-400"
    >
      {{ t('lookbook.open_beauty_lab') }}
      <n-icon><ExternalLinkAlt /></n-icon>
    </NuxtLinkLocale>
  </div>
</template>
<script setup lang="ts">
  import { ExternalLinkAlt } from '@vicons/fa'
  const props = defineProps<{
    initial: StudioLook
    portrait: StudioPortrait
    studio: ReturnType<typeof studioCatalog>
    url: StudioLayerUrl
  }>()
  const { t } = useI18n()
  const look = shallowRef(props.initial)
</script>
