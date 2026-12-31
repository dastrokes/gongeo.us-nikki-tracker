import type { VNodeChild } from 'vue'
import { NAlert, NButton, NIcon, NInput, NPopconfirm } from 'naive-ui'
import { Download } from '@vicons/fa'
import { ProfileDataTable, ProfileRestorePreview } from '#components'
import { intlLocaleMap } from '~/locales/locales'
import type {
  ProfileBackup,
  ProfileBackupIncludes,
  RestoreMode,
} from '~/utils/profileBackup'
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
  // For steps that change nothing, such as saving a file
  neutral?: boolean
  typedConfirmation?: string
}

type UploadComparison = {
  slot: number
  localData: ProfileSyncData
  local: ProfileDataSummary
  cloud: ProfileDataSummary | null
  shrinking: ProfileSummaryMetric[]
}

type RestoreSource = {
  slot: number
  title: string
  note?: string
  backup: ProfileBackup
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
  const { clearSlotData, replaceSlotData } = useIndexedDB()
  const { user } = useAuth()
  const {
    loadLocalSyncData,
    uploadSyncData,
    downloadData,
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
    setLastSync,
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
  const formatDateTime = (
    isoValue: string | null | undefined,
    { dateOnly = false } = {}
  ): string => {
    if (!isoValue) return t('profile.status.never')
    const parsed = new Date(isoValue)
    if (Number.isNaN(parsed.getTime())) return t('profile.status.never')
    return parsed.toLocaleString(intlLocale.value, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      ...(dateOnly ? {} : { hour: '2-digit', minute: '2-digit' }),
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

      const create = options.danger
        ? dialog.error
        : options.neutral
          ? dialog.create
          : dialog.warning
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

  // A dropped wish or manual record is a normal edit; only losing collected
  // data needs the stronger warning.
  const getRiskyMetrics = (
    local: ProfileDataSummary,
    cloud: ProfileDataSummary | null
  ) =>
    getShrinkingMetrics(local, cloud).filter(
      (metric) => metric !== 'wishlist' && metric !== 'manual'
    )

  const renderComparison = (comparison: UploadComparison) =>
    h(
      'div',
      {
        key: comparison.slot,
        class:
          'space-y-2 rounded-lg border border-slate-200 p-3 dark:border-slate-700',
      },
      [
        h(
          'div',
          { class: 'text-sm font-semibold' },
          getSlotLabel(comparison.slot)
        ),
        h(ProfileDataTable, {
          caption: getSlotLabel(comparison.slot),
          columns: [
            {
              label: t('profile.upload.column_local'),
              summary: comparison.local,
            },
            {
              label: t('profile.upload.column_cloud'),
              summary: comparison.cloud,
            },
          ],
          shrinking: comparison.shrinking,
        }),
      ]
    )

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
                shrinking: getRiskyMetrics(local, cloud),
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

  // Restore, from a backup file or the cloud

  const reloadActiveProfile = async () => {
    await Promise.all([
      useWardrobe().init({ force: true }),
      useBannerWishlist().init({ force: true }),
      initFromIndexedDB(),
    ])
  }

  // Take the name from the backup only when this profile has no name yet
  const adoptProfileName = (slot: number, label: string | undefined) => {
    if (!label || !isDefaultLabel(slot, slots.value[slot - 1]?.label)) return
    if (slots.value.some((_, index) => isDefaultLabel(index + 1, label))) return
    setProfileLabel(slot, label)
  }

  const confirmRestore = async (
    sources: RestoreSource[],
    labels: { title: string; source: string; confirm: string }
  ): Promise<RestoreMode | null> => {
    const items = await withLoading(() =>
      Promise.all(
        sources.map(async ({ slot, title, note, backup }) => {
          const local = await loadLocalSyncData(slot)
          const after = (mode: RestoreMode) =>
            summarizeProfileSyncData(applyProfileBackup(local, backup, mode))
          return {
            slot,
            title,
            note,
            includes: backup.includes,
            local: summarizeProfileSyncData(local),
            backup: summarizeProfileSyncData(backup.data),
            combine: after('combine'),
            replace: after('replace'),
          }
        })
      )
    )
    const mode = ref<RestoreMode>('combine')
    const confirmed = await confirmAction({
      title: labels.title,
      positiveText: labels.confirm,
      content: () =>
        h(ProfileRestorePreview, {
          items,
          sourceLabel: labels.source,
          mode: mode.value,
          'onUpdate:mode': (value: RestoreMode) => {
            mode.value = value
          },
        }),
    })
    return confirmed ? mode.value : null
  }

  // Each profile is written in one step. If a later one fails, the earlier ones
  // stay restored.
  const applyRestore = async (sources: RestoreSource[], mode: RestoreMode) => {
    let success = true

    await withLoading(async () => {
      for (const { slot, backup } of sources) {
        const isNew = !slots.value[slot - 1]?.exists
        try {
          if (isNew) addProfile(slot)
          const local = await loadLocalSyncData(slot)
          await withProfileLock(() =>
            replaceSlotData(applyProfileBackup(local, backup, mode), slot)
          )()
          adoptProfileName(slot, backup.data.profile?.label)
        } catch (error) {
          console.error('Profile restore failed:', error)
          if (isNew) removeProfileSlot(slot)
          success = false
          break
        }
      }
      if (sources.some(({ slot }) => slot === activeSlot.value)) {
        await reloadActiveProfile()
      }
    })

    await refreshAfterChange()
    return success
  }

  // Backup file

  const downloadBackupFile = async (slot: number) => {
    const data = await loadLocalSyncData(slot)
    // An empty wish list counts as cloud data but leaves nothing to restore
    if (!parseProfileBackup(data)) return false
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(createProfileBackupFile(data), null, 2)], {
        type: 'application/json',
      })
    )
    const link = document.createElement('a')
    link.download = getProfileBackupFileName(getSlotLabel(slot))
    link.href = url
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    return true
  }

  const saveBackup = () =>
    runExclusive(async () => {
      const slot = activeSlot.value
      const summary = summarizeProfileSyncData(await loadLocalSyncData(slot))
      const label = getSlotLabel(slot)
      const confirmed = await confirmAction({
        title: t('profile.file.save'),
        positiveText: t('common.save'),
        neutral: true,
        content: () =>
          h('div', { class: 'space-y-3' }, [
            h(
              'div',
              {
                class:
                  'rounded-lg border border-slate-200 p-3 dark:border-slate-700',
              },
              h(ProfileDataTable, {
                caption: label,
                columns: [{ label, summary }],
              })
            ),
            h(
              'p',
              { class: 'm-0 text-sm text-slate-500 dark:text-slate-400' },
              t('profile.file.not_included')
            ),
          ]),
      })
      if (!confirmed) return
      if (await downloadBackupFile(slot)) {
        message.success(t('profile.file.saved'))
      } else {
        message.info(t('profile.file.nothing_to_save'))
      }
    })

  // Resolves with what was restored, or null when nothing changed
  const restoreFromFile = async (
    file: File
  ): Promise<ProfileBackupIncludes | null> => {
    let restored: ProfileBackupIncludes | null = null
    await runExclusive(async () => {
      let backup: ProfileBackup | null = null
      try {
        backup = parseProfileBackup(JSON.parse(await file.text()))
      } catch {
        // Not JSON
      }
      if (!backup) {
        message.error(t('profile.file.invalid'))
        return
      }

      const slot = activeSlot.value
      const name = backup.data.profile?.label
      const savedAt = getBackupSavedAt(backup, file)
      const savedDate = formatDateTime(savedAt.value, savedAt)
      const note = [
        name && t('profile.restore.from_profile', { profile: name }),
        t('profile.restore.saved_at', { date: savedDate }),
      ]
        .filter(Boolean)
        .join(' · ')
      const source = {
        slot,
        title: t('profile.restore.into_profile', {
          profile: getSlotLabel(slot),
        }),
        note,
        backup,
      }
      const mode = await confirmRestore([source], {
        title: t('profile.file.restore'),
        source: t('profile.restore.column_backup'),
        confirm: t('profile.restore.confirm'),
      })
      if (!mode) return
      if (!(await applyRestore([source], mode))) {
        message.error(t('profile.restore.failed'))
        return
      }
      message.success(t('profile.restore.success'))
      restored = backup.includes
    })
    return restored
  }

  // Sync

  // Returns what the synced backups held, or null if nothing was synced
  const syncProfiles = async (
    scope: ProfileActionScope
  ): Promise<ProfileBackupIncludes | null> => {
    let synced: ProfileBackupIncludes | null = null
    await runExclusive(async () => {
      if (!(await requireAuth())) return
      const backups = await listCloudBackups()
      if (!backups) return
      const targetSlots = sortedSlots(backups).filter(
        (slot) => scope === 'all' || slot === activeSlot.value
      )
      if (targetSlots.length === 0) {
        message.warning(
          scope === 'all'
            ? t('profile.errors.no_cloud_backups')
            : t('profile.errors.no_cloud_backup', {
                profile: activeProfileLabel.value,
              })
        )
        return
      }

      const downloads = await withLoading(() =>
        Promise.all(
          targetSlots.map(async (slot) => {
            const { data } = await downloadData(slot, backups)
            return { slot, data, backup: parseProfileBackup(data) }
          })
        )
      )
      if (downloads.some(({ data }) => !data)) {
        message.error(t('profile.errors.cloud_unavailable'))
        return
      }
      const sources = downloads.flatMap(({ slot, backup }): RestoreSource[] => {
        if (!backup) return []
        const exists = existingSlotNumbers.value.includes(slot)
        const updatedAt = backups.get(slot)
        return [
          {
            slot,
            title: getSlotLabel(slot),
            note: [
              !exists && t('profile.restore.new_profile'),
              updatedAt &&
                t('profile.restore.saved_at', {
                  date: formatDateTime(updatedAt),
                }),
            ]
              .filter(Boolean)
              .join(' · '),
            backup,
          },
        ]
      })
      if (sources.length === 0) {
        message.warning(t('profile.errors.no_cloud_backups'))
        return
      }

      const mode = await confirmRestore(sources, {
        title: t('profile.sync.title'),
        source: t('profile.upload.column_cloud'),
        confirm: t('profile.sync.confirm'),
      })
      if (!mode) return

      const success = await applyRestore(sources, mode)
      if (!success) {
        message.error(t('default.user_profile.sync.sync_error'))
        return
      }
      const syncedAt = new Date().toISOString()
      sources.forEach(({ slot }) => setLastSync(slot, syncedAt))
      message.success(t('default.user_profile.sync.sync_success'))
      synced = sources
        .map(({ backup }) => backup.includes)
        .reduce((all, one) => ({
          resonance: all.resonance || one.resonance,
          wardrobe: all.wardrobe || one.wardrobe,
          eureka: all.eureka || one.eureka,
          wishlist: all.wishlist || one.wishlist,
        }))
    })
    return synced
  }

  // Offered in dialogs that delete local data
  const renderSaveFirst = (slotNumbers: number[]) =>
    h(
      NPopconfirm,
      {
        positiveText: t('common.confirm'),
        negativeText: t('common.cancel'),
        onPositiveClick: async () => {
          try {
            for (const slot of slotNumbers) await downloadBackupFile(slot)
          } catch (error) {
            console.error('Profile backup failed:', error)
            message.error(t('profile.errors.unexpected'))
          }
        },
      },
      {
        trigger: () =>
          h(
            NButton,
            { size: 'small' },
            {
              icon: () => h(NIcon, null, { default: () => h(Download) }),
              default: () => t('profile.file.save_first'),
            }
          ),
        default: () => t('profile.file.save_first'),
      }
    )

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
          h('div', { class: 'space-y-3' }, [
            paragraph(
              t('profile.clear_local.content', {
                profile: resolveScope(scope).label,
              })
            ),
            renderSaveFirst(withData),
          ]),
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
            hasLocal ? renderSaveFirst([slot]) : null,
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
    saveBackup,
    restoreFromFile,
    clearLocal,
    clearCloud,
    createProfile,
    switchProfile,
    renameProfile,
    deleteProfile,
  }
}
