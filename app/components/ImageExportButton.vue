<template>
  <DownloadConfirm @confirm="emit('export')">
    <n-tooltip trigger="hover">
      <template #trigger>
        <n-button
          quaternary
          circle
          size="small"
          :disabled="disabled"
          :loading="loading"
          :aria-label="t('common.export_as_image')"
        >
          <template #icon>
            <n-icon :depth="3"><Download /></n-icon>
          </template>
        </n-button>
      </template>
      {{ t('common.export_as_image') }}
    </n-tooltip>
  </DownloadConfirm>
</template>

<script setup lang="ts">
  import { Download } from '@vicons/fa'

  defineProps<{ disabled?: boolean; loading?: boolean }>()
  const emit = defineEmits<{ export: [] }>()

  const { t } = useI18n()
</script>
