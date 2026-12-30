<template>
  <div class="mx-auto max-w-7xl space-y-2 sm:space-y-4">
    <n-card
      size="small"
      class="rounded-xl p-0 sm:p-2"
      content-class="p-2 sm:p-4"
    >
      <div class="space-y-2 sm:space-y-4">
        <div class="space-y-2 text-center">
          <h1 class="page-title">{{ t('profile.manage_profiles') }}</h1>
          <n-text class="text-sm">{{ t('profile.subtitle') }}</n-text>
        </div>

        <n-card
          size="small"
          class="rounded-xl p-2"
          content-class="p-4"
        >
          <div class="flex flex-row items-center justify-between gap-3">
            <div class="min-w-0 space-y-1">
              <div
                class="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400"
              >
                {{ t('profile.account_label') }}
              </div>
              <div
                class="truncate font-semibold text-slate-900 dark:text-slate-100"
              >
                <template v-if="initialized">
                  {{ accountLabel }}
                </template>
                <n-skeleton
                  v-else
                  text
                  class="w-36"
                />
              </div>
              <n-text
                v-if="initialized && !user"
                depth="3"
                class="block text-sm"
              >
                {{ t('profile.account_sign_in_hint') }}
              </n-text>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <n-tag
                size="small"
                :type="user ? 'success' : 'warning'"
              >
                {{
                  user
                    ? t('default.user_profile.signed_in')
                    : t('default.user_profile.guest')
                }}
              </n-tag>
              <n-button
                v-if="!user"
                size="small"
                @click="handleSignIn"
              >
                <template #icon>
                  <n-icon>
                    <SignInAlt />
                  </n-icon>
                </template>
                {{ t('login.sign_in') }}
              </n-button>
            </div>
          </div>
        </n-card>

        <div class="space-y-2">
          <div
            class="grid grid-cols-1 gap-2 sm:gap-3"
            :class="{
              'sm:grid-cols-2': existingSlotNumbers.length >= 2,
              'lg:grid-cols-3': existingSlotNumbers.length >= 3,
            }"
          >
            <n-card
              v-for="slot in existingSlotNumbers"
              :key="slot"
              size="small"
              class="rounded-xl"
              content-class="p-4"
            >
              <div class="flex min-h-8 items-center justify-between gap-2">
                <div class="flex min-w-0 items-center gap-2">
                  <span class="truncate text-base font-semibold">
                    {{ getSlotLabel(slot) }}
                  </span>
                  <n-tag
                    v-if="isMultiProfile && activeSlot === slot"
                    size="small"
                    type="success"
                    round
                  >
                    {{ t('default.user_profile.profiles.active') }}
                  </n-tag>
                </div>
                <div class="flex shrink-0 items-center gap-1">
                  <n-tooltip
                    v-for="action in getSlotActions(slot)"
                    :key="action.key"
                    trigger="hover"
                  >
                    <template #trigger>
                      <n-button
                        size="small"
                        quaternary
                        circle
                        :type="action.type"
                        :disabled="busy"
                        :aria-label="action.label"
                        @click="action.run()"
                      >
                        <template #icon>
                          <n-icon>
                            <component :is="action.icon" />
                          </n-icon>
                        </template>
                      </n-button>
                    </template>
                    {{ action.label }}
                  </n-tooltip>
                </div>
              </div>

              <dl
                class="m-0 mt-3 grid gap-1.5 text-sm text-slate-600 dark:text-slate-300"
                :class="{ 'sm:grid-cols-3 sm:gap-4': !isMultiProfile }"
              >
                <n-tooltip
                  v-for="row in getStatusRows(slot)"
                  :key="row.key"
                  ><template #trigger
                    ><div
                      class="flex w-fit max-w-full min-w-0 items-center gap-2"
                    >
                      <dt class="flex shrink-0 items-center">
                        <n-icon
                          size="16"
                          :class="row.iconClass"
                          aria-hidden="true"
                        >
                          <component :is="row.icon" />
                        </n-icon>
                        <span class="sr-only">{{ row.label }}</span>
                      </dt>
                      <dd class="m-0 truncate">{{ row.value }}</dd>
                    </div></template
                  >{{ row.label }}</n-tooltip
                >
              </dl>
            </n-card>
          </div>

          <div
            v-if="nextFreeSlot"
            class="flex justify-end"
          >
            <n-button
              size="small"
              quaternary
              :disabled="busy"
              @click="createProfile(nextFreeSlot)"
            >
              <template #icon>
                <n-icon>
                  <UserPlus />
                </n-icon>
              </template>
              {{ t('profile.create') }}
            </n-button>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-2 sm:gap-3 lg:grid-cols-2">
          <n-card
            v-for="section in actionSections"
            :key="section.key"
            size="small"
            class="rounded-xl"
            :class="section.cardClass"
            content-class="p-4"
          >
            <h2
              :id="section.id"
              class="m-0 flex scroll-mt-20 items-center gap-2 text-base font-semibold"
              :class="section.titleClass"
            >
              <n-icon aria-hidden="true">
                <component :is="section.icon" />
              </n-icon>
              {{ section.title }}
            </h2>
            <div class="mt-2 divide-y divide-slate-200/70 dark:divide-white/10">
              <div
                v-for="row in section.rows"
                :key="row.scope"
                class="space-y-2 py-2.5 last:pb-0"
              >
                <div
                  v-if="isMultiProfile"
                  class="text-sm font-medium"
                >
                  {{ row.label }}
                </div>
                <div class="flex flex-wrap gap-2">
                  <n-button
                    v-for="action in row.actions"
                    :key="action.key"
                    size="small"
                    :secondary="section.danger"
                    :type="section.danger ? 'error' : 'default'"
                    :disabled="action.disabled"
                    @click="action.run()"
                  >
                    <template #icon>
                      <n-icon>
                        <component :is="action.icon" />
                      </n-icon>
                    </template>
                    {{ action.label }}
                  </n-button>
                </div>
              </div>
            </div>
          </n-card>
        </div>

        <input
          ref="backupFileInput"
          type="file"
          accept="application/json,.json"
          class="hidden"
          tabindex="-1"
          aria-hidden="true"
          @change="handleBackupFileSelected"
        />
      </div>
    </n-card>
  </div>
