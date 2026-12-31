<template>
  <n-tooltip
    v-if="visible"
    trigger="hover"
    :show-arrow="false"
  >
    <template #trigger>
      <div
        class="inline-flex h-5 w-5 items-center justify-center"
        :style="iconStyle"
        :aria-label="label"
      >
        <span
          v-if="hasEvoLevel"
          class="flex flex-col items-center gap-px"
        >
          <n-icon
            :size="13"
            :class="popClass"
          >
            <component :is="evoStatusIcon" />
          </n-icon>
          <span
            v-if="maxEvoLevel === 1"
            class="h-1 w-2.5 rounded-full bg-current"
          />
          <span
            v-else
            class="flex items-center gap-px"
          >
            <span
              v-for="level in maxEvoLevel"
              :key="`badge-evo-${level}`"
              class="h-1 w-1 rounded-full"
              :class="[
                level <= normalizedEvoLevel ? 'bg-current' : 'bg-current/30',
                level > filledFrom && level <= normalizedEvoLevel
                  ? 'animate-pop will-change-transform motion-reduce:animate-none'
                  : '',
              ]"
              :style="{
                '--pop-delay':
                  level > filledFrom ? `${(level - filledFrom) * 80}ms` : '0ms',
              }"
            />
          </span>
        </span>
        <n-icon
          v-else
          :size="13"
          :class="popClass"
        >
          <component :is="statusIcon" />
        </n-icon>
      </div>
    </template>
    {{ label }}
  </n-tooltip>
</template>

<script setup lang="ts">
  import {
    CheckCircle,
    ArrowAltCircleUp,
    Adjust,
    TimesCircle,
  } from '@vicons/fa'

  const props = withDefaults(
    defineProps<{
      status:
        | WardrobeOutfitStatus
        | 'item-owned'
        | 'glowup-owned'
        | 'evo-owned'
        | null
      owned?: number
      total?: number
      showMissing?: boolean
      quality?: number
      evoLevel?: number | null
      glowUpOwned?: boolean
      /** This entry is being marked on its own, so what it gains may animate */
      marking?: boolean
    }>(),
    {
      owned: 0,
      total: 0,
      showMissing: false,
      quality: undefined,
      evoLevel: null,
      glowUpOwned: false,
      marking: false,
    }
  )

  const { t } = useI18n()

  const maxEvoLevel = computed(() => (props.quality === 4 ? 1 : 3))
  const normalizedEvoLevel = computed(() =>
    props.status === 'evo-owned'
      ? Math.min(Math.max(props.evoLevel ?? 0, 0), maxEvoLevel.value)
      : 0
  )
  const hasEvoLevel = computed(() => normalizedEvoLevel.value > 0)

  // The check pops in and only the new level dots fill, each after the last.
  // Page loads and batch edits leave `marking` off and stay still.
  const statusRank = computed(() => {
    if (!props.status || props.status === 'missing') return 0
    return props.status === 'partial' ? 1 : 2
  })
  const popping = ref(props.marking && statusRank.value > 0)
  const filledFrom = ref(popping.value ? 0 : Infinity)
  const popClass = computed(() =>
    popping.value
      ? 'animate-pop will-change-transform motion-reduce:animate-none'
      : ''
  )
  watch(
    [statusRank, normalizedEvoLevel, () => props.glowUpOwned],
    ([rank, level, glowUp], [oldRank, oldLevel, oldGlowUp]) => {
      // Marking a tier saves in steps; a later step must not cut this short.
      if (props.marking && (rank > oldRank || (glowUp && !oldGlowUp)))
        popping.value = true
      else if (rank < oldRank) popping.value = false
      filledFrom.value = props.marking && level > oldLevel ? oldLevel : Infinity
    }
  )

  const visible = computed(() => {
    if (!props.status) return false
    if (props.status === 'missing') return props.showMissing
    return true
  })

  const iconStyle = computed(() => {
    if (props.quality !== undefined) {
      const color = getQualityColor(props.quality)
      return {
        color,
      }
    }

    // fallback: status-based fixed colors
    if (
      props.status === 'owned' ||
      props.status === 'item-owned' ||
      props.status === 'glowup-owned' ||
      props.status === 'evo-owned'
    ) {
      return {
        color: 'rgb(167 243 208)',
      }
    }
    if (props.status === 'partial') {
      return {
        color: 'rgb(253 230 138)',
      }
    }
    return {
      color: 'rgba(255,255,255,0.9)',
    }
  })

  const statusIcon = computed(() => {
    if (
      props.status === 'owned' ||
      props.status === 'item-owned' ||
      props.status === 'evo-owned'
    ) {
      return CheckCircle
    }
    if (props.status === 'glowup-owned') return ArrowAltCircleUp
    if (props.status === 'partial') return Adjust
    return TimesCircle
  })
  const evoStatusIcon = computed(() =>
    props.glowUpOwned ? ArrowAltCircleUp : CheckCircle
  )

  const label = computed(() => {
    if (props.status === 'owned' || props.status === 'item-owned') {
      return t('wardrobe.status.owned')
    }
    if (props.status === 'glowup-owned') {
      return t('banner.outfit.level.glow')
    }
    if (props.status === 'evo-owned') {
      const evoLabel = props.evoLevel
        ? t(`banner.outfit.level.${normalizedEvoLevel.value + 1}`)
        : t('wardrobe.status.owned')
      return props.glowUpOwned
        ? `${evoLabel} / ${t('banner.outfit.level.glow')}`
        : evoLabel
    }
    if (props.status === 'partial') {
      return `${props.owned}/${props.total}`
    }
    return `${props.owned}/${props.total}`
  })
</script>
