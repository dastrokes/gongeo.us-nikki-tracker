<template>
  <div class="studio mx-auto max-w-7xl px-2 sm:px-0">
    <header class="mb-3 flex min-h-11 items-center gap-1 sm:mb-6 sm:gap-3">
      <NuxtLinkLocale
        v-slot="{ href, navigate }"
        to="/makeups"
        custom
      >
        <n-button
          tag="a"
          :href="href"
          circle
          quaternary
          size="large"
          :aria-label="t('navigation.makeup')"
          :title="t('navigation.makeup')"
          @click="navigate"
        >
          <template #icon
            ><n-icon><ArrowLeft /></n-icon
          ></template>
        </n-button>
      </NuxtLinkLocale>
      <div class="min-w-0 flex-1">
        <h1 class="page-title">{{ t('studio.title') }}</h1>
        <p
          class="mt-1 hidden max-w-2xl text-sm leading-6 text-slate-600 lg:block dark:text-slate-300"
        >
          {{ t('studio.description') }}
        </p>
      </div>
      <n-popover
        trigger="click"
        placement="bottom-end"
      >
        <template #trigger>
          <n-button
            round
            secondary
            :disabled="!look"
            :aria-label="t('common.export_as_image')"
            :title="t('common.export_as_image')"
            :loading="exporting"
          >
            <template #icon
              ><n-icon><Download /></n-icon
            ></template>
            <span class="hidden sm:inline">{{
              t('common.export_as_image')
            }}</span>
          </n-button>
        </template>
        <div class="grid max-w-[80vw] gap-3 py-1">
          <n-checkbox v-model:checked="includeDetails">{{
            t('studio.include_details')
          }}</n-checkbox>
          <n-button
            type="primary"
            :loading="exporting"
            @click="exportPortrait"
            >{{ t('common.export_as_image') }}</n-button
          >
        </div>
      </n-popover>
      <n-button
        round
        type="primary"
        :disabled="!look"
        :aria-label="t('tierlist.share.copy_link')"
        :title="t('tierlist.share.copy_link')"
        @click="share"
      >
        <template #icon
          ><n-icon><Check v-if="copied" /><Link v-else /></n-icon
        ></template>
        <span class="hidden sm:inline">{{
          t('tierlist.share.copy_link')
        }}</span>
      </n-button>
    </header>
    <n-modal
      :show="!!manualLink"
      preset="card"
      :title="t('tierlist.share.copy_link')"
      class="max-w-md"
      style="width: min(92vw, 28rem)"
      @close="manualLink = ''"
      @update:show="manualLink = ''"
      @after-enter="linkField?.select()"
    >
      <textarea
        ref="linkField"
        class="w-full resize-none rounded-lg border border-slate-400 p-2 text-sm"
        rows="3"
        readonly
        :aria-label="t('tierlist.share.copy_link')"
        :value="manualLink"
        @focus="linkField?.select()"
        @click="linkField?.select()"
      />
      <p class="mt-1 text-sm">{{ t('creation_hub.template.copy_fallback') }}</p>
    </n-modal>
    <n-result
      v-if="failed"
      status="error"
      :title="t('compendium.error_title')"
    >
      <template #footer
        ><n-button @click="load">{{ t('common.retry') }}</n-button></template
      >
    </n-result>
    <div
      v-else-if="studio && look"
      class="workspace min-h-0 items-start lg:gap-5"
    >
      <section
        class="studio-stage min-w-0 bg-white px-1 pt-1 lg:rounded-2xl lg:p-3 lg:shadow-sm dark:bg-[#1e2035]"
        :aria-label="previewLabel"
      >
        <MakeupStudioPreview
          :look="look"
          :url="layerUrl"
          :label="previewLabel"
          :set="set"
          @retry="library?.retryFailedImages()"
        />
        <div
          v-if="toneHint"
          role="status"
          class="pointer-events-none absolute inset-x-0 bottom-14 z-30 flex justify-center"
        >
          <span
            class="rounded-full bg-slate-900/75 px-3 py-1 text-xs text-white"
            >{{ toneHint }}</span
          >
        </div>
        <div
          class="view-controls flex items-center justify-between gap-1 lg:mt-2 lg:flex-wrap"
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
                  :style="{ backgroundColor: tones[tone]?.color }"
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
      <div
        class="studio-controls flex min-h-0 min-w-0 flex-col rounded-b-2xl bg-white lg:rounded-2xl lg:shadow-sm dark:bg-[#1e2035]"
      >
        <n-alert
          v-if="invalid"
          type="warning"
          >{{ t('studio.invalid') }}</n-alert
        >
        <MakeupStudioLibrary
          ref="library"
          v-model:active="active"
          :url="layerUrl"
          :studio="studio"
          :look="look"
          :set="set"
          :can-undo="canUndo"
          :can-redo="canRedo"
          :can-reset="canReset"
          :show-reset="showReset"
          @redo="redo"
          @equip="equip"
          @undo="undo"
          @reset="reset"
          @clear-all="clearAll"
        />
      </div>
    </div>
    <div
      v-else
      role="status"
      class="grid gap-3 lg:grid-cols-[36%_1fr]"
      :aria-label="t('common.loading')"
    >
      <div class="placeholder overflow-hidden rounded-2xl">
        <n-skeleton height="100%" />
      </div>
      <div class="space-y-3">
        <n-skeleton
          height="40px"
          width="60%"
        /><n-skeleton height="42px" />
        <div class="grid grid-cols-3 gap-2 lg:grid-cols-4">
          <n-skeleton
            v-for="i in 12"
            :key="i"
            height="144px"
          />
        </div>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
  import { ArrowLeft, Link, Check, Download } from '@vicons/fa'
  import {
    studioBasePath,
    studioSlots,
  } from '~~/shared/utils/makeupStudioAssets'
  definePageMeta({ key: (route) => route.fullPath })
  const library = useTemplateRef('library')
  const linkField = useTemplateRef('linkField')
  const { t } = useI18n()
  useSeoMeta({
    title: () =>
      t('studio.title') +
      ' - ' +
      t('meta.game_title') +
      ' - ' +
      t('navigation.title'),
    description: () => t('studio.description'),
  })
  const {
    studio,
    failed,
    load,
    active,
    look,
    set,
    invalid,
    canUndo,
    canRedo,
    redo,
    copied,
    manualLink,
    showReset,
    canReset,
    update,
    equip,
    undo,
    reset,
    clearAll,
    share,
  } = useMakeupStudio()

  const image = useImage()
  const { getImageSrc } = imageProvider()
  const layerUrl: StudioLayerUrl = (key, width) =>
    image(getImageSrc('static', '/images/makeups/' + key + '.png'), {
      format: 'webp',
      quality: 80,
      width,
    })
  const includeDetails = ref(true)
  const message = useMessage()
  const exporting = ref(false)
  async function exportPortrait() {
    if (!look.value || exporting.value) return
    exporting.value = true
    try {
      const scene = studioComposition(look.value, layerUrl)
      const pieces = look.value.pieces
      const details = includeDetails.value
        ? studioSlots.map((slot) => ({
            label: t('type.' + slot),
            name: pieces[slot]
              ? t('item.' + pieces[slot] + '.name')
              : t('studio.natural'),
          }))
        : []
      const canvas = document.createElement('canvas')
      canvas.width = scene.viewWidth
      const rowHeight = Math.round(canvas.width * 0.061)
      const footerHeight = details.length ? rowHeight * (details.length + 1) : 0
      canvas.height = scene.viewHeight + footerHeight
      const ctx = canvas.getContext('2d')!
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, 0, canvas.width, scene.viewHeight)
      ctx.clip()
      ctx.translate(-scene.left, -scene.top)
      const images = await Promise.all(
        scene.layers.map(async (layer) => {
          const img = new Image()
          img.crossOrigin = 'anonymous'
          img.src = layer.src
          await img.decode()
          return img
        })
      )
      scene.layers.forEach((layer, i) =>
        ctx.drawImage(images[i]!, ...layer.rect)
      )
      ctx.restore()
      if (details.length) {
        await document.fonts.ready
        ctx.translate(0, scene.viewHeight)
        ctx.fillStyle = '#fff8fa'
        ctx.fillRect(0, 0, canvas.width, footerHeight)
        ctx.textBaseline = 'middle'
        const padding = Math.round(canvas.width * 0.05)
        const size = Math.round(canvas.width * 0.03)
        details.forEach(({ label, name }, i) => {
          const y = (i + 1) * rowHeight
          ctx.fillStyle = '#695869'
          ctx.font = '500 ' + Math.round(size * 0.85) + 'px Outfit, sans-serif'
          ctx.textAlign = 'left'
          const labelWidth = Math.min(
            ctx.measureText(label).width,
            canvas.width * 0.34
          )
          ctx.fillText(label, padding, y, labelWidth)
          ctx.fillStyle = '#261e31'
          ctx.font = '600 ' + size + 'px Outfit, sans-serif'
          ctx.textAlign = 'right'
          ctx.fillText(
            name,
            canvas.width - padding,
            y,
            canvas.width - 2.5 * padding - labelWidth
          )
        })
      }
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/png')
      )
      if (!blob) throw new Error('PNG export failed')
      downloadImageExportBlob(blob, 'makeup-studio.png')
    } catch {
      message.error(t('tracker.export.error'))
    } finally {
      exporting.value = false
    }
  }
  const tones: Record<string, { id: number; color: string }> = {
    '01': { id: 1020860042, color: '#f0d3ca' },
    '04': { id: 1023860042, color: '#f8e4e2' },
    '03': { id: 1022860042, color: '#c08d63' },
    '02': { id: 1021860042, color: '#74503f' },
  }
  const hairOpen = ref(false)
  // The bare portrait in the chosen skin tone doubles as the hairstyle's picture.
  const hairImage = (hair: string) =>
    layerUrl(studioBasePath(hair, look.value!.tone), 160)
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
  const toneName = (tone: string) => t('item.' + tones[tone]!.id + '.name')
  const previewLabel = computed(() =>
    [
      t('common.makeup'),
      look.value ? toneName(look.value.tone) : '',
      look.value ? hairLabel(look.value.hair) : '',
      ...Object.values(look.value?.pieces ?? {})
        .filter(Boolean)
        .map((id) => t('item.' + id + '.name')),
    ].join(', ')
  )
