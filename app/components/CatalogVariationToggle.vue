<template>
  <div
    class="flex w-full items-center gap-2 self-start text-sm whitespace-nowrap sm:w-32"
  >
    <n-select
      :value="value"
      size="small"
      class="w-full"
      :options="variationOptions"
      :consistent-menu-width="false"
      :aria-label="t('compendium.variation_placeholder')"
      :clearable="value !== defaultValue"
      :class="{ 'compendium-filter-default': value === defaultValue }"
      @update:value="handleUpdate"
    />
  </div>
</template>

<script setup lang="ts">
  import type { SelectOption } from 'naive-ui'

  type CatalogVariationFilter =
    'base' | 'all' | 'glowup' | 'evo1' | 'evo2' | 'evo3' | 'all-evos'

  const props = withDefaults(
    defineProps<{
      value: CatalogVariationFilter
      defaultValue?: CatalogVariationFilter
      options?: readonly CatalogVariationFilter[]
      unavailableOptions?: readonly CatalogVariationFilter[]
    }>(),
    {
      defaultValue: 'base',
      options: () => [
        'base',
        'all',
        'evo1',
        'evo2',
        'evo3',
        'all-evos',
        'glowup',
      ],
      unavailableOptions: () => [],
    }
  )

  const emit = defineEmits<{
    (event: 'update:value', value: CatalogVariationFilter): void
  }>()

  const { t } = useI18n()

  const variationOptionMap = computed<
    Record<CatalogVariationFilter, SelectOption>
  >(() => ({
    base: { label: t('compendium.variation_base_only'), value: 'base' },
    all: { label: t('common.all'), value: 'all' },
    evo1: { label: t('banner.outfit.level.2'), value: 'evo1' },
    evo2: { label: t('banner.outfit.level.3'), value: 'evo2' },
    evo3: { label: t('banner.outfit.level.4'), value: 'evo3' },
    'all-evos': {
      label: t('compendium.variation_filter.all_evos'),
      value: 'all-evos',
    },
    glowup: { label: t('banner.outfit.level.glow'), value: 'glowup' },
  }))

  const variationOptions = computed(() =>
    props.options.map((option) => ({
      ...variationOptionMap.value[option],
      class: props.unavailableOptions.includes(option)
        ? 'opacity-45'
        : undefined,
    }))
  )

  // Clearing returns to the default.
  const handleUpdate = (value: CatalogVariationFilter | null) => {
    emit('update:value', value ?? props.defaultValue)
  }
</script>
