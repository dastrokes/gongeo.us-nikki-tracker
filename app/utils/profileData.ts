export interface ProfileSyncData {
  pulls: Record<number, PullRecord[]>
  edits: Record<number, EditRecord[]>
  evo: Record<number, EvoRecord[]>
  pearpal: Record<number, PearpalTrackerItem[]>
  // Missing from backups made before Star Crown box support
  starCrownBox?: Record<number, StarCrownBoxReward[]>
  wardrobe?: WardrobeData
  bannerWishlist?: BannerWishlistData
  profile?: {
    label: string
  }
}

export interface ProfileDataSummary {
  pulls: number
  wardrobe: number
  eureka: number
  hasData: boolean
}

export const PROFILE_SUMMARY_METRICS = ['pulls', 'wardrobe', 'eureka'] as const
export type ProfileSummaryMetric = (typeof PROFILE_SUMMARY_METRICS)[number]

export const EMPTY_PROFILE_SUMMARY: ProfileDataSummary = {
  pulls: 0,
  wardrobe: 0,
  eureka: 0,
  hasData: false,
}

// Pulls can come from the game import (one record per pull) or from a
// Whim-Log import (pool_cnt is the pull number). Count each banner the way
// the tracker's auto mode does: whichever source has more pulls.
const countPulls = (data: ProfileSyncData) => {
  const bannerIds = new Set([
    ...Object.keys(data.pulls ?? {}),
    ...Object.keys(data.pearpal ?? {}),
  ])
  let total = 0
  bannerIds.forEach((id) => {
    const gamePulls = data.pulls?.[Number(id)]?.length ?? 0
    const pearpalPulls = (data.pearpal?.[Number(id)] ?? []).reduce(
      (max, item) => Math.max(max, (item.pool_cnt ?? 0) + 1),
      0
    )
    total += Math.max(gamePulls, pearpalPulls)
  })
  return total
}

const hasKeys = (records: Record<number, unknown> | undefined) =>
  Object.keys(records ?? {}).length > 0

export const hasResonanceSyncData = (data: ProfileSyncData): boolean =>
  hasKeys(data.pulls) ||
  hasKeys(data.edits) ||
  hasKeys(data.evo) ||
  hasKeys(data.pearpal) ||
  hasKeys(data.starCrownBox)

export const countWardrobeItems = (wardrobe: WardrobeData | undefined) =>
  wardrobe
    ? (wardrobe.ownedItemIds?.length ?? 0) +
      (wardrobe.ownedMakeupIds?.length ?? 0) +
      (wardrobe.ownedMomoIds?.length ?? 0) +
      (wardrobe.ownedPropIds?.length ?? 0)
    : 0

export const hasWardrobeSyncData = (wardrobe: WardrobeData | undefined) =>
  countWardrobeItems(wardrobe) > 0 ||
  (wardrobe?.ownedEurekaColorIds?.length ?? 0) > 0

export const hasProfileSyncData = (data: ProfileSyncData): boolean =>
  hasResonanceSyncData(data) ||
  hasWardrobeSyncData(data.wardrobe) ||
  data.bannerWishlist !== undefined

export const summarizeProfileSyncData = (
  data: ProfileSyncData | null | undefined
): ProfileDataSummary => {
  if (!data) return { ...EMPTY_PROFILE_SUMMARY }
  return {
    pulls: countPulls(data),
    wardrobe: countWardrobeItems(data.wardrobe),
    eureka: data.wardrobe?.ownedEurekaColorIds?.length ?? 0,
    hasData: hasProfileSyncData(data),
  }
}

// Metrics where the local copy holds fewer entries than the cloud copy, so an
// upload would drop data that only exists in the cloud.
export const getShrinkingMetrics = (
  local: ProfileDataSummary,
  cloud: ProfileDataSummary | null
): ProfileSummaryMetric[] =>
  cloud
    ? PROFILE_SUMMARY_METRICS.filter((metric) => local[metric] < cloud[metric])
    : []