</script>
<style scoped>
  .studio {
    --preview-height: min(38svh, 110vw, 420px);
    --stage-height: calc(var(--preview-height) + 52px);
  }
  .studio :deep(header .n-button) {
    min-width: 38px;
    min-height: 38px;
  }
  @media (max-width: 639px) {
    .studio :deep(header .n-button) {
      width: 38px;
      padding: 0;
    }
    .studio :deep(header .n-button__icon) {
      margin: 0;
    }
    .studio :deep(header .n-button__content) {
      display: none;
    }
  }
  .placeholder {
    height: var(--stage-height);
  }
  .studio :deep(button:not(:disabled)) {
    cursor: pointer;
  }
  .studio :deep(:focus-visible) {
    outline: 2px solid var(--accent-text-primary, #e11d48);
    outline-offset: 2px;
  }
  .view-controls {
    min-height: 48px;
  }
  .view-controls :deep(.n-button) {
    height: 40px;
    padding-inline: 7px;
  }
  @media (max-width: 1023px) {
    .studio-stage {
      overflow: hidden;
      border-radius: 16px 16px 0 0;
      position: relative;
    }
  }
  @media (max-width: 389px) {
    .page-title {
      font-size: 19px;
    }
    .view-controls :deep(.n-button) {
      padding-inline: 4px;
    }
    .swatch {
      width: 34px !important;
    }
  }

  @media (min-width: 640px) and (max-width: 1023px) and (orientation: portrait) {
    .studio {
      --plate-ratio: 1.18;
    }
    .workspace {
      max-width: 760px;
      margin-inline: auto;
    }
  }
  @media (min-width: 640px) and (max-width: 1023px) and (orientation: landscape) {
    .studio {
      --preview-height: clamp(198px, calc(100svh - 160px), 48vw);
    }
    .workspace {
      display: grid;
      grid-template-columns: minmax(290px, 40%) minmax(0, 1fr);
      gap: 8px;
    }
    .studio-stage,
    .studio-controls {
      border-radius: 16px;
    }
    .view-controls :deep(.n-button) {
      padding-inline: 5px;
    }
    .swatch {
      width: 35px;
    }
  }
  @media (min-width: 1024px) {
    .workspace {
      display: grid;
      grid-template-columns: minmax(0, 36%) minmax(0, 1fr);
    }
    .studio-stage {
      position: sticky;
      top: 8px;
      width: min(100%, max(350px, calc((100dvh - 232px) * 0.8)));
      justify-self: center;
    }
  }
</style>
