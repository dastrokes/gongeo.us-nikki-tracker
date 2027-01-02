<template>
  <template
    v-for="line in lines"
    :key="line.key"
  >
    <MapLinkTag
      v-if="line.location"
      :location="line.location"
      :label="line.text"
      :category="line.location.pin"
    />
    <NuxtLinkLocale
      v-else-if="line.to"
      :to="line.to"
      class="transition-opacity hover:opacity-80"
    >
      <n-tag
        type="default"
        :bordered="false"
        round
        size="small"
        class="cursor-pointer"
      >
        {{ withLink(line) }}
      </n-tag>
    </NuxtLinkLocale>
    <n-tag
      v-else
      type="default"
      :bordered="false"
      round
      size="small"
    >
      {{ line.text }}
    </n-tag>
  </template>
</template>

<script setup lang="ts">
  import type { ItemSourceLine } from '~/composables/useItemSourceDetails'

  defineProps<{ lines: readonly ItemSourceLine[] }>()

  // Labels that end in a full-width colon (ja) need no space before the name.
  const withLink = (line: ItemSourceLine) =>
    `${line.text}${/：$/.test(line.text) ? '' : ' '}${line.linkText ?? ''}`.trim()
</script>
