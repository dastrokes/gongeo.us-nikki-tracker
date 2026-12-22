<template>
  <nav
    v-if="active"
    class="flex items-center justify-between gap-2"
    :aria-label="t('compendium.back_to_list')"
  >
    <n-button
      size="small"
      quaternary
      class="font-medium"
      @click="backToList"
    >
      <template #icon>
        <n-icon><ArrowLeft /></n-icon>
      </template>
      {{ t('compendium.back_to_list') }}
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
        :title="t('common.previous')"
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
        :title="t('common.next')"
        @click="goNext"
      >
        <template #icon>
          <n-icon><ChevronRight /></n-icon>
        </template>
      </n-button>
    </div>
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
    position,
    total,
    previousId,
    nextId,
    goPrevious,
    goNext,
    backToList,
  } = useCompendiumBrowse(
    props.entity,
    toRef(() => props.entityId)
  )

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
