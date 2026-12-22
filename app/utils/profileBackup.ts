import type { ProfileSummaryMetric, ProfileSyncData } from './profileData'

// Raise only for changes older readers cannot handle; they refuse newer files.
export const PROFILE_BACKUP_VERSION = 1

export type RestoreMode = 'combine' | 'replace'

export type ProfileBackupIncludes = {
  resonance: boolean
  wardrobe: boolean
  eureka: boolean
  wishlist: boolean
}

export type ProfileBackup = {
  data: ProfileSyncData & {
    starCrownBox: Record<number, StarCrownBoxReward[]>
    wardrobe: WardrobeData
  }
  includes: ProfileBackupIncludes
  exportedAt: string | null
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)

const isBannerKey = (key: string) => /^[1-9]\d*$/.test(key)

const readRows = <T>(
  value: unknown,
  readRow: (row: unknown) => T | null
): Record<number, T[]> => {
  if (!isRecord(value)) return {}
  const records: Record<number, T[]> = {}
  Object.entries(value).forEach(([key, rows]) => {
    if (!isBannerKey(key) || !Array.isArray(rows)) return
    const valid = rows
      .map(readRow)
      .filter((row): row is Awaited<T> & T => row !== null)
    if (valid.length > 0) records[Number(key)] = valid
  })
  return records
}

const isId = (value: unknown): value is string | number =>
  (typeof value === 'string' && value.length > 0) || Number.isInteger(value)

// Pulls and edits share the [timestamp, itemId] shape
const readTimedRow = (row: unknown): [string, string] | null =>
  Array.isArray(row) && typeof row[0] === 'string' && isId(row[1])
    ? [row[0], String(row[1])]
    : null

const readEvoRow = (row: unknown): EvoRecord | null =>
  Array.isArray(row) && isId(row[0]) && Number.isFinite(row[1])
    ? [String(row[0]), row[1]]
    : null

const readPearpalRow = (row: unknown): PearpalTrackerItem | null =>
  isRecord(row) && Number.isFinite(row.pool_cnt) && isId(row.result)
    ? (row as unknown as PearpalTrackerItem)
    : null

const readBoxRow = (row: unknown): StarCrownBoxReward | null =>
  isStarCrownBoxReward(row) ? row : null

const readWishlist = (value: unknown): BannerWishlistData | undefined => {
  try {
    const wishlist = normalizeBannerWishlist(value)
    return wishlist.entries.length > 0 ? wishlist : undefined
  } catch {
    return undefined
  }
}

// Reads a backup file or cloud backup of any age. Returns null when there is
// nothing in it to restore. Older backups wrote empty lists for data the
// profile never had, so an empty list means "not included", never "owns none".
export const parseProfileBackup = (value: unknown): ProfileBackup | null => {
  if (!isRecord(value)) return null
  if (
    value.formatVersion !== undefined &&
    !(Number(value.formatVersion) <= PROFILE_BACKUP_VERSION)
  ) {
    return null
  }

  // The first exports were only pulls by banner ID
  const keys = Object.keys(value)
  const source =
    keys.length > 0 && keys.every(isBannerKey) ? { pulls: value } : value

  const profile = isRecord(value.profile) ? value.profile : undefined
  const label =
    typeof profile?.label === 'string' ? profile.label.trim().slice(0, 30) : ''
  const bannerWishlist = readWishlist(
    'bannerWishlist' in source ? source.bannerWishlist : undefined
  )
  const data: ProfileBackup['data'] = {
    pulls: readRows(source.pulls, readTimedRow),
    edits: readRows('edits' in source ? source.edits : undefined, readTimedRow),
    evo: readRows('evo' in source ? source.evo : undefined, readEvoRow),
    pearpal: readRows(
      'pearpal' in source ? source.pearpal : undefined,
      readPearpalRow
    ),
    starCrownBox: readRows(
      'starCrownBox' in source ? source.starCrownBox : undefined,
      readBoxRow
    ),
    wardrobe: normalizeWardrobeData(
      'wardrobe' in source ? source.wardrobe : undefined
    ),
    ...(bannerWishlist ? { bannerWishlist } : {}),
    ...(label ? { profile: { label } } : {}),
  }
  const includes: ProfileBackupIncludes = {
    resonance: hasResonanceSyncData(data),
    wardrobe: countWardrobeItems(data.wardrobe) > 0,
    eureka: (data.wardrobe.ownedEurekaColorIds?.length ?? 0) > 0,
    wishlist: bannerWishlist !== undefined,
  }
  if (!Object.values(includes).some(Boolean)) return null

  const exportedAt =
    typeof value.exportedAt === 'string' &&
    !Number.isNaN(Date.parse(value.exportedAt))
      ? value.exportedAt
      : null

  return { data, includes, exportedAt }
}

