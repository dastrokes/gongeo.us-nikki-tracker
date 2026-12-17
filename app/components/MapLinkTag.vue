<template>
  <n-tooltip trigger="hover">
    <template #trigger>
      <a
        :href="href"
        target="_blank"
        rel="noopener noreferrer"
        class="transition-opacity hover:opacity-80"
        @click="emit('click', $event)"
      >
        <n-tag
          type="default"
          :bordered="false"
          round
          size="small"
          class="cursor-pointer"
        >
          <template #icon>
            <n-icon aria-hidden="true">
              <MapMarkedAlt />
            </n-icon>
          </template>
          {{ label }}
        </n-tag>
      </a>
    </template>
    {{ tooltip }}
  </n-tooltip>
</template>

<script setup lang="ts">
  import { MapMarkedAlt } from '@vicons/fa'

  /** A tag that opens a place on the Pear-Pal map. */
  defineProps<{ href: string; label: string; tooltip: string }>()
  const emit = defineEmits<{ click: [event: MouseEvent] }>()
</script>
