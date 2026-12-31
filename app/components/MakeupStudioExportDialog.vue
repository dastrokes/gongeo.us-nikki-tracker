<template>
  <n-modal v-model:show="show">
    <n-card
      class="flex max-h-[calc(100dvh-24px)] w-[min(calc(100vw-24px),27rem)] flex-col overflow-hidden rounded-2xl"
      content-class="app-layout-native-scrollbar min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain"
      size="small"
      :bordered="false"
      role="dialog"
      aria-modal="true"
      :aria-label="t('common.export_as_image')"
      :title="t('common.export_as_image')"
      closable
      @close="show = false"
    >
      <div
        class="relative mx-auto flex aspect-3/4 w-full max-w-[max(14rem,calc((100dvh-15rem)*3/4))] items-center justify-center"
        :aria-busy="rendering"
      >
        <img
          v-if="previewUrl"
          :src="previewUrl"
          :alt="t('lookbook.preview_image')"
          class="max-h-full max-w-full rounded-xl shadow-md ring-1 ring-black/5 transition-opacity motion-reduce:transition-none"
          :class="{ 'opacity-50': rendering || failed }"
        />
        <n-skeleton
          v-else-if="rendering"
          class="absolute! inset-0 rounded-xl"
          height="100%"
        />
        <n-spin
          v-if="rendering"
          class="absolute!"
          role="status"
          :aria-label="t('common.loading')"
        />
        <n-alert
          v-if="failed"
          type="error"
          class="absolute! inset-x-4"
        >
          {{ t('studio.preview_error') }}
          <n-button
            size="small"
            class="mt-2"
            @click="attempt++"
            >{{ t('common.retry') }}</n-button
          >
        </n-alert>
      </div>
      <template #footer>
        <div class="grid gap-3">
          <div
            class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2"
          >
            <n-radio-group
              v-model:value="frame"
              name="makeup-export-frame"
              role="radiogroup"
              :aria-label="t('studio.frame')"
            >
              <n-radio-button
                v-for="option in studioFrames"
                :key="option"
                :value="option"
                >{{ t('studio.' + option) }}</n-radio-button
              >
            </n-radio-group>
            <n-checkbox v-model:checked="includeDetails">{{
              t('studio.include_details')
            }}</n-checkbox>
          </div>
          <DownloadConfirm @confirm="download">
            <n-button
              type="primary"
              block
              :disabled="!blob || rendering || failed"
            >
              <template #icon
                ><n-icon><Download /></n-icon
              ></template>
              {{ t('common.export_as_image') }}
            </n-button>
          </DownloadConfirm>
        </div>
      </template>
    </n-card>
  </n-modal>
</template>
<script setup lang="ts">
  import { Download } from '@vicons/fa'
  import { studioSlots } from '~~/shared/utils/makeupStudioAssets'
  const props = defineProps<{ look: StudioLook; url: StudioLayerUrl }>()
  const show = defineModel<boolean>('show', { required: true })
  const { t, locale } = useI18n()
  const includeDetails = ref(true)
  // Framing here only affects the image, not the saved studio preference.
  const frame = ref(props.look.frame)
  const blob = shallowRef<Blob>()
  const previewUrl = useObjectUrl(blob)
  const rendering = ref(false)
  const failed = ref(false)
  const attempt = ref(0)

  watch(show, (open) => {
    if (!open) return
    frame.value = props.look.frame
    blob.value = undefined
  })
  // The preview is the exact file that gets downloaded.
  watch(
    [show, frame, includeDetails, attempt],
    async (_, __, onCleanup) => {
      if (!show.value) return
      let stale = false
      onCleanup(() => {
        stale = true
      })
      rendering.value = true
      failed.value = false
      try {
        const { pieces } = props.look
        const details = includeDetails.value
          ? studioSlots.map((slot) => ({
              slot,
              label: t('type.' + slot),
              name: pieces[slot]
                ? t('item.' + pieces[slot] + '.name')
                : t('studio.natural'),
              natural: !pieces[slot],
            }))
          : null
        const result = await renderStudioExport(
          studioComposition({ ...props.look, frame: frame.value }, props.url),
          details,
          locale.value
        )
        if (!stale) blob.value = result
      } catch (error) {
        if (stale) return
        console.error('Makeup export failed:', error)
        failed.value = true
      } finally {
        if (!stale) rendering.value = false
      }
    },
    { immediate: true }
  )

  async function download() {
    const file = blob.value
    if (!file) return
    // Named after the look, so different looks never overwrite each other.
    const { pieces, tone, hair } = props.look
    const hash = await hashUid(
      [
        ...studioSlots.map((slot) => pieces[slot]),
        tone,
        hair,
        frame.value,
        includeDetails.value,
      ].join()
    )
    const code = parseInt(hash.slice(0, 12), 16).toString(36).slice(-6)
    downloadImageExportBlob(file, `gongeous-makeup-${code}.png`)
  }
</script>