</template>

<script setup lang="ts">
  import {
    Cloud,
    CloudDownloadAlt,
    CloudUploadAlt,
    Clock,
    Download,
    ExchangeAlt,
    ExclamationTriangle,
    FileArchive,
    FileImport,
    Hdd,
    PencilAlt,
    SignInAlt,
    Trash,
    TrashAlt,
    UserPlus,
  } from '@vicons/fa'
  import type { ProfileActionScope } from '~/composables/useProfileActions'

  const { t } = useI18n()
  const localePath = useLocalePath()
  const { data: wishlistData } = useBannerWishlist()
  const { user, initialized } = useAuth()
  const { slots, activeSlot } = useProfileSlots()
  const {
    getSlotLabel,
    activeProfileLabel,
    allProfilesLabel,
    accountLabel,
    existingSlotNumbers,
    formatNumber,
    formatDateTime,
    busy,
    localSummaries,
    cloudSummaries,
    localStatusReady,
    cloudStatusReady,
    cloudStatusError,
    hasLocalData,
    hasCloudBackup,
    refreshStatus,
    refreshLocalStatus,
    uploadProfiles,
    syncProfiles,
    saveBackup,
    restoreFromFile,
    clearLocal,
    clearCloud,
    createProfile,
    switchProfile,
    renameProfile,
    deleteProfile,
  } = useProfileActions()

  useSeoMeta({
    title: () =>
      `${t('profile.title')} - ${t('meta.game_title')} - ${t('navigation.title')}`,
    description: () => t('profile.subtitle'),
    ogTitle: () =>
      `${t('profile.title')} - ${t('meta.game_title')} - ${t('navigation.title')}`,
    ogDescription: () => t('profile.subtitle'),
    twitterTitle: () =>
      `${t('profile.title')} - ${t('meta.game_title')} - ${t('navigation.title')}`,
    twitterDescription: () => t('profile.subtitle'),
  })

  const handleSignIn = async () => {
    await navigateTo(localePath('/login'))
  }

  const statusIconClass = (hasData: boolean) =>
    hasData ? 'text-emerald-500' : 'text-slate-400'

  const summaryText = (summary: { pulls: number; wardrobe: number }) =>
    t('profile.status.summary', {
      pulls: formatNumber(summary.pulls),
      wardrobe: formatNumber(summary.wardrobe),
    })

  const localStatusText = (slot: number) => {
    if (!localStatusReady.value) return t('common.loading')
    const summary = localSummaries.value[slot]
    return summary?.hasData
      ? summaryText(summary)
      : t('profile.status.no_local')
  }

  const cloudStatusText = (slot: number) => {
    if (!user.value) return t('profile.status.signed_out')
    if (!cloudStatusReady.value) return t('common.loading')
    if (cloudStatusError.value) return t('profile.status.cloud_unavailable')
    if (!hasCloudBackup(slot)) return t('profile.status.no_cloud')
    const summary = cloudSummaries.value[slot]
    return summary ? summaryText(summary) : t('profile.status.cloud_found')
  }

  const lastSyncText = (slot: number) => {
    const lastSyncAt = slots.value[slot - 1]?.lastSyncAt
    return lastSyncAt
      ? t('profile.status.synced_at', { date: formatDateTime(lastSyncAt) })
      : t('profile.status.never_synced')
  }

  const getStatusRows = (slot: number) => [
    {
      key: 'local',
      label: t('profile.status.local'),
      icon: Hdd,
      iconClass: statusIconClass(hasLocalData(slot)),
      value: localStatusText(slot),
    },
    {
      key: 'cloud',
      label: t('profile.status.cloud'),
      icon: Cloud,
      iconClass: statusIconClass(hasCloudBackup(slot)),
      value: cloudStatusText(slot),
    },
    {
      key: 'last-sync',
      label: t('profile.status.last_sync'),
      icon: Clock,
      iconClass: 'text-slate-400',
      value: lastSyncText(slot),
    },
  ]

  const getSlotActions = (slot: number) =>
    [
      {
        key: 'switch',
        label: t('profile.switch'),
        icon: ExchangeAlt,
        type: 'default' as const,
        show: activeSlot.value !== slot,
        run: () => switchProfile(slot),
      },
      {
        key: 'rename',
        label: t('profile.rename'),
        icon: PencilAlt,
        type: 'default' as const,
        show: true,
        run: () => renameProfile(slot),
      },
      {
        key: 'delete',
        label: t('common.profile.delete_profile'),
        icon: TrashAlt,
        type: 'error' as const,
        show: slot > 1,
        run: () => deleteProfile(slot),
      },
    ].filter((action) => action.show)

  // Before status has loaded, keep actions available; each one re-checks the
  // data before it asks for confirmation.
  const localKnownEmpty = (slotNumbers: number[]) =>
    localStatusReady.value && slotNumbers.every((slot) => !hasLocalData(slot))
  const cloudKnownEmpty = (slotNumbers: number[]) =>
    cloudStatusReady.value &&
    !cloudStatusError.value &&
    slotNumbers.every((slot) => !hasCloudBackup(slot))
  const allSlotNumbers = computed(() =>
    slots.value.map((_, index) => index + 1)
  )

  // Most people keep one profile: hide scope choices until there are more.
  const isMultiProfile = computed(() => existingSlotNumbers.value.length > 1)
  const nextFreeSlot = computed(() => {
    const index = slots.value.findIndex((slot) => !slot.exists)
    return index >= 0 ? index + 1 : null
  })
  const scopes = computed((): ProfileActionScope[] =>
    isMultiProfile.value ? ['active', 'all'] : ['active']
  )
  const scopeLabel = (scope: ProfileActionScope) =>
    scope === 'all'
      ? allProfilesLabel.value
      : t('profile.this_profile', { profile: activeProfileLabel.value })
  const scopeSlots = (scope: ProfileActionScope) =>
    scope === 'all' ? allSlotNumbers.value : [activeSlot.value]

  const backupFileInput = ref<HTMLInputElement | null>(null)
  const handleBackupFileSelected = async (event: Event) => {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    // Lets the same file be picked again
    input.value = ''
    if (file) await restoreFromFile(file)
  }

  // All cards use the same scope rows, so scope always reads the same. A backup
  // file holds one profile, so it has no "all profiles" row.
  const actionSections = computed(() => [
    {
      key: 'cloud',
      id: 'backup',
      title: t('profile.cloud.title'),
      icon: Cloud,
      danger: false,
      cardClass: '',
      titleClass: '',
      rows: scopes.value.map((scope) => ({
        scope,
        label: scopeLabel(scope),
        actions: [
          {
            key: 'sync',
            label: t('common.profile.sync_data'),
            icon: CloudDownloadAlt,
            disabled:
              busy.value || !user.value || cloudKnownEmpty(scopeSlots(scope)),
            run: () => syncProfiles(scope),
          },
          {
            key: 'upload',
            label: t('common.profile.upload_data'),
            icon: CloudUploadAlt,
            disabled:
              busy.value ||
              !user.value ||
              localKnownEmpty(
                scope === 'all' ? existingSlotNumbers.value : [activeSlot.value]
              ),
            run: () => uploadProfiles(scope),
          },
        ],
      })),
    },
    {
      key: 'file',
      id: undefined,
      title: t('profile.file.title'),
      icon: FileArchive,
      danger: false,
      cardClass: '',
      titleClass: '',
      rows: [
        {
          scope: 'active' as const,
          label: scopeLabel('active'),
          actions: [
            {
              key: 'save-file',
              label: t('profile.file.save'),
              icon: Download,
              disabled: busy.value || localKnownEmpty([activeSlot.value]),
              run: () => saveBackup(),
            },
            {
              key: 'restore-file',
              label: t('profile.file.restore'),
              icon: FileImport,
              disabled: busy.value,
              run: () => backupFileInput.value?.click(),
            },
          ],
        },
      ],
    },
    {
      key: 'danger',
      id: undefined,
      title: t('profile.danger.title'),
      icon: ExclamationTriangle,
      danger: true,
      cardClass: 'border-red-300! dark:border-red-900! lg:col-span-2',
      titleClass: 'text-red-600 dark:text-red-400',
      rows: scopes.value.map((scope) => ({
        scope,
        label: scopeLabel(scope),
        actions: [
          {
            key: 'clear-local',
            label: t('common.profile.clear_local_data'),
            icon: Trash,
            disabled: busy.value || localKnownEmpty(scopeSlots(scope)),
            run: () => clearLocal(scope),
          },
          {
            key: 'clear-cloud',
            label: t('common.profile.clear_cloud_data'),
            icon: TrashAlt,
            disabled:
              busy.value || !user.value || cloudKnownEmpty(scopeSlots(scope)),
            run: () => clearCloud(scope),
          },
        ],
      })),
    },
  ])

  watch(wishlistData, () => {
    void refreshLocalStatus()
  })

  watch(
    [user, initialized],
    async ([, isInitialized]) => {
      if (!isInitialized) return
      await refreshStatus()
    },
    { immediate: true }
  )
</script>
