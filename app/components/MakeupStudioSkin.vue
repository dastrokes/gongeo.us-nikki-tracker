<template>
  <MakeupStudioPicker
    :label="t('type.skinTones')"
    :value="toneName(tone)"
  >
    <template #current>
      <span
        class="size-7 rounded-full shadow-inner ring-1 ring-black/10 motion-safe:transition-colors motion-safe:duration-350"
        :style="{ backgroundColor: studioToneInfo[tone]?.color }"
      />
    </template>
    <div
      class="-mx-2"
      role="group"
      :aria-label="t('type.skinTones')"
    >
      <button
        v-for="id in studioTones"
        :key="id"
        type="button"
        :aria-pressed="tone === id"
        class="flex h-9 w-full cursor-pointer items-center gap-3 rounded-full pr-4 pl-1.5 text-left text-sm outline-(--accent-text-primary) hover:bg-slate-100 focus-visible:outline-2 dark:hover:bg-white/5"
        :class="{ 'font-medium': tone === id }"
        @click="emit('update:tone', id)"
      >
        <span
          class="grid size-7 place-items-center rounded-full shadow-inner ring-1 ring-black/10"
          :class="{
            'ring-2! ring-rose-500! ring-offset-2 ring-offset-white dark:ring-offset-[#24263d]':
              tone === id,
          }"
          :style="{ backgroundColor: studioToneInfo[id]?.color }"
        >
          <n-icon
            v-if="tone === id"
            :class="id === '02' ? 'text-white' : 'text-slate-900'"
            size="12"
            aria-hidden="true"
            ><Check
          /></n-icon>
        </span>
        {{ toneName(id) }}
      </button>
    </div>
  </MakeupStudioPicker>
</template>
<script setup lang="ts">
  import { Check } from '@vicons/fa'
  defineProps<{ tone: string; toneName: (tone: string) => string }>()
  const emit = defineEmits<{ 'update:tone': [tone: string] }>()
  const { t } = useI18n()
</script>
