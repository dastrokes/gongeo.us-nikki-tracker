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
    </MakeupStudioPreview>
    <div
      class="view-controls flex flex-wrap items-center justify-between gap-x-2 gap-y-1 py-1 lg:mt-2"
    >
      <div
        class="frames flex rounded-full bg-slate-100 p-0.5 dark:bg-slate-800"
        role="group"
        :aria-label="t('studio.frame')"
      >
        <button
          v-for="frame in studioFrames"
          :key="frame"
          type="button"
          :aria-pressed="look.frame === frame"
          class="h-9 grow cursor-pointer rounded-full text-sm transition-colors"
          :class="
            look.frame === frame
              ? 'bg-rose-500 font-medium text-white'
              : 'hover:text-(--accent-text-primary)'
          "
          @click="update({ frame })"
        >
          {{ t('studio.' + frame) }}
        </button>
      </div>
      <!-- What she looks like without makeup. -->
      <div class="flex gap-1.5">
        <MakeupStudioHair
          :hair="look.hair"
          :color="look.hairColor"
          :picture="hairPicture"
          :hair-label="hairLabel"
          :beside="skinWidth + 6"
          @update:hair="update({ hair: $event })"
          @update:color="update({ hairColor: $event })"
        />
        <div ref="skin">
          <MakeupStudioSkin
            :tone="look.tone"
            :tone-name="toneName"
            @update:tone="update({ tone: $event })"
          />
        </div>
      </div>
    </div>
  </section>
</template>
<script setup lang="ts">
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
  const { t, te } = useI18n()
  const { width: skinWidth } = useElementSize(
    useTemplateRef<HTMLElement>('skin')
  )
  const update = (change: Partial<StudioLook>) => emit('update', change)
  const hairPicture = (hair: string) =>
    studioHairPicture(hair, props.look, props.url)
  // Recolors go by the name of the original (1020…): the color is chosen here.
  // The site lists no item for the ponytail.
  const hairLabel = (hair: string) => {
    const { item } = studioHairs.find(({ id }) => id === hair)!
    const name = 'item.1020' + String(item).slice(4) + '.name'
    return t(te(name) ? name : 'studio.nostalgic_ponytail')
  }
  const hairColorName = studioHairColorName(t)
  const toneName = (tone: string) =>
    t('item.' + studioToneItems[tone] + '.name')
  const previewLabel = computed(() =>
    [
      t('common.makeup'),
      toneName(props.look.tone),
      hairLabel(props.look.hair),
      hairColorName(props.look.hairColor),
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
  .frames button {
    padding-inline: 11px;
  }
  @container (max-width: 23rem) {
    .frames button {
      padding-inline: 7px;
    }
  }
  .frames button:focus-visible {
    outline: 2px solid var(--accent-text-primary);
    outline-offset: 2px;
  }
</style>
