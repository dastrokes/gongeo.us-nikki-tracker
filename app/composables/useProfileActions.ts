import type { VNodeChild } from 'vue'
import { NAlert, NIcon, NInput } from 'naive-ui'
import { ExclamationTriangle } from '@vicons/fa'
import { intlLocaleMap } from '~/locales/locales'
import type {
  ProfileDataSummary,
  ProfileSummaryMetric,
  ProfileSyncData,
} from '~/utils/profileData'
import type {
  RemoteBackups,
  SyncFailureReason,
} from '~/composables/useDataSync'

export type ProfileActionScope = 'active' | 'all'

type ConfirmOptions = {
  title: string
  content: () => VNodeChild
  positiveText: string
  danger?: boolean
  typedConfirmation?: string
}

type UploadComparison = {
  slot: number
  localData: ProfileSyncData
  local: ProfileDataSummary
  cloud: ProfileDataSummary | null
  shrinking: ProfileSummaryMetric[]
}

const DEFAULT_PROFILE_LABEL = 'Default'
const PROFILE_LABEL_PREFIX = 'Profile '

const normalizeConfirmation = (value: string) =>
  value.trim().toLocaleLowerCase()

export const useProfileActions = () => {
  const { t, locale } = useI18n()
  const dialog = useDialog()
  const message = useMessage()
  const localePath = useLocalePath()
  const userStore = useUserStore()
  const pullStore = usePullStore()
  const { resetToDefaults } = useTrackerSettings()
  const { clearSlotData } = useIndexedDB()
  const { user } = useAuth()
  const {
    loadLocalSyncData,
    uploadSyncData,
    downloadData,
    syncData,
    clearCloudData,
    listRemoteBackups,
  } = useDataSync()
  const { initFromIndexedDB } = usePullStoreData()
  const {
    slots,
    activeSlot,
    profileBusy,
    withProfileLock,
    addProfile,
    deleteProfile: removeProfileSlot,
    renameProfile: setProfileLabel,
    switchProfile: selectProfile,
  } = useProfileSlots()

  // Shared so the dropdown and the profile page show the same status.
  const localSummaries = useState<Record<number, ProfileDataSummary>>(
    'profile-actions:local-summaries',
    () => ({})
  )
  // A slot key is present when a cloud backup exists; null means the backup
  // exists but could not be read.
  const cloudSummaries = useState<Record<number, ProfileDataSummary | null>>(
    'profile-actions:cloud-summaries',
    () => ({})
  )
  const localStatusReady = useState('profile-actions:local-ready', () => false)
  const cloudStatusReady = useState('profile-actions:cloud-ready', () => false)
  // True when the last cloud check failed; the shown numbers may be outdated.
  const cloudStatusError = useState('profile-actions:cloud-error', () => false)
  const statusTracked = useState('profile-actions:status-tracked', () => false)
  const actionPending = useState('profile-actions:pending', () => false)

  const busy = computed(() => actionPending.value || profileBusy.value)

  // Labels

  const isDefaultLabel = (slot: number, label?: string): boolean => {
    if (!label) return true
    const normalized = label.trim()
    if (slot === 1) return normalized === DEFAULT_PROFILE_LABEL
    return normalized === `${PROFILE_LABEL_PREFIX}${slot}`
  }

  const getSlotLabel = (slot: number): string => {
    const label = slots.value[slot - 1]?.label
    if (!label || isDefaultLabel(slot, label)) {
      return slot === 1
        ? t('profile.default_profile')
        : t('profile.profile_slot', { number: slot })
    }
    return label
  }

  const activeProfileLabel = computed(() => getSlotLabel(activeSlot.value))
  const allProfilesLabel = computed(() => t('profile.all_profiles'))
  const accountLabel = computed(() => {
    if (!user.value) return t('default.user_profile.guest')
    const displayName =
      user.value.user_metadata?.custom_claims?.global_name || user.value.email
    return displayName || t('default.user_profile.guest')
  })

  const existingSlotNumbers = computed(() =>
    slots.value
      .map((slot, index) => (slot.exists ? index + 1 : null))
      .filter((slot): slot is number => slot !== null)
  )

  const intlLocale = computed(() => intlLocaleMap[locale.value] || 'en-US')
  const formatNumber = (value: number) => value.toLocaleString(intlLocale.value)
  const formatDateTime = (isoValue: string | null | undefined): string => {
    if (!isoValue) return t('profile.status.never')
    const parsed = new Date(isoValue)
    if (Number.isNaN(parsed.getTime())) return t('profile.status.never')
    return parsed.toLocaleString(intlLocale.value, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }
  const joinLabels = (slotNumbers: number[]) =>
    slotNumbers.map((slot) => getSlotLabel(slot)).join(', ')

  // Status

  const hasLocalData = (slot: number) =>
    localSummaries.value[slot]?.hasData ?? false
  const hasCloudBackup = (slot: number) => slot in cloudSummaries.value

  const refreshLocalStatus = async () => {
    const entries = await Promise.all(
      slots.value.map(async (_, index) => {
        const slot = index + 1
        const data = await loadLocalSyncData(slot)
        return [slot, summarizeProfileSyncData(data)] as const
      })
    )
    localSummaries.value = Object.fromEntries(entries)
    localStatusReady.value = true
  }

  const refreshCloudStatus = async () => {
    if (!user.value?.id) {
      cloudSummaries.value = {}
      cloudStatusError.value = false
      cloudStatusReady.value = true
      return
    }
    // Keep showing the previous numbers while refreshing; only the first load
    // shows a loading state.
    const backups = await listRemoteBackups()
    if (!backups) {
      cloudStatusError.value = true
      cloudStatusReady.value = true
      return
    }
    const entries = await Promise.all(
      Array.from(backups.keys()).map(async (slot) => {
        const result = await downloadData(slot, backups)
        return [
          slot,
          result.data ? summarizeProfileSyncData(result.data) : null,
        ] as const
      })
    )
    cloudSummaries.value = Object.fromEntries(entries)
    cloudStatusError.value = false
    cloudStatusReady.value = true
  }

  // Called by the profile page. Actions refresh status only once a view that
  // shows it has asked for it, so the header menu does not download backups.
  const refreshStatus = async () => {
    statusTracked.value = true
    await Promise.all([refreshLocalStatus(), refreshCloudStatus()])
  }

  const refreshAfterChange = async () => {
    if (!statusTracked.value) return
    await refreshLocalStatus()
  }

  // After an upload or delete we already know what the cloud holds, so update
  // the shown status directly instead of downloading every backup again.
  const setCloudSummary = (
    slot: number,
    summary: ProfileDataSummary | undefined
  ) => {
    const others = Object.entries(cloudSummaries.value).filter(
      ([key]) => Number(key) !== slot
    )
    cloudSummaries.value = Object.fromEntries(
      summary === undefined ? others : [...others, [slot, summary]]
    )
  }

  // Shared UI helpers

  const runExclusive = async (operation: () => Promise<void>) => {
    if (actionPending.value) return
    actionPending.value = true
    try {
      await operation()
    } catch (error) {
      console.error('Profile action failed:', error)
      message.error(t('profile.errors.unexpected'))
    } finally {
      actionPending.value = false
    }
  }

  const withLoading = async <T>(operation: () => Promise<T>): Promise<T> => {
    const loading = message.loading(t('common.loading'), { duration: 0 })
    try {
      return await operation()
    } finally {
      loading.destroy()
    }
  }

  const confirmAction = (options: ConfirmOptions): Promise<boolean> =>
    new Promise((resolve) => {
      const typed = ref('')
      let settled = false
      const settle = (value: boolean) => {
        if (settled) return
        settled = true
        resolve(value)
      }
      const matches = () =>
        !options.typedConfirmation ||
        normalizeConfirmation(typed.value) ===
          normalizeConfirmation(options.typedConfirmation)

      const create = options.danger ? dialog.error : dialog.warning
      const reactiveDialog = create({
        title: options.title,
        content: () =>
          h('div', { class: 'space-y-3' }, [
            options.content(),
            options.typedConfirmation
              ? h('label', { class: 'block space-y-1' }, [
                  h(
                    'span',
                    { class: 'block text-sm' },
                    t('profile.dialogs.type_to_confirm', {
                      text: options.typedConfirmation,
                    })
                  ),
                  h(NInput, {
                    value: typed.value,
                    placeholder: options.typedConfirmation,
                    onUpdateValue: (value: string) => {
                      typed.value = value
                      reactiveDialog.positiveButtonProps = {
                        disabled: !matches(),
                      }
                    },
                  }),
                ])
              : null,
          ]),
        positiveText: options.positiveText,
        negativeText: t('common.cancel'),
        positiveButtonProps: { disabled: !matches() },
        maskClosable: !options.danger,
        onPositiveClick: () => {
          if (!matches()) return false
          settle(true)
          return true
        },
        onNegativeClick: () => settle(false),
        onClose: () => settle(false),
        onAfterLeave: () => settle(false),
      })
    })

  const paragraph = (text: string) => h('p', { class: 'm-0' }, text)
  const alert = (
    type: 'info' | 'warning' | 'error',
    content: VNodeChild,
    key?: string
  ) =>
    h(
      NAlert,
      { key, type, showIcon: true, bordered: true },
      { default: () => content }
    )
  const failureText = (
    reason: SyncFailureReason | undefined,
    fallback: string,
    slot = activeSlot.value
  ) => {
    switch (reason) {
      case 'auth':
        return t('profile.errors.sign_in_required')
      case 'empty':
        return t('profile.errors.nothing_to_upload')
      case 'missing':
        return t('profile.errors.no_cloud_backup', {
          profile: getSlotLabel(slot),
        })
      default:
        return fallback
    }
  }

  const requireAuth = async () => {
    if (user.value) return true
    message.info(t('profile.errors.sign_in_required'))
    await navigateTo(localePath('/login'))
    return false
  }

  // Lists cloud backups; shows an error and returns null if the cloud could
  // not be reached, so no action proceeds on a guess.
  const listCloudBackups = async (): Promise<RemoteBackups | null> => {
    const backups = await withLoading(() => listRemoteBackups())
    if (!backups) message.error(t('profile.errors.cloud_unavailable'))
    return backups
  }
  const sortedSlots = (backups: RemoteBackups) =>
    Array.from(backups.keys()).sort((a, b) => a - b)

  const resolveScope = (scope: ProfileActionScope) => ({
    label: scope === 'all' ? allProfilesLabel.value : activeProfileLabel.value,
  })

  // Upload

  const renderComparison = (comparison: UploadComparison) => {
    const rows = PROFILE_SUMMARY_METRICS.map((metric) => {
      const shrinking = comparison.shrinking.includes(metric)
      return h(
        'tr',
        {
          key: metric,
          class: shrinking
            ? 'font-semibold text-red-600 dark:text-red-400'
            : undefined,
        },
        [
          h('td', { class: 'py-0.5 pr-3' }, [
            h('span', { class: 'inline-flex items-center gap-1' }, [
              shrinking
                ? h(
                    NIcon,
                    { size: 14, 'aria-hidden': 'true' },
                    { default: () => h(ExclamationTriangle) }
                  )
                : null,
              t(`profile.metrics.${metric}`),
            ]),
          ]),
          h(
            'td',
            { class: 'py-0.5 pl-3 text-right' },
            formatNumber(comparison.local[metric])
          ),
          h(
            'td',
            { class: 'py-0.5 pl-3 text-right' },
            comparison.cloud ? formatNumber(comparison.cloud[metric]) : '0'
          ),
        ]
      )
    })

    return h(
      'div',
      {
        key: comparison.slot,
        class:
          'space-y-2 rounded-lg border border-slate-200 p-3 dark:border-slate-700',
      },
      [
        h('div', { class: 'text-sm font-semibold' }, [
          getSlotLabel(comparison.slot),
        ]),
        h('table', { class: 'w-full text-sm tabular-nums' }, [
          h('thead', [
            h('tr', { class: 'text-slate-500 dark:text-slate-400' }, [
              h(
                'th',
                { class: 'pr-3 text-left font-medium', scope: 'col' },
                ''
              ),
              h(
                'th',
                { class: 'pl-3 text-right font-medium', scope: 'col' },
                t('profile.upload.column_local')
              ),
              h(
                'th',
                { class: 'pl-3 text-right font-medium', scope: 'col' },
                t('profile.upload.column_cloud')
              ),
            ]),
          ]),
          h('tbody', rows),
        ]),
      ]
    )
  }

  const uploadProfiles = (scope: ProfileActionScope) =>
    runExclusive(async () => {
      if (!(await requireAuth())) return
      const targetSlots =
        scope === 'all' ? existingSlotNumbers.value : [activeSlot.value]

      let comparisons: UploadComparison[]
      try {
        comparisons = await withLoading(async () => {
          const backups = await listRemoteBackups()
          if (!backups) throw new Error('Cloud backups could not be listed')
          return Promise.all(
            targetSlots.map(async (slot): Promise<UploadComparison> => {
              const localData = await loadLocalSyncData(slot)
              const remote = await downloadData(slot, backups)
              if (!remote.success && remote.reason !== 'missing') {
                throw new Error('Cloud backup could not be read')
              }
              const local = summarizeProfileSyncData(localData)
              const cloud = remote.data
                ? summarizeProfileSyncData(remote.data)
                : null
              return {
                slot,
                localData,
                local,
                cloud,
                shrinking: getShrinkingMetrics(local, cloud),
              }
            })
          )
        })
      } catch (error) {
        console.error('Upload comparison failed:', error)
        message.error(t('profile.errors.cloud_unavailable'))
        return
      }

      const uploadable = comparisons.filter((item) => item.local.hasData)
      if (uploadable.length === 0) {
        message.warning(t('profile.errors.nothing_to_upload'))
        return
      }

      const risky = uploadable.some((item) => item.shrinking.length > 0)
      const confirmed = await confirmAction({
        title: t('profile.upload.title'),
        danger: risky,
        typedConfirmation: risky ? resolveScope(scope).label : undefined,
        positiveText: risky
          ? t('profile.upload.confirm_overwrite')
          : t('profile.upload.confirm'),
        content: () =>
          h('div', { class: 'space-y-3' }, [
            paragraph(
              risky
                ? t('profile.upload.risky_intro')
                : t('profile.upload.intro')
            ),
            ...uploadable.map(renderComparison),
          ]),
      })
      if (!confirmed) return

      const results = await withLoading(async () => {
        const uploaded = []
        for (const item of uploadable) {
          uploaded.push(await uploadSyncData(item.slot, item.localData))
        }
        return uploaded
      })

      results.forEach((result, index) => {
        const item = uploadable[index]
        if (result.success && item) setCloudSummary(item.slot, item.local)
      })
      const failedIndex = results.findIndex((result) => !result.success)
      if (failedIndex >= 0) {
        message.error(
          failureText(
            results[failedIndex]?.reason,
            t('default.user_profile.sync.upload_error'),
            uploadable[failedIndex]?.slot
          )
        )
        return
      }
      message.success(t('default.user_profile.sync.upload_success'))
    })

  // Sync

  const confirmMissingProfiles = async (missingSlots: number[]) => {
    if (missingSlots.length === 0) return true
    return confirmAction({
      title: t('default.user_profile.sync.missing_profiles.title'),
      content: () =>
        paragraph(
          t('default.user_profile.sync.missing_profiles.content', {
            profiles: joinLabels(missingSlots),
          })
        ),
      positiveText: t('default.user_profile.sync.missing_profiles.confirm'),
    })
  }

  const syncProfiles = (scope: ProfileActionScope) =>
    runExclusive(async () => {
      if (!(await requireAuth())) return
      const backups = await listCloudBackups()
      if (!backups) return
      const remoteSlots = sortedSlots(backups)

      let targetSlots: number[]
      let missing: number[] = []
      if (scope === 'all') {
        if (remoteSlots.length === 0) {
          message.warning(t('profile.errors.no_cloud_backups'))
          return
        }
        missing = remoteSlots.filter(
          (slot) => !existingSlotNumbers.value.includes(slot)
        )
        if (!(await confirmMissingProfiles(missing))) return
        targetSlots = remoteSlots
      } else {
        if (!remoteSlots.includes(activeSlot.value)) {
          message.warning(
            t('profile.errors.no_cloud_backup', {
              profile: activeProfileLabel.value,
            })
          )
          return
        }
        targetSlots = [activeSlot.value]
      }

      const confirmed = await confirmAction({
        title: t('profile.sync.title'),
        content: () =>
          paragraph(
            scope === 'all'
              ? t('profile.sync.content_all', {
                  profiles: joinLabels(targetSlots),
                })
              : t('default.user_profile.sync.confirm_sync.content', {
                  profile: activeProfileLabel.value,
                })
          ),
        positiveText: t('profile.sync.confirm'),
      })
      if (!confirmed) return

      // Profiles are created only once the sync itself is confirmed.
      missing.forEach((slot) => addProfile(slot))

      const results = await withLoading(async () => {
        const synced = []
        for (const slot of targetSlots) {
          synced.push(await syncData(slot, backups))
        }
        if (scope === 'all') await initFromIndexedDB()
        return synced
      })

      const failedIndex = results.findIndex((result) => !result.success)
      if (failedIndex >= 0) {
        message.error(
          failureText(
            results[failedIndex]?.reason,
            t('default.user_profile.sync.sync_error'),
            targetSlots[failedIndex]
          )
        )
      } else {
        message.success(t('default.user_profile.sync.sync_success'))
      }
      // Sync only changes local data; the cloud copy stays the same.
      await refreshAfterChange()
    })

  // Clear local data

  const clearLocal = (scope: ProfileActionScope) =>
    runExclusive(async () => {
      const candidates =
        scope === 'all'
          ? slots.value.map((_, index) => index + 1)
          : [activeSlot.value]
      const withData = await withLoading(async () => {
        const results = await Promise.all(
          candidates.map(async (slot) =>
            hasProfileSyncData(await loadLocalSyncData(slot)) ? slot : null
          )
        )
        return results.filter((slot): slot is number => slot !== null)
      })
      if (withData.length === 0) {
        message.info(t('profile.errors.nothing_to_clear'))
        return
      }

      const confirmed = await confirmAction({
        title: t('common.profile.clear_local_data'),
        danger: true,
        typedConfirmation: resolveScope(scope).label,
        content: () =>
          paragraph(
            t('profile.clear_local.content', {
              profile: resolveScope(scope).label,
            })
          ),
        positiveText: t('profile.clear_local.confirm'),
      })
      if (!confirmed) return

      await withLoading(async () => {
        for (const slot of candidates) {
          await clearSlotData(slot)
        }
        if (candidates.includes(activeSlot.value)) {
          userStore.reset()
          pullStore.reset()
          resetToDefaults()
          await initFromIndexedDB()
        }
      })

      await refreshAfterChange()
      message.success(t('default.user_profile.clear_success'))
    })

  // Clear cloud backup

  const clearCloud = (scope: ProfileActionScope) =>
    runExclusive(async () => {
      if (!(await requireAuth())) return
      const backups = await listCloudBackups()
      if (!backups) return
      const remoteSlots = sortedSlots(backups)
      const targetSlots =
        scope === 'all'
          ? remoteSlots
          : remoteSlots.filter((slot) => slot === activeSlot.value)
      if (targetSlots.length === 0) {
        message.info(
          scope === 'all'
            ? t('profile.errors.no_cloud_backups')
            : t('profile.errors.no_cloud_backup', {
                profile: activeProfileLabel.value,
              })
        )
        return
      }

      const confirmed = await confirmAction({
        title: t('common.profile.clear_cloud_data'),
        danger: true,
        typedConfirmation: resolveScope(scope).label,
        content: () =>
          paragraph(
            t('profile.clear_cloud.content', {
              profile:
                scope === 'all'
                  ? joinLabels(targetSlots)
                  : activeProfileLabel.value,
            })
          ),
        positiveText: t('profile.clear_cloud.confirm'),
      })
      if (!confirmed) return

      const results = await withLoading(async () => {
        const cleared = []
        for (const slot of targetSlots) {
          cleared.push(await clearCloudData(slot))
        }
        return cleared
      })

      results.forEach((result, index) => {
        const slot = targetSlots[index]
        if (result.success && slot !== undefined) {
          setCloudSummary(slot, undefined)
        }
      })
      if (results.some((result) => !result.success)) {
        message.error(t('default.user_profile.clear_cloud_error'))
        return
      }
      message.success(t('default.user_profile.clear_cloud_success'))
    })

  // Profile slots

  const createProfile = (slot: number) =>
    runExclusive(async () => {
      if (!addProfile(slot)) return
      selectProfile(slot)
      await initFromIndexedDB()
      await refreshAfterChange()
      message.success(
        t('profile.created_switched', { profile: getSlotLabel(slot) })
      )
    })

  const switchProfile = (slot: number) =>
    runExclusive(async () => {
      if (!selectProfile(slot)) return
      await initFromIndexedDB()
      message.success(
        t('default.user_profile.profiles.switched_success', {
          profile: getSlotLabel(slot),
        })
      )
    })

  const renameProfile = (slot: number) => {
    const renameValue = ref(getSlotLabel(slot))
    dialog.create({
      title: t('profile.rename_title'),
      content: () =>
        h(NInput, {
          value: renameValue.value,
          placeholder: t('profile.rename_placeholder'),
          maxlength: 30,
          onUpdateValue: (value: string) => {
            renameValue.value = value
          },
        }),
      positiveText: t('common.save'),
      negativeText: t('common.cancel'),
      onPositiveClick: () => {
        if (!setProfileLabel(slot, renameValue.value)) {
          message.error(t('profile.rename_error'))
          return false
        }
        message.success(t('profile.rename_success'))
        return true
      },
    })
  }

  const deleteProfile = (slot: number) =>
    runExclusive(async () => {
      const profileLabel = getSlotLabel(slot)
      const hasLocal = hasProfileSyncData(await loadLocalSyncData(slot))
      let hasCloud = false
      if (user.value) {
        const backups = await listCloudBackups()
        if (!backups) return
        hasCloud = backups.has(slot)
      }

      const confirmed = await confirmAction({
        title: t('common.profile.delete_profile'),
        danger: true,
        // Same safeguard as clearing data; an empty profile needs no typing.
        typedConfirmation: hasLocal || hasCloud ? profileLabel : undefined,
        content: () =>
          h('div', { class: 'space-y-3' }, [
            paragraph(t('profile.delete.content', { profile: profileLabel })),
            hasCloud
              ? alert('warning', t('profile.delete.cloud_warning'))
              : null,
          ]),
        positiveText: t('profile.delete.confirm'),
      })
      if (!confirmed) return

      const deleted = await withLoading(() =>
        withProfileLock(async () => {
          if (hasCloud) {
            const result = await clearCloudData(slot)
            if (!result.success) return false
          }
          await clearSlotData(slot)
          const wasActive = activeSlot.value === slot
          removeProfileSlot(slot)
          if (wasActive) await initFromIndexedDB()
          return true
        })()
      )

      if (deleted && hasCloud) setCloudSummary(slot, undefined)
      await refreshAfterChange()
      if (!deleted) {
        message.error(t('default.user_profile.clear_cloud_error'))
        return
      }
      message.success(t('default.user_profile.profiles.deleted_success'))
    })

  return {
    // labels
    getSlotLabel,
    activeProfileLabel,
    allProfilesLabel,
    accountLabel,
    existingSlotNumbers,
    formatNumber,
    formatDateTime,
    // status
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
    // actions
    uploadProfiles,
    syncProfiles,
    clearLocal,
    clearCloud,
    createProfile,
    switchProfile,
    renameProfile,
    deleteProfile,
  }
}
