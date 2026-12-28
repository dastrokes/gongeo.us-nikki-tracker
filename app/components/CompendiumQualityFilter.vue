<template>
  <div class="w-full min-w-0 self-start sm:w-auto sm:shrink-0">
    <n-button-group
      class="flex w-full"
      :class="{ 'sm:w-auto sm:min-w-max': !fluid }"
      role="group"
      :aria-label="t('default.accessibility.quality_filter')"
    >
      <n-button
        size="small"
        :type="value === null ? 'primary' : 'default'"
        class="min-w-0 flex-1"
        :class="buttonWidth"
        :aria-pressed="value === null"
        @click="value = null"
      >
        {{ t('common.all') }}
      </n-button>
      <n-button
        v-for="quality in qualityOptions"
        :key="quality"
        size="small"
        v-bind="getQualityButtonTheme(quality, value === quality)"
        class="min-w-0 flex-1"
        :class="[
          buttonWidth,
          { 'opacity-45': unavailableQualities.includes(quality) },
        ]"
        :disabled="disabledQualities.includes(quality)"
        :aria-pressed="value === quality"
        @click="value = quality"
      >
        <QualityLabel
          class="justify-center"
          :quality="quality"
        />
      </n-button>
    </n-button-group>
  </div>
</template>

<script setup lang="ts">
  const props = withDefaults(
    defineProps<{
      fluid?: boolean
      qualityOptions?: number[]
      disabledQualities?: number[]
      unavailableQualities?: number[]
    }>(),
    {
      qualityOptions: () => [5, 4, 3, 2],
      disabledQualities: () => [],
      unavailableQualities: () => [],
    }
  )

  const buttonWidth = computed(() =>
    props.fluid ? 'px-0!' : 'px-1! sm:min-w-10 sm:flex-none sm:px-3!'
  )
  const value = defineModel<number | null>('value', { required: true })
  const { t } = useI18n()
</script>
