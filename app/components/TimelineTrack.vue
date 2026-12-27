<template>
  <span>
    <span class="strip">
      <template
        v-for="run in marks.runs"
        :key="run.start"
      >
        <span
          v-if="run.gapStyle"
          class="gap"
          :style="run.gapStyle"
        >
          <span>{{ t('timeline.days', { days: run.gap!.days }) }}</span>
        </span>
        <span
          class="period"
          :class="{ rerun: run.gap }"
          :style="run.style"
          ><span
            v-if="run.captionStyle"
            class="run-caption"
            :style="run.captionStyle"
            >{{ run.caption }}</span
          ></span
        >
      </template>
    </span>
    <span
      v-if="marks.before !== null"
      class="edge left-0"
      ><n-icon size="10"><ChevronLeft /></n-icon> {{ marks.before }}</span
    >
    <span
      v-if="marks.after !== null"
      class="edge right-0"
      >{{ marks.after }} <n-icon size="10"><ChevronRight /></n-icon
    ></span>
  </span>
</template>

<script setup lang="ts">
  import { ChevronLeft, ChevronRight } from '@vicons/fa'
  import type {
    TimelineRun,
    TimelineView,
  } from '~/composables/useTimelineWindow'

  const props = defineProps<{ runs: TimelineRun[]; view: TimelineView }>()
  const { t } = useI18n()
  const marks = computed(() => {
    const { runs, view } = props
    const start = view.start.value
    const finish = view.finish.value
    const span = finish - start
    const inset = view.edgeInset.value
    const first = runs[0]!
    const last = runs.at(-1)!
    const nearStart = runs.some(
      (run) => run.finish > start && run.begin < start + inset
    )
    const nearFinish = runs.some(
      (run) => run.begin < finish && run.finish > finish - inset
    )
    return {
      // null hides the chevron; the month shows when every run is off that side.
      before:
        first.finish <= start && !nearStart
          ? last.finish <= start
            ? last.month
            : ''
          : null,
      after:
        last.begin >= finish && !nearFinish
          ? first.begin >= finish
            ? first.month
            : ''
          : null,
      runs: runs.map((run) => ({
        ...run,
        gapStyle:
          run.gap && run.gap.begin < finish && run.begin > start
            ? view.place(
                Math.max(start, run.gap.begin),
                Math.min(finish, run.begin)
              )
            : null,
        captionStyle:
          view.range.value === 6 && run.begin >= start && run.finish <= finish
            ? {
                transform: `translateX(${(-100 * ((run.begin + run.finish) / 2 - start)) / span}%)`,
              }
            : null,
      })),
    }
  })
</script>

<style scoped>
  .strip {
    position: absolute;
    left: 0;
    width: var(--plot-width);
    height: 100%;
    display: flex;
    align-items: center;
    transform: translateX(var(--plot-offset));
    pointer-events: none;
  }
  .edge {
    position: absolute;
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 0 2px;
    background: var(--row-surface);
    font-size: 12px;
    font-weight: 500;
    pointer-events: none;
  }
  .closeup .strip {
    padding-bottom: 18px;
  }
  .closeup .edge {
    transform: translateY(-9px);
  }
  .run-caption {
    position: absolute;
    left: 50%;
    top: 100%;
    white-space: nowrap;
    font-size: 11px;
    padding-top: 3px;
  }
  .period {
    position: absolute;
    height: 16px;
    min-width: 3px;
  }
  .gap {
    position: absolute;
    display: flex;
    align-items: center;
    justify-content: center;
    container-type: inline-size;
  }
  .gap:before,
  .gap:after {
    content: '';
    flex: 1;
    height: 2px;
    background: linear-gradient(to right, var(--tone) 55%, transparent 55%) 0
      0 / 7px 100% round;
  }
  .gap:after {
    transform: scaleX(-1);
  }
  .gap span {
    font-size: 12px;
    font-weight: 500;
    padding: 0 5px;
    font-variant-numeric: tabular-nums;
  }
  @container (width < 66px) {
    .gap span {
      display: none;
    }
  }
  @media (max-width: 767px) {
    .gap {
      background: var(--row-surface);
    }
    .period {
      height: 14px;
    }
  }
</style>
