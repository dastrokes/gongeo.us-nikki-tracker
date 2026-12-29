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
      <n-button
        round
        secondary
        :disabled="!look"
        :aria-label="t('common.export_as_image')"
        :title="t('common.export_as_image')"
        aria-haspopup="dialog"
        @click="exportOpen = true"
      >
        <template #icon
          ><n-icon><Download /></n-icon
        ></template>
        <span class="hidden sm:inline">{{ t('common.export_as_image') }}</span>
      </n-button>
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
        @update="update"
        @retry="library?.retryFailedImages()"
      />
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

  const layerUrl = useStudioLayerUrl()
  const exportOpen = ref(false)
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
