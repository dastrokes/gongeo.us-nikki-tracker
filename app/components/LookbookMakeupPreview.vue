<template>
  <div
    class="mx-auto flex flex-col gap-3"
    style="--preview-height: auto; max-width: clamp(240px, 40svh, 384px)"
  >
    <MakeupStudioStage
      class="relative"
      :look="look"
      :set="studio.match(look.pieces)"
      :url="url"
      :initial-portrait="portrait"
      @update="look = { ...look, ...$event }"
    />
    <NuxtLinkLocale
      v-slot="{ href, navigate }"
      :to="{ path: '/vanity', query: studio.query(look) }"
      custom
    >
      <n-button
        tag="a"
        type="primary"
        block
        icon-placement="right"
        :href="href"
        @click="navigate"
      >
        <template #icon>
          <n-icon><ChevronRight /></n-icon>
        </template>
        {{ t('lookbook.open_beauty_lab') }}
      </n-button>
    </NuxtLinkLocale>
  </div>
</template>
<script setup lang="ts">
  import { ChevronRight } from '@vicons/fa'
  const props = defineProps<{
    initial: StudioLook
    portrait: StudioPortrait
    studio: ReturnType<typeof studioCatalog>
    url: StudioLayerUrl
  }>()
  const { t } = useI18n()
  const look = shallowRef(props.initial)
</script>
