<template>
  <!-- Moved over by what stands beside it: the panel is wide and would otherwise
       leave a small screen on the left. -->
  <MakeupStudioPicker
    class="relative!"
    :style="{ left: beside + 'px' }"
    :short="t('studio.short.hair')"
    :label="t('type.hair')"
    :value="hairLabel(hair) + ', ' + nameOf(color)"
  >
    <template #current>
      <MakeupStudioHairPicture
        :picture="picture(hair)"
        class="size-7 rounded-full ring-1 ring-black/10"
      />
    </template>
    <div class="w-66 max-w-full py-1">
      <template v-if="studioHairs.length > 1">
        <div
          class="truncate px-1 text-sm leading-5 font-medium"
          aria-hidden="true"
        >
          {{ hairLabel(hair) }}
        </div>
        <!-- Tall enough to show the length of the hair. -->
        <div
          class="mt-2 mb-3.5 grid grid-cols-4 gap-2.5 px-1"
          role="group"
          :aria-label="t('type.hair')"
        >
          <n-tooltip
            v-for="{ id } in studioHairs"
            :key="id"
            :disabled="!canHover"
            ><template #trigger
              ><button
                type="button"
                :aria-label="hairLabel(id)"
                :aria-pressed="hair === id"
                class="group cursor-pointer rounded-xl outline-offset-4 outline-(--accent-text-primary) focus-visible:outline-2"
                @click="emit('update:hair', id)"
              >
                <MakeupStudioHairPicture
                  :picture="picture(id)"
                  class="aspect-4/5 w-full rounded-xl"
                  :class="hair === id ? selectedRing : plainRing"
                /></button></template
            >{{ hairLabel(id) }}</n-tooltip
          >
        </div>
      </template>
      <div
        class="truncate px-1 text-sm leading-5 font-medium"
        aria-hidden="true"
      >
        {{ nameOf(color) }}
      </div>
      <div
        class="mt-1 grid grid-cols-6"
        role="group"
        :aria-label="t('studio.hair_color')"
      >
        <n-tooltip
          v-for="{ id, swatch } in studioHairColors"
          :key="id"
          :disabled="!canHover"
          ><template #trigger
            ><button
              type="button"
              :aria-label="nameOf(id)"
              :aria-pressed="color === id"
              class="group grid h-10 w-11 cursor-pointer place-items-center rounded-full outline-(--accent-text-primary) focus-visible:outline-2"
              @click="emit('update:color', id)"
            >
              <span
                class="grid size-8 place-items-center rounded-full shadow-inner"
                :class="color === id ? selectedRing : plainRing"
                :style="{ backgroundColor: swatch }"
              >
                <n-icon
                  v-if="color === id"
                  :class="iconColor(id)"
                  size="12"
                  aria-hidden="true"
                  ><Check
                /></n-icon>
              </span></button></template
          >{{ nameOf(id) }}</n-tooltip
        >
      </div>
    </div>
  </MakeupStudioPicker>
</template>
<script setup lang="ts">
  import { Check } from '@vicons/fa'
  defineProps<{
    hair: string
    color: string
    picture: (hair: string) => StudioHairPicture
    hairLabel: (hair: string) => string
    /** Width of the row to the right of this button. */
    beside: number
  }>()
  const emit = defineEmits<{
    'update:hair': [hair: string]
    'update:color': [color: string]
  }>()
  const { t } = useI18n()
  const nameOf = studioHairColorName(t)
  // A tap already shows the chosen name in the panel.
  const canHover = useMediaQuery('(hover: hover)')
  const selectedRing =
    'ring-2 ring-rose-500 ring-offset-2 ring-offset-white dark:ring-offset-[#24263d]'
  const plainRing =
    'ring-1 ring-black/10 group-hover:ring-2 group-hover:ring-rose-300 dark:ring-white/20'
  const light = [
    'pink',
    'blonde',
    'silver',
    'orange',
    'purple',
    'blue',
    'green',
  ]
  const iconColor = (id: string) =>
    light.includes(id) ? 'text-slate-900' : 'text-white'
</script>
