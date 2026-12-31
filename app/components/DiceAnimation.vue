<template>
  <div class="flex items-center justify-center">
    <n-popover
      :width="200"
      trigger="click"
    >
      <template #trigger>
        <n-button
          quaternary
          circle
          size="small"
          :aria-label="t('default.accessibility.luck_stats')"
        >
          <n-icon
            size="16px"
            :depth="3"
            :component="rollingFace ?? finalDice"
            class="will-change-transform"
            :style="dieStyle"
          />
        </n-button>
      </template>
      <div class="flex flex-wrap gap-2">
        <div
          v-if="props.title"
          class="w-full text-sm font-medium"
        >
          {{ props.title }}: {{ props.percentile.toFixed(0) }} / 100
        </div>
        <div
          v-if="summaryText"
          class="text-sm"
        >
          {{ summaryText }}
        </div>
        <div
          v-if="props.description"
          class="w-full text-sm opacity-80"
        >
          {{ props.description }}
        </div>
        <div
          v-if="props.itemIds?.length"
          class="flex w-full gap-1"
        >
          <NuxtImg
            v-for="itemId in props.itemIds"
            :key="itemId"
            :src="getImageSrc('itemIcon', itemId)"
            :alt="t(`item.${itemId}.name`, itemId)"
            preset="iconSm"
            sizes="60px"
            class="size-10 rounded-md bg-gray-100 object-contain p-0.5 dark:bg-gray-800"
          />
        </div>
        <div
          v-if="props.note"
          class="w-full text-sm opacity-80"
        >
          {{ props.note }}
        </div>
        <div
          v-for="i in 6"
          :key="i"
          class="flex w-fit items-center gap-2 text-sm"
          :class="
            getLuckDice(props.percentile) === i ? 'font-bold' : 'opacity-50'
          "
        >
          <n-icon
            :depth="getLuckDice(props.percentile) === i ? 3 : 5"
            class="rotate-45"
            :component="diceComponents[i - 1]"
          />
          {{ t('banner.luck.' + i) }}
        </div>
      </div>
    </n-popover>
  </div>
</template>

<script setup lang="ts">
  import {
    DiceOne,
    DiceTwo,
    DiceThree,
    DiceFour,
    DiceFive,
    DiceSix,
  } from '@vicons/fa'

  const props = defineProps<{
    percentile: number
    title?: string
    summary?: string
    description?: string
    note?: string
    itemIds?: string[]
    /** Rest on the result without rolling, for dice repeated down a list */
    still?: boolean
  }>()

  const { t } = useI18n()
  const { getImageSrc } = imageProvider()
  const summaryText = computed(() => {
    if (props.summary !== undefined) return props.summary
    if (props.description) return ''

    return t('tracker.stats.luckier', {
      percent: props.percentile.toFixed(1),
    })
  })
  const diceComponents = [
    DiceOne,
    DiceTwo,
    DiceThree,
    DiceFour,
    DiceFive,
    DiceSix,
  ]

  const getLuckDice = (percentile: number) => {
    if (percentile < 100 / 6) return 1
    if (percentile < 200 / 6) return 2
    if (percentile < 300 / 6) return 3
    if (percentile < 400 / 6) return 4
    if (percentile < 500 / 6) return 5
    return 6
  }

  const finalDice = computed(
    () => diceComponents[getLuckDice(props.percentile) - 1]
  )

  // The die tumbles a quarter turn at a time, showing a new face each time, then
  // whirls all the way back and lands on the result.
  const TUMBLES = 4
  const TUMBLE_MS = 220
  const FINAL_ROLL_MS = 500
  const tumbles = ref(0)
  const rollingFace = shallowRef<(typeof diceComponents)[number]>()
  const dieStyle = computed(() => ({
    transform: `rotate(${45 + tumbles.value * 90}deg)`,
    transition: `transform ${
      rollingFace.value ? TUMBLE_MS : FINAL_ROLL_MS
    }ms ease-in-out`,
  }))
  const reducedMotion = usePreferredReducedMotion()
  const showOtherFace = () => {
    const others = diceComponents.filter(
      (face) => face !== rollingFace.value && face !== finalDice.value
    )
    rollingFace.value = others[Math.floor(Math.random() * others.length)]
  }
  const { pause: stopTumbling, resume: startTumbling } = useIntervalFn(
    () => {
      if (tumbles.value === TUMBLES) {
        stopTumbling()
        tumbles.value = 0
        rollingFace.value = undefined
        return
      }
      showOtherFace()
      tumbles.value++
    },
    TUMBLE_MS,
    { immediate: false }
  )

  onMounted(() => {
    if (props.still || reducedMotion.value === 'reduce') return
    showOtherFace()
    startTumbling()
  })
</script>
