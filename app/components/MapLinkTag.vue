<template>
  <n-dropdown
    trigger="click"
    :options="mapOptions"
    :disabled="!location.worldId"
    @select="confirmOpen"
  >
    <button
      type="button"
      :aria-haspopup="location.worldId ? 'menu' : 'dialog'"
      class="inline-flex transition-opacity hover:opacity-80"
      @click="handleClick"
    >
      <n-tag
        type="default"
        :bordered="false"
        round
        size="small"
        class="cursor-pointer"
      >
        <template #icon>
          <n-icon aria-hidden="true">
            <MapMarkedAlt />
          </n-icon>
        </template>
        {{ label }}
      </n-tag>
    </button>
  </n-dropdown>
</template>

<script setup lang="ts">
  import { MapMarkedAlt } from '@vicons/fa'

  /**
   * A tag that opens a place on a map site after confirming the redirect: a
   * menu of both maps, or nuan5.pro alone when Pear-Pal does not cover it.
   */
  const props = defineProps<{
    location: ItemSketchChestLocation
    label: string
    /** The kind of nuan5.pro pin to open, where it has one at this spot. */
    category?: Nuan5PinCategory
  }>()
  const emit = defineEmits<{ pearpal: [] }>()

  const { t } = useI18n()
  const dialog = useDialog()

  const mapOptions = computed(() => [
    { key: 'nuan5', label: t('common.sources.nuan5_map') },
    { key: 'pearpal', label: t('common.sources.pearpal_map') },
  ])

  const confirmOpen = (key: string) => {
    const isPearpal = key === 'pearpal'
    dialog.create({
      title: t('common.redirect.title'),
      content: t('common.redirect.content', {
        site: isPearpal
          ? t('common.sources.pearpal_map')
          : t('common.sources.nuan5_map'),
      }),
      positiveText: t('common.redirect.open'),
      negativeText: t('common.cancel'),
      onPositiveClick: () => {
        if (isPearpal) {
          emit('pearpal')
          return
        }
        window.open(
          createNuan5MapUrl(props.location, props.category),
          '_blank',
          'noopener,noreferrer'
        )
      },
    })
  }

  const handleClick = () => {
    if (!props.location.worldId) confirmOpen('nuan5')
  }
</script>
