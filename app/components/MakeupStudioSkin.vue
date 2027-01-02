<template>
  <MakeupStudioPicker
    :label="t('type.skinTones')"
    :short="t('studio.short.skin')"
    :value="toneName(tone)"
  >
    <template #current>
      <span
        class="relative size-7 overflow-hidden rounded-full bg-[#dbe6f5] ring-1 ring-black/10"
      >
        <img
          v-for="id in studioTones"
          :key="id"
          :src="heads[id]"
          alt=""
          class="absolute inset-0 motion-safe:transition-opacity motion-safe:duration-350"
          :class="{ 'opacity-0': tone !== id }"
        />
      </span>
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
        <img
          :src="heads[id]"
          alt=""
          class="size-7 rounded-full bg-[#dbe6f5] ring-1 ring-black/10"
          :class="{
            'ring-2! ring-rose-500! ring-offset-2 ring-offset-white dark:ring-offset-[#24263d]':
              tone === id,
          }"
        />
        {{ toneName(id) }}
      </button>
    </div>
  </MakeupStudioPicker>
</template>
<script setup lang="ts">
  // The heads of the game's own skin tone icons.
  import tone01 from '~/assets/images/skin/01.webp'
  import tone02 from '~/assets/images/skin/02.webp'
  import tone03 from '~/assets/images/skin/03.webp'
  import tone04 from '~/assets/images/skin/04.webp'
  defineProps<{ tone: string; toneName: (tone: string) => string }>()
  const emit = defineEmits<{ 'update:tone': [tone: string] }>()
  const { t } = useI18n()
  const heads: Record<string, string> = {
    '01': tone01,
    '02': tone02,
    '03': tone03,
    '04': tone04,
  }
</script>
