<template>
  <nav
    v-if="active"
    class="space-y-2"
    :aria-label="t('compendium.back_to_list')"
  >
    <div class="flex items-center justify-between gap-2">
      <n-button
        size="small"
        quaternary
        class="font-medium"
        @click="backToList"
      >
        <template #icon>
          <n-icon><ArrowLeft /></n-icon>
        </template>
        <span class="max-w-[42vw] truncate leading-normal sm:max-w-80">{{
          t(labelKey)
        }}</span>
      </n-button>

      <div class="flex items-center gap-1">
        <span
          v-if="total !== null"
          class="px-1 text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400"
        >
          {{ position }} / {{ total }}
        </span>
        <n-button
          size="small"
          secondary
          :disabled="previousId === null"
          :aria-label="t('common.previous')"
          @click="goPrevious"
        >
          <template #icon>
            <n-icon><ChevronLeft /></n-icon>
          </template>
        </n-button>
        <n-button
          size="small"
          secondary
          :disabled="nextId === null"
          :aria-label="t('common.next')"
          @click="goNext"
        >
          <template #icon>
            <n-icon><ChevronRight /></n-icon>
          </template>
        </n-button>
      </div>
    </div>

    <ul
      v-if="stripEntries.length > 1"
      ref="stripRef"
      class="flex gap-1.5 overflow-x-auto overscroll-x-contain p-1"
      :aria-label="t('common.items')"
      @scroll.passive="saveStripScroll"
    >
      <li
        v-for="entry in stripEntries"
        :key="entry.id"
        class="w-15 shrink-0 xl:w-20"
        :aria-current="entry.id === entityId ? 'true' : undefined"
      >
        <ItemCard
          :class="
            entry.id === entityId ? 'pointer-events-none rounded-md' : undefined
          "
          :style="
            entry.id === entityId
              ? getQualityRingStyle(entry.quality)
              : undefined
          "
          :item-id="entry.id"
          :quality="entry.quality"
          :type="entry.type"
          :name="t(`item.${entry.id}.name`)"
          replace
          size="sm"
        />
      </li>
    </ul>
  </nav>
</template>

<script setup lang="ts">
  import { ArrowLeft, ChevronLeft, ChevronRight } from '@vicons/fa'

  const props = defineProps<{
    entity: CompendiumBrowseEntity
    entityId: number | null | undefined
  }>()

  const { t } = useI18n()
  const {
    active,
    labelKey,
    position,
    total,
    previousId,
    nextId,
    stripIds,
    stripScroll,
    goPrevious,
    goNext,
    backToList,
  } = useCompendiumBrowse(
    props.entity,
    toRef(() => props.entityId)
  )

  const { index: catalogIndex, load: loadCatalog } = useCatalogIndex()
  const stripEntries = computed(() =>
    stripIds.value.map((id) => {
      const entry =
        catalogIndex.value?.itemById.get(id) ??
        catalogIndex.value?.makeupById.get(id)
      // Until the catalog is in, the tile only lacks its rarity color.
      return {
        id,
        quality: entry?.quality ?? 0,
        type: entry?.type || getItemType(id),
      }
    })
  )

  const stripRef = ref<HTMLElement | null>(null)
  const saveStripScroll = () => {
    if (stripRef.value) stripScroll.value = stripRef.value.scrollLeft
  }

  // Each step mounts a new page, so pick up where the strip was and glide to
  // the current entry from there.
  onMounted(() => {
    if (stripIds.value.length)
      void loadCatalog(['items', 'makeups']).catch(() => undefined)

    const strip = stripRef.value
    const current = strip?.querySelector<HTMLElement>('[aria-current]')
    if (!strip || !current) return

    const previousScroll = stripScroll.value
    if (previousScroll !== null) strip.scrollLeft = previousScroll

    const stripRect = strip.getBoundingClientRect()
    const currentRect = current.getBoundingClientRect()
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches
    strip.scrollBy({
      left:
        currentRect.left +
        currentRect.width / 2 -
        (stripRect.left + stripRect.width / 2),
      behavior: previousScroll === null || reduceMotion ? 'instant' : 'smooth',
    })
  })

  // Left / right arrow keys step through the list, except while typing or
  // while a dialog, drawer, menu or other overlay is open.
  const isTypingTarget = (target: EventTarget | null) =>
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

  const handleKeydown = (event: KeyboardEvent) => {
    if (!active.value || event.defaultPrevented) return
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (isTypingTarget(event.target)) return
    if (
      event.target instanceof HTMLElement &&
      event.target.closest('[role="dialog"], [role="menu"], [role="listbox"]')
    ) {
      return
    }
    // Naive's plain modals and drawers carry no dialog role, and focus may sit
    // outside them, so also stop while any of their masks is on screen.
    if (document.querySelector('.n-modal-mask, .n-drawer-mask')) return

    if (event.key === 'ArrowLeft' && previousId.value !== null) {
      event.preventDefault()
      goPrevious()
    } else if (event.key === 'ArrowRight' && nextId.value !== null) {
      event.preventDefault()
      goNext()
    }
  }

  onMounted(() => window.addEventListener('keydown', handleKeydown))
  onBeforeUnmount(() => window.removeEventListener('keydown', handleKeydown))
</script>
