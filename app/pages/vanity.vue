<template>
  <div class="studio mx-auto max-w-7xl px-2 sm:px-0">
    <header class="mb-3 flex min-h-11 items-center gap-1.5 sm:mb-6 sm:gap-2">
      <div class="min-w-0 flex-1">
        <h1 class="page-title">{{ t('studio.title') }}</h1>
        <p
          class="mt-1 hidden max-w-2xl text-sm leading-6 text-slate-600 lg:block dark:text-slate-300"
        >
          {{ t('studio.description') }}
        </p>
      </div>
      <NuxtLinkLocale
        v-slot="{ href, navigate }"
        to="/makeups"
        custom
      >
        <n-button
          tag="a"
          :href="href"
          round
          size="small"
          quaternary
          :aria-label="t('navigation.makeup')"
          @click="navigate"
        >
          <template #icon
            ><n-icon><PaintBrush /></n-icon
          ></template>
          {{ t('navigation.makeup') }}
        </n-button>
      </NuxtLinkLocale>
      <n-button
        class="action"
        round
        size="small"
        secondary
        :disabled="!look"
        :aria-label="t('tierlist.share.copy_link')"
        @click="share"
      >
        <template #icon
          ><n-icon><Check v-if="copied" /><Link v-else /></n-icon
        ></template>
        {{ t('tierlist.share.copy_link') }}
      </n-button>
      <n-button
        class="action"
        round
        size="small"
        type="primary"
        :disabled="!look"
        :aria-label="t('common.export_as_image')"
        aria-haspopup="dialog"
        @click="exportOpen = true"
      >
        <template #icon
          ><n-icon><Download /></n-icon
        ></template>
        {{ t('common.export_as_image') }}
      </n-button>
    </header>
    <MakeupStudioExportDialog
      v-if="look"
      v-model:show="exportOpen"
      :look="look"
      :url="layerUrl"
    />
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
      <MakeupStudioStage
        class="studio-stage min-w-0 bg-white px-1 pt-1 lg:rounded-2xl lg:p-3 lg:shadow-sm dark:bg-[#1e2035]"
        :look="look"
        :url="layerUrl"
        :set="set"
        :surprise="surprises"
        @update="update"
        @retry="library?.retryFailedImages()"
      >
        <MakeupStudioShuffle
          :studio="studio"
          :pieces="look.pieces"
          @shuffle="surprise"
        />
      </MakeupStudioStage>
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
          v-model:browse="browse"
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
      class="workspace min-h-0 items-start lg:gap-5"
      :aria-label="t('common.loading')"
    >
      <!-- Same boxes as the loaded page, so nothing moves when it appears. -->
      <div
        class="studio-stage min-w-0 bg-white px-1 pt-1 lg:rounded-2xl lg:p-3 lg:shadow-sm dark:bg-[#1e2035]"
      >
        <div class="placeholder flex flex-col overflow-hidden rounded-2xl">
          <div class="placeholder-picture min-h-0 flex-auto">
            <n-skeleton height="100%" />
          </div>
          <div class="flex h-12 shrink-0 gap-2 px-2.5 pt-2.5 lg:h-14 lg:pt-3">
            <div
              v-for="i in 5"
              :key="i"
              class="flex-1 space-y-1.5"
            >
              <n-skeleton
                height="10px"
                round
              />
              <n-skeleton
                height="8px"
                width="60%"
                round
              />
            </div>
          </div>
        </div>
        <div class="flex h-12 items-center justify-between gap-2 lg:mt-2">
          <n-skeleton
            v-for="width in ['32%', '20%', '38%']"
            :key="width"
            height="36px"
            :width="width"
            round
          />
        </div>
      </div>
      <div
        class="studio-controls min-w-0 rounded-b-2xl bg-white px-2 pb-2 lg:rounded-2xl lg:p-3 lg:shadow-sm dark:bg-[#1e2035]"
      >
        <div class="grid grid-cols-6 gap-1 py-1 lg:gap-2">
          <div
            v-for="i in 6"
            :key="i"
            class="h-12 overflow-hidden rounded-xl lg:h-20"
          >
            <n-skeleton height="100%" />
          </div>
        </div>
        <div class="flex h-12 items-center justify-between">
          <n-skeleton
            height="34px"
            width="34%"
            round
          />
          <n-skeleton
            height="34px"
            width="26%"
            round
          />
        </div>
        <div class="hidden grid-cols-3 gap-2 pb-3 lg:grid">
          <n-skeleton
            v-for="i in 3"
            :key="i"
            height="28px"
            round
          />
        </div>
        <!-- As many makeups as the first page shows at each width. -->
        <div
          class="grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:gap-2 xl:grid-cols-5"
        >
          <div
            v-for="i in 10"
            :key="i"
            :class="{
              'hidden sm:block': i > 6 && i <= 8,
              'hidden xl:block': i > 8,
            }"
          >
            <div
              class="aspect-[5/4] overflow-hidden rounded-xl lg:aspect-square"
            >
              <n-skeleton height="100%" />
            </div>
            <div class="flex h-8 items-center justify-center">
              <n-skeleton
                height="10px"
                width="70%"
                round
              />
            </div>
          </div>
        </div>
        <div class="flex h-13 items-end justify-center lg:h-15">
          <n-skeleton
            height="40px"
            width="140px"
            round
          />
        </div>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
  import { PaintBrush, Link, Check, Download } from '@vicons/fa'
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
    browse,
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

  const layerUrl = useStudioLayerUrl()
  const exportOpen = ref(false)
  const surprises = ref(0)
  function surprise(pieces: StudioPieces) {
    surprises.value++
    update({ pieces })
  }
</script>
<style scoped>
  .studio {
    --preview-height: min(max(44svh, 330px), 110vw, 460px);
  }
  /* Icons only: all three on phones, the two familiar ones on tablets. */
  @media (max-width: 639px) {
    .studio {
      --preview-height: min(max(53svh, 350px), 120vw, 470px);
    }
    .studio :deep(header .n-button) {
      width: var(--control-height-small);
      padding: 0;
    }
    .studio :deep(header .n-button__icon) {
      margin: 0;
    }
    .studio :deep(header .n-button__content) {
      display: none;
    }
  }
  @media (min-width: 640px) and (max-width: 1023px) {
    .studio :deep(header .action) {
      width: var(--control-height-small);
      padding: 0;
    }
    .studio :deep(header .action .n-button__icon) {
      margin: 0;
    }
    .studio :deep(header .action .n-button__content) {
      display: none;
    }
  }
  /* These segments are too narrow for full pill ends. */
  .studio :deep(.view-controls) {
    --control-radius: 14px;
  }
  .placeholder {
    height: var(--preview-height);
  }
  .placeholder-picture {
    aspect-ratio: 1200/1562;
  }
  .studio :deep(button:not(:disabled)) {
    cursor: pointer;
  }
  .studio :deep(:focus-visible) {
    outline: 2px solid var(--accent-text-primary, #e11d48);
    outline-offset: 2px;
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
  }

  @media (min-width: 640px) and (max-width: 1023px) and (orientation: portrait) {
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
  }
  @media (min-width: 1024px) {
    .workspace {
      display: grid;
      grid-template-columns: minmax(0, 36%) minmax(0, 1fr);
    }
    .placeholder {
      height: auto;
      max-height: max(440px, 100dvh - 263px);
    }
    .studio-stage {
      position: sticky;
      top: 8px;
      width: min(100%, max(350px, calc((100dvh - 232px) * 0.77)));
      justify-self: center;
    }
  }
</style>