export const isMetricIncluded = (
  includes: ProfileBackupIncludes,
  metric: ProfileSummaryMetric
) =>
  metric === 'pulls' || metric === 'manual'
    ? includes.resonance
    : includes[metric]

// What the profile holds after a restore. Combine only ever adds. Replace swaps
// each kind of data the backup includes and leaves the rest alone.
export const applyProfileBackup = (
  local: ProfileSyncData,
  { data, includes }: ProfileBackup,
  mode: RestoreMode
): ProfileSyncData => {
  const replace = mode === 'replace'
  const localWardrobe = normalizeWardrobeData(local.wardrobe)
  const pickIds = (
    included: boolean,
    localIds: number[],
    backupIds: number[]
  ) => {
    if (!included) return localIds
    return replace
      ? backupIds
      : normalizeWardrobeItemIds([...localIds, ...backupIds])
  }

  const resonance =
    includes.resonance && replace
      ? {
          pulls: data.pulls,
          edits: data.edits,
          evo: data.evo,
          pearpal: data.pearpal,
          starCrownBox: data.starCrownBox,
        }
      : {
          pulls: combinePullData(local.pulls, data.pulls),
          edits: mergeEditData(local.edits, data.edits),
          evo: mergeEvoData(local.evo, data.evo),
          pearpal: mergePearpalData(local.pearpal, data.pearpal),
          starCrownBox: mergeStarCrownBoxData(
            local.starCrownBox,
            data.starCrownBox
          ),
        }

  const localWishes = local.bannerWishlist
  const bannerWishlist =
    data.bannerWishlist && localWishes && !replace
      ? normalizeBannerWishlist({
          version: 1,
          entries: [...localWishes.entries, ...data.bannerWishlist.entries],
        })
      : (data.bannerWishlist ?? localWishes)

  return {
    ...resonance,
    wardrobe: {
      ...localWardrobe,
      ownedItemIds: pickIds(
        includes.wardrobe,
        localWardrobe.ownedItemIds,
        data.wardrobe.ownedItemIds
      ),
      ownedMakeupIds: pickIds(
        includes.wardrobe,
        localWardrobe.ownedMakeupIds,
        data.wardrobe.ownedMakeupIds
      ),
      ownedMomoIds: pickIds(
        includes.wardrobe,
        localWardrobe.ownedMomoIds,
        data.wardrobe.ownedMomoIds
      ),
      ownedPropIds: pickIds(
        includes.wardrobe,
        localWardrobe.ownedPropIds,
        data.wardrobe.ownedPropIds
      ),
      ownedEurekaColorIds: pickIds(
        includes.eureka,
        localWardrobe.ownedEurekaColorIds ?? [],
        data.wardrobe.ownedEurekaColorIds ?? []
      ),
      updatedAt: new Date().toISOString(),
    },
    ...(bannerWishlist ? { bannerWishlist } : {}),
  }
}

export const createProfileBackupFile = (data: ProfileSyncData) => ({
  formatVersion: PROFILE_BACKUP_VERSION,
  exportedAt: new Date().toISOString(),
  ...data,
})

export const getProfileBackupFileName = (label: string) => {
  const name = label.replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^[-.]+|-+$/g, '')
  const date = new Date().toISOString().slice(0, 10)
  return `gongeous-backup-${name || 'profile'}-${date}.json`
}

// Older files hold no date inside. Their name has the day they were saved; the
// file's own time adds the hour, unless a later copy or edit changed it.
export const getBackupSavedAt = (
  backup: ProfileBackup,
  file: Pick<File, 'name' | 'lastModified'>
): { value: string; dateOnly: boolean } => {
  if (backup.exportedAt) return { value: backup.exportedAt, dateOnly: false }

  const modifiedAt = new Date(file.lastModified).toISOString()
  const day = /\d{4}-\d{2}-\d{2}/.exec(file.name)?.[0]
  if (!day || Number.isNaN(Date.parse(day)) || modifiedAt.startsWith(day)) {
    return { value: modifiedAt, dateOnly: false }
  }
  // Without a zone this is local midnight, so the day never shifts
  return { value: `${day}T00:00:00`, dateOnly: true }
}
