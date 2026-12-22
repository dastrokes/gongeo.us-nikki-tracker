<template>
  <div class="space-y-3">
    <div
      v-for="item in items"
      :key="item.slot"
      class="space-y-2 rounded-lg border border-slate-200 p-2 sm:p-3 dark:border-slate-700"
    >
      <div class="space-y-0.5">
        <div class="text-sm font-semibold">{{ item.title }}</div>
        <div
          v-if="item.note"
          class="text-xs text-slate-500 dark:text-slate-400"
        >
          {{ item.note }}
        </div>
      </div>
      <ProfileDataTable
        :caption="item.title"
        :columns="[
          { label: t('profile.status.local'), summary: item.local },
          {
            label: sourceLabel,
            summary: item.backup,
            includes: item.includes,
          },
          { label: t('profile.restore.column_after'), summary: item[mode] },
        ]"
        :shrinking="shrinkingFor(item)"
      />
    </div>

    <n-radio-group
      :value="mode"
      name="profile-restore-mode"
      class="w-full"
      :aria-label="t('profile.restore.mode_label')"
      @update:value="(value: RestoreMode) => emit('update:mode', value)"
    >
      <div class="space-y-2">
        <n-radio
          v-for="option in RESTORE_MODES"
          :key="option"
          :value="option"
          class="flex!"
        >
          <span class="font-medium">
            {{ t(`profile.restore.${option}`) }}
          </span>
          <span class="block text-sm text-slate-500 dark:text-slate-400">
            {{ t(`profile.restore.${option}_hint`) }}
          </span>
        </n-radio>
      </div>
    </n-radio-group>

    <n-alert
      v-if="items.some((item) => shrinkingFor(item).length > 0)"
      type="warning"
      role="status"
    >
      {{ t('profile.restore.shrink_warning') }}
    </n-alert>
  </div>
</template>

<script setup lang="ts">
  import type {
    ProfileBackupIncludes,
    RestoreMode,
  } from '~/utils/profileBackup'
  import type { ProfileDataSummary } from '~/utils/profileData'

  export type ProfileRestorePreviewItem = {
    slot: number
    title: string
    note?: string
    includes: ProfileBackupIncludes
    local: ProfileDataSummary
    backup: ProfileDataSummary
  } & Record<RestoreMode, ProfileDataSummary>

  const RESTORE_MODES: RestoreMode[] = ['combine', 'replace']

  const props = defineProps<{
    items: ProfileRestorePreviewItem[]
    sourceLabel: string
    mode: RestoreMode
  }>()
  const emit = defineEmits<{ 'update:mode': [mode: RestoreMode] }>()

  const { t } = useI18n()

  const shrinkingFor = (item: ProfileRestorePreviewItem) =>
    props.mode === 'replace'
      ? getShrinkingMetrics(item.replace, item.local)
      : []
</script>
