<template>
  <!-- Asks before a file is saved, so a stray tap does not start a download. -->
  <n-popconfirm
    :positive-text="t('common.confirm')"
    :negative-text="t('common.cancel')"
    @positive-click="emit('confirm')"
  >
    <template #trigger><slot /></template>
    {{ label ?? t('common.export_as_image') }}
  </n-popconfirm>
</template>

<script setup lang="ts">
  defineProps<{
    /** What will be saved. Defaults to the image export label. */
    label?: string
  }>()
  const emit = defineEmits<{ confirm: [] }>()

  const { t } = useI18n()
</script>
