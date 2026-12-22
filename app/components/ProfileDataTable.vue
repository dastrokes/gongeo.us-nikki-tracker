<template>
  <table class="w-full text-sm break-normal wrap-normal tabular-nums">
    <caption class="sr-only">
      {{
        caption
      }}
    </caption>
    <thead>
      <tr class="text-slate-500 dark:text-slate-400">
        <td></td>
        <th
          v-for="column in columns"
          :key="column.label"
          scope="col"
          class="pl-2 text-right align-bottom text-xs font-medium wrap-normal sm:pl-3 sm:text-sm"
        >
          {{ column.label }}
        </th>
      </tr>
    </thead>
    <tbody>
      <tr
        v-for="metric in metrics"
        :key="metric"
        :class="{
          'font-semibold text-red-600 dark:text-red-400':
            shrinking.includes(metric),
        }"
      >
        <th
          scope="row"
          class="py-0.5 text-left"
          :class="shrinking.includes(metric) ? 'font-semibold' : 'font-normal'"
        >
          <span class="inline-flex items-center gap-1">
            <n-icon
              v-if="shrinking.includes(metric)"
              size="14"
              aria-hidden="true"
            >
              <ExclamationTriangle />
            </n-icon>
            {{ t(`profile.metrics.${metric}`) }}
          </span>
        </th>
        <td
          v-for="column in columns"
          :key="column.label"
          class="py-0.5 pl-2 text-right sm:pl-3"
        >
          <template v-if="isIncluded(column, metric)">
            {{ formatNumber(column.summary?.[metric]) }}
          </template>
          <span
            v-else
            class="text-xs text-slate-500 sm:text-sm dark:text-slate-400"
          >
            {{ t('profile.restore.not_included') }}
          </span>
        </td>
      </tr>
    </tbody>
  </table>
</template>

<script setup lang="ts">
  import { ExclamationTriangle } from '@vicons/fa'
  import type { ProfileBackupIncludes } from '~/utils/profileBackup'
  import type {
    ProfileDataSummary,
    ProfileSummaryMetric,
  } from '~/utils/profileData'

  type ProfileDataColumn = {
    label: string
    summary: ProfileDataSummary | null
    includes?: ProfileBackupIncludes
  }

  const props = withDefaults(
    defineProps<{
      caption: string
      columns: ProfileDataColumn[]
      shrinking?: ProfileSummaryMetric[]
    }>(),
    { shrinking: () => [] }
  )

  const { t } = useI18n()
  const { formatNumber } = useNumberFormat()

  // Most people have no manual records, so that row appears only when needed
  const metrics = computed(() =>
    PROFILE_SUMMARY_METRICS.filter(
      (metric) =>
        metric !== 'manual' ||
        props.columns.some((column) => column.summary?.manual)
    )
  )

  const isIncluded = (
    column: ProfileDataColumn,
    metric: ProfileSummaryMetric
  ) => !column.includes || isMetricIncluded(column.includes, metric)
</script>
