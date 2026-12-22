<script setup lang="ts">
  import { InfoCircle } from '@vicons/fa'
  import {
    BANNER_VOTE_SEASONS,
    type BannerVoteSeasonId,
    type BannerVotePhase,
  } from '~~/shared/utils/bannerVoteSeasons'

  const {
    season,
    phase,
    view,
    personal,
    busy = false,
  } = defineProps<{
    season: BannerVoteSeasonId
    phase: BannerVotePhase
    view: 'ranking' | 'vote'
    personal: boolean
    busy?: boolean
  }>()
  const emit = defineEmits<{ 'update:personal': [value: boolean] }>()
  const helpOpen = shallowRef(false)
  watch(
    () => personal,
    () => {
      helpOpen.value = false
    }
  )
  const { t } = useI18n()
  const localePath = useLocalePath()
  const options = computed(() =>
    Object.values(BANNER_VOTE_SEASONS).map((entry) => ({
      value: entry.id,
      label: t(`version.${entry.version}`),
    }))
  )
  const changeSeason = (value: string) =>
    navigateTo(localePath(`/${view}/${value}`))
</script>

<template>
  <section
    class="space-y-5"
    :aria-label="t('vote.seasons.choose')"
  >
    <div class="flex flex-wrap items-center gap-3">
      <h1 class="page-title w-full sm:w-auto">
        {{
          t('vote.seasons.title', {
            season: t(`version.${BANNER_VOTE_SEASONS[season].version}`),
          })
        }}
      </h1>
      <n-tag
        size="small"
        :bordered="false"
        :type="phase === 'open' ? 'success' : 'default'"
        >{{ t(`vote.seasons.${phase}`) }}</n-tag
      >
      <n-select
        :value="season"
        :options="options"
        :aria-label="t('vote.seasons.choose')"
        class="ml-auto w-40!"
        @update:value="changeSeason"
      />
    </div>
    <div
      class="flex flex-wrap items-center justify-between gap-x-2 gap-y-3 sm:border-b sm:border-slate-200 sm:dark:border-slate-700"
    >
      <nav
        :aria-label="t('vote.navigation')"
        class="flex w-full border-b border-slate-200 sm:-mb-px sm:w-auto dark:border-slate-700"
      >
        <template
          v-for="page in ['vote', 'ranking'] as const"
          :key="page"
        >
          <NuxtLinkLocale
            :to="`/${page}/${season}`"
            :aria-current="view === page ? 'page' : undefined"
            class="-mb-px border-b-2 px-4 py-2.5 transition-colors focus-visible:rounded-md focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#F43F5E]"
            :class="
              view === page
                ? 'border-[#F43F5E] font-semibold text-(--accent-text-primary)'
                : 'border-transparent font-medium text-slate-600 hover:text-(--accent-text-primary) dark:text-slate-300 dark:hover:text-(--accent-text-primary)'
            "
            >{{
              t(
                page === 'vote'
                  ? 'vote.navigationVote'
                  : 'vote.navigationRanking'
              )
            }}</NuxtLinkLocale
          >
        </template>
      </nav>
      <div class="flex items-center gap-1 sm:pb-2">
        <n-radio-group
          :value="personal ? 'personal' : 'community'"
          size="small"
          :disabled="busy"
          role="radiogroup"
          :aria-label="t('vote.modeLabel')"
          @update:value="emit('update:personal', $event === 'personal')"
        >
          <n-radio-button value="community">{{
            t('vote.mode.community')
          }}</n-radio-button>
          <n-radio-button value="personal">{{
            t('vote.mode.personal')
          }}</n-radio-button>
        </n-radio-group>
        <n-tooltip
          :show="helpOpen"
          :width="280"
          trigger="hover"
          @update:show="helpOpen = $event"
        >
          <template #trigger>
            <n-button
              quaternary
              circle
              size="small"
              :aria-label="t('vote.info')"
              @focus="helpOpen = true"
              @blur="helpOpen = false"
              @click="helpOpen = true"
              @keydown.esc="helpOpen = false"
            >
              <template #icon
                ><n-icon><InfoCircle /></n-icon
              ></template>
            </n-button>
          </template>
          <p
            v-if="view === 'vote' && !personal && phase === 'open'"
            class="mb-2"
          >
            {{ t('vote.communityLimit') }}
          </p>
          {{
            t(
              personal
                ? 'vote.mode.personalDesc'
                : phase === 'open'
                  ? 'vote.abuseNotice'
                  : 'vote.errors.votingClosed'
            )
          }}
        </n-tooltip>
      </div>
    </div>
  </section>
</template>
