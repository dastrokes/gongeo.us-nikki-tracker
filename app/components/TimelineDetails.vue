<template>
  <div>
    <div class="min-h-0 overflow-hidden">
      <div
        class="flex flex-col gap-3 p-3 text-xs sm:text-sm xl:flex-row xl:items-center xl:justify-between xl:gap-6"
      >
        <ul class="grid lg:grid-cols-[auto_auto_auto] lg:gap-x-6">
          <li
            v-for="(run, index) in runs"
            :key="run.start"
            class="lg:col-span-3 lg:grid lg:grid-cols-subgrid"
          >
            <div
              v-if="run.gap"
              class="relative py-1.5 pl-[23px] lg:col-span-3 lg:py-1"
            >
              <i class="link" />
              <span
                class="inline-block rounded-full bg-black/5 px-2 py-0.5 text-xs font-medium tabular-nums dark:bg-white/10"
                >{{ t('timeline.run_gap', { days: run.gap.days }) }}</span
              >
            </div>
            <div
              class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 lg:col-span-3 lg:grid-cols-subgrid lg:gap-x-6"
            >
              <div class="flex items-center gap-2">
                <i
                  class="key shrink-0"
                  :class="{ rerun: run.gap }"
                />
                <span>
                  <span class="font-semibold">{{
                    t(run.gap ? 'default.rerun' : 'timeline.debut')
                  }}</span>
                  <span class="text-slate-600 dark:text-slate-300">
                    · {{ run.title }}</span
                  >
                </span>
              </div>
              <div
                class="relative col-start-1 pt-1 pl-[23px] whitespace-nowrap tabular-nums lg:col-start-2 lg:p-0"
              >
                <i
                  v-if="index < runs.length - 1"
                  class="link lg:hidden"
                />
                {{ run.dates }}
              </div>
              <n-button
                v-if="view.zoomed.value"
                size="small"
                secondary
                class="col-start-2 row-span-2 row-start-1 h-10! lg:col-start-3 lg:row-span-1 lg:h-7!"
                :class="{
                  invisible: inView[index] === '1',
                }"
                :aria-label="t('timeline.show_run')"
                :title="t('timeline.show_run')"
                @click="emit('reveal', run.begin)"
              >
                <n-icon size="14"><Crosshairs /></n-icon>
                <span class="ml-1.5 hidden sm:inline">{{
                  t('timeline.show_run')
                }}</span>
              </n-button>
            </div>
          </li>
        </ul>
        <div class="flex shrink-0 items-center justify-end gap-2">
          <span class="hidden md:block"
            ><BannerWishButton :banner-id="bannerId"
          /></span>
          <NuxtLinkLocale
            v-slot="{ href, navigate }"
            custom
            :to="getBannerDetailPath(bannerId)"
          >
            <n-button
              tag="a"
              size="small"
              secondary
              type="primary"
              class="h-10! w-full sm:w-auto lg:h-7!"
              :href="href"
              @click="navigate"
              >{{ t('timeline.view_banner') }}</n-button
            >
          </NuxtLinkLocale>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { Crosshairs } from '@vicons/fa'
  import type {
    TimelineRun,
    TimelineView,
  } from '~/composables/useTimelineWindow'

  const props = defineProps<{
    bannerId: number
    runs: TimelineRun[]
    view: TimelineView
  }>()
  const emit = defineEmits<{ reveal: [time: number] }>()
  const { t } = useI18n()
  // A string compares by value, so panning only re-renders when a run enters
  // or leaves the window.
  const inView = computed(() => {
    const { start, finish } = props.view
    return props.runs
      .map((run) =>
        run.begin >= start.value && run.finish <= finish.value ? '1' : '0'
      )
      .join('')
  })
</script>

<style scoped>
  /* Dashed like the gaps in the chart, centred under the run markers. */
  .link {
    position: absolute;
    left: 6.5px;
    inset-block: 2px;
    width: 2px;
    background: linear-gradient(var(--tone) 55%, transparent 55%) 0 0 / 100% 7px;
  }
</style>
