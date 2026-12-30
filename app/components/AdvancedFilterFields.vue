<template>
  <div
    v-if="fields.length > 0"
    class="space-y-4"
  >
    <div
      v-for="field in fields"
      :key="field"
      role="group"
      :aria-label="t(getItemSearchFieldLabelKey(field))"
      class="space-y-1.5"
    >
      <label
        class="block text-xs font-medium text-slate-500 dark:text-slate-400"
      >
        {{ t(getItemSearchFieldLabelKey(field)) }}
      </label>

      <n-select
        v-if="
          isItemSearchArrayField(field) &&
          !isItemSearchCompendiumSingleSelectArrayField(field)
        "
        :value="Array.isArray(filters[field]) ? filters[field] : []"
        :options="buildOptions(field)"
        :fallback-option="(value) => getFallbackOption(field, value)"
        size="small"
        multiple
        clearable
        filterable
        :show-checkmark="false"
        :placeholder="t('compendium.advanced_filter_any')"
        @update:value="updateField(field, $event)"
      />

      <n-select
        v-else
        :value="
          isItemSearchCompendiumSingleSelectArrayField(field)
            ? Array.isArray(filters[field])
              ? (filters[field][0] ?? null)
              : null
            : typeof filters[field] === 'string'
              ? filters[field]
              : null
        "
        :options="buildOptions(field)"
        :fallback-option="(value) => getFallbackOption(field, value)"
        size="small"
        clearable
        filterable
        :show-checkmark="false"
        :placeholder="t('compendium.advanced_filter_any')"
        @update:value="updateField(field, $event)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
  import type { SelectOption } from 'naive-ui'

  const props = defineProps<{
    fields: ItemSearchAdvancedField[]
    filters: ItemSearchAdvancedFilters
    options: ItemSearchAdvancedFacetMap
    availableOptions?: ItemSearchAdvancedFacetMap
  }>()

  const emit = defineEmits<{
    'update:filters': [value: ItemSearchAdvancedFilters]
  }>()

  const { t } = useI18n()
  const { translateFilterToken } = useFilterToken()
  const buildOptions = (field: ItemSearchAdvancedField): SelectOption[] => {
    const isAvailable = (value: string) =>
      !props.availableOptions ||
      (props.availableOptions[field] ?? []).includes(value)
    const options = sortItemSearchFieldValues(
      field,
      props.options[field] ?? []
    ).map((value) => ({
      label: translateFilterToken(field, value),
      value,
    }))

    // Moving unavailable values to the end would break a natural order.
    return hasItemSearchFieldValueOrder(field)
      ? options.map((option) => ({
          ...option,
          class: listingFacetOptionClass(isAvailable(option.value)),
        }))
      : decorateListingFacetOptions(options, isAvailable)
  }
  const getFallbackOption = (
    field: ItemSearchAdvancedField,
    value: string | number
  ) => {
    const normalizedValue = normalizeItemSearchTokenKey(String(value))
    return {
      label: translateFilterToken(field, normalizedValue),
      value,
    }
  }

  const updateField = (
    field: ItemSearchAdvancedField,
    value: string | string[] | null
  ) => {
    const nextValue = isItemSearchCompendiumSingleSelectArrayField(field)
      ? typeof value === 'string' && value
        ? [value]
        : []
      : value

    emit('update:filters', {
      ...props.filters,
      [field]: nextValue,
    })
  }
</script>
