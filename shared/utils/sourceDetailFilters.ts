import { BANNER_DATA } from '../../data/banners'
import OUTFIT_DATA from '../../data/outfits'
import { getBaseOutfitId } from './variants'

export type SourceDetailEntity = 'item' | 'outfit' | 'makeup' | 'momo' | 'prop'

export type SourceDetailDefinition = {
  key: string
  labelKey: string
  source: string
  entities: readonly SourceDetailEntity[]
}

export type SourceTreeFilterOption = {
  key: string
  label: string
  value: string
  children?: SourceTreeFilterOption[]
}

export const LIMITED_BANNER_SOURCE_KEY = 'limited'

const SOURCE_TREE_VALUE_SEPARATOR = ':'

export const LIMITED_BANNER_SOURCE_DETAILS: readonly SourceDetailDefinition[] =
  [
    {
      key: '5star',
      labelKey: 'global.charts.five_star_banners',
      source: LIMITED_BANNER_SOURCE_KEY,
      entities: ['item', 'outfit'],
    },
    {
      key: '4star-accompanying',
      labelKey: 'tracker.banner.settings.show_4star',
      source: LIMITED_BANNER_SOURCE_KEY,
      entities: ['item', 'outfit'],
    },
    {
      key: '4star',
      labelKey: 'global.charts.four_star_banners',
      source: LIMITED_BANNER_SOURCE_KEY,
      entities: ['item', 'outfit'],
    },
    {
      key: 'deep-echo',
      labelKey: 'banner.deep_echoes',
      source: LIMITED_BANNER_SOURCE_KEY,
      entities: ['item'],
    },
  ] as const

const ALL_ENTITIES = ['item', 'outfit', 'makeup'] as const
const ITEM_ENTITIES = ['item', 'makeup'] as const
// Momo cloaks and props share only the sub-categories they have members in.
const STORE_ENTITIES = [...ALL_ENTITIES, 'momo', 'prop'] as const
const MOMO_ENTITIES = [...ALL_ENTITIES, 'momo'] as const

const subgroup = (
  source: string,
  key: string,
  labelKey: string,
  entities: readonly SourceDetailEntity[] = ALL_ENTITIES
): SourceDetailDefinition => ({ key, labelKey, source, entities })

/**
 * Sub-categories of other source groups. Their members come from the
 * generated sourceGroups catalog file, registered with setSourceGroupMembers.
 */
export const SOURCE_GROUP_DETAILS: readonly SourceDetailDefinition[] = [
  subgroup('pear', 'store', 'source.label.store.name', STORE_ENTITIES),
  subgroup('pear', 'topup', 'compendium.source_sub.topup', STORE_ENTITIES),
  subgroup('pear', 'packs', 'compendium.source_sub.packs', STORE_ENTITIES),
  // The game's quest log tabs: Main, Exclusive, World and Random Quest.
  subgroup(
    'quest',
    'main',
    'compendium.source_detail.quest_main',
    MOMO_ENTITIES
  ),
  subgroup(
    'quest',
    'exclusive',
    'compendium.source_detail.quest_exclusive',
    MOMO_ENTITIES
  ),
  subgroup('quest', 'world', 'compendium.source_detail.quest_world'),
  subgroup(
    'quest',
    'random',
    'compendium.source_detail.quest_random',
    MOMO_ENTITIES
  ),
  // Momo cloaks from Crystals of Blessing are listed under Quest.
  subgroup('quest', 'crystals', 'obtain.20009.name', ['momo']),
  subgroup('chest', 'chests', 'obtain.10005.name'),
  subgroup('chest', 'crystals', 'obtain.20009.name', ITEM_ENTITIES),
  subgroup('chest', 'reputation', 'compendium.source_sub.reputation'),
  subgroup(
    'chest',
    'fishing',
    'compendium.source_detail.momo_fishing',
    ITEM_ENTITIES
  ),
  subgroup(
    'chest',
    'minigames',
    'compendium.source_sub.minigames',
    ITEM_ENTITIES
  ),
  subgroup('chest', 'anomaly', 'compendium.source_sub.anomaly', ITEM_ENTITIES),
  subgroup(
    'management',
    'building',
    'compendium.source_sub.buildings',
    ITEM_ENTITIES
  ),
  subgroup(
    'management',
    'tailoring',
    'source.label.boutique.name',
    ITEM_ENTITIES
  ),
  subgroup(
    'management',
    'behemoth',
    'source.label.behemoth.name',
    ITEM_ENTITIES
  ),
]

const SOURCE_DETAILS: readonly SourceDetailDefinition[] = [
  ...LIMITED_BANNER_SOURCE_DETAILS,
  ...SOURCE_GROUP_DETAILS,
]

const getSourceTreeDetailValue = (source: string, detail: string) =>
  `${source}${SOURCE_TREE_VALUE_SEPARATOR}${detail}`

const SOURCE_DETAIL_BY_VALUE: Map<string, SourceDetailDefinition> = new Map(
  SOURCE_DETAILS.map((detail) => [
    getSourceTreeDetailValue(detail.source, detail.key),
    detail,
  ])
)

let sourceGroupMembers: ReadonlyMap<string, ReadonlySet<number>> | null = null

/** Registers sub-category members, keyed "source:detail". */
export const setSourceGroupMembers = (
  subgroups: Record<string, readonly number[]>
) => {
  sourceGroupMembers = new Map(
    Object.entries(subgroups).map(([key, ids]) => [key, new Set(ids)])
  )
}

// Groups whose detail pages name the sub-category instead of the compendium
// theme, so the tag reads like the filter (Main Quest, World Quest).
const TAGGED_SUBGROUP_SOURCES = new Set(['quest'])

/** Whether a group's source tag names its sub-category. */
export const isTaggedSourceGroup = (source: string | null | undefined) =>
  !!source && TAGGED_SUBGROUP_SOURCES.has(source)

/**
 * The one sub-category an item, outfit or makeup is in, for its source tag.
 * Null until the sub-category catalog is loaded, or when there are several.
 */
export const resolveTaggedSourceDetail = (
  source: string | null | undefined,
  id: number | null | undefined,
  entity: SourceDetailEntity
): SourceDetailDefinition | null => {
  if (!source || id == null || !TAGGED_SUBGROUP_SOURCES.has(source)) {
    return null
  }
  const members = sourceGroupMembers
  if (!members) return null
  const matches = SOURCE_GROUP_DETAILS.filter(
    (detail) =>
      detail.source === source &&
      detail.entities.includes(entity) &&
      members.get(getSourceTreeDetailValue(source, detail.key))?.has(id)
  )
  return matches.length === 1 ? matches[0]! : null
}

export const isSourceGroupDetail = (
  source: string | null | undefined,
  detail: string | null | undefined
) =>
  !!source &&
  !!detail &&
  source !== LIMITED_BANNER_SOURCE_KEY &&
  SOURCE_DETAIL_BY_VALUE.has(getSourceTreeDetailValue(source, detail))

export const parseSourceTreeFilterValue = (
  value: string | null | undefined,
  entity: SourceDetailEntity
) => {
  if (!value) {
    return {
      source: null,
      sourceDetail: null,
    }
  }

  const [source, sourceDetail] = value.split(SOURCE_TREE_VALUE_SEPARATOR)
  if (!sourceDetail) {
    return {
      source,
      sourceDetail: null,
    }
  }

  return {
    source,
    sourceDetail: resolveSourceDetailFilterValue(sourceDetail, source, entity),
  }
}

export const getSourceTreeFilterValue = (
  source: string | null,
  sourceDetail: string | null,
  entity: SourceDetailEntity
) => {
  if (!source) return null

  const resolvedDetail = resolveSourceDetailFilterValue(
    sourceDetail,
    source,
    entity
  )

  return resolvedDetail
    ? getSourceTreeDetailValue(source, resolvedDetail)
    : source
}

export const resolveSourceDetailFilterValue = (
  value: string | null | undefined,
  source: string | null | undefined,
  entity: SourceDetailEntity
) => {
  if (!value || !source) return null

  const detail = SOURCE_DETAIL_BY_VALUE.get(
    getSourceTreeDetailValue(source, value)
  )
  if (!detail || !detail.entities.includes(entity)) {
    return null
  }

  return detail.key
}

export const getSourceDetails = (
  entity: SourceDetailEntity,
  { limitedOnly = false }: { limitedOnly?: boolean } = {}
) =>
  (limitedOnly ? LIMITED_BANNER_SOURCE_DETAILS : SOURCE_DETAILS).filter(
    (detail) => detail.entities.includes(entity)
  )

export const getLimitedBannerSourceDetailOutfitIds = (
  detail: string | null | undefined
) => {
  if (detail === '5star') return limitedFiveStarOutfitIds
  if (detail === '4star-accompanying') {
    return limitedAccompanyingFourStarOutfitIds
  }
  if (detail === '4star') {
    return limitedStandaloneFourStarOutfitIds
  }

  return null
}

/**
 * Display order of source groups, the same in every language: groups with
 * sub-categories come first, then the rest, most used first.
 */
const SOURCE_GROUP_ORDER = [
  LIMITED_BANNER_SOURCE_KEY,
  'pear',
  'quest',
  'chest',
  'management',
  'permanent',
  'journey',
  'course',
  'event',
  'heart',
  'miracle',
  'merchant',
  'styling',
  'starlit',
  'treasured',
  'cadenceborn',
  'surprise',
  'miracrown',
  'home',
]

const getSourceGroupRank = (source: string) => {
  const index = SOURCE_GROUP_ORDER.indexOf(source)
  return index === -1 ? SOURCE_GROUP_ORDER.length : index
}

export const createSourceTreeFilterOptions = (
  sourceOptions: readonly { label: string; value: string }[],
  translate: (key: string) => string,
  entity: SourceDetailEntity,
  options: { limitedOnly?: boolean } = {}
): SourceTreeFilterOption[] =>
  sourceOptions
    .map((option): SourceTreeFilterOption => {
      const baseOption = {
        ...option,
        key: option.value,
      }

      const children = getSourceDetails(entity, options)
        .filter((detail) => detail.source === option.value)
        .map((detail) => ({
          key: getSourceTreeDetailValue(option.value, detail.key),
          label: translate(detail.labelKey),
          value: getSourceTreeDetailValue(option.value, detail.key),
        }))

      return children.length > 0
        ? {
            ...baseOption,
            children,
          }
        : baseOption
    })
    .sort(
      (left, right) =>
        Number(!left.children) - Number(!right.children) ||
        getSourceGroupRank(left.value) - getSourceGroupRank(right.value)
    )

const limitedFiveStarOutfitIds = new Set<number>()
const limitedAccompanyingFourStarOutfitIds = new Set<number>()
const limitedStandaloneFourStarOutfitIds = new Set<number>()
const limitedFiveStarItemIds = new Set<number>()
const limitedAccompanyingFourStarItemIds = new Set<number>()
const limitedStandaloneFourStarItemIds = new Set<number>()
const deepEchoRewardIds = new Set<number>()

const addOutfitItemsToSet = (outfitId: number, itemIds: Set<number>) => {
  const outfit = OUTFIT_DATA[String(outfitId) as keyof typeof OUTFIT_DATA]
  outfit?.items.forEach((itemId: string) => {
    itemIds.add(Number(itemId))
  })
}

Object.values(BANNER_DATA).forEach((banner) => {
  if (banner.bannerType === 1) return

  if (banner.bannerType === 2) {
    banner.outfit5StarId.forEach((id: string) => {
      const outfitId = Number(id)
      limitedFiveStarOutfitIds.add(outfitId)
      addOutfitItemsToSet(outfitId, limitedFiveStarItemIds)
    })
    banner.outfit4StarId.forEach((id: string) => {
      const outfitId = Number(id)
      limitedAccompanyingFourStarOutfitIds.add(outfitId)
      addOutfitItemsToSet(outfitId, limitedAccompanyingFourStarItemIds)
    })
    return
  }

  banner.outfit4StarId.forEach((id: string) => {
    const outfitId = Number(id)
    limitedStandaloneFourStarOutfitIds.add(outfitId)
    addOutfitItemsToSet(outfitId, limitedStandaloneFourStarItemIds)
  })
  banner.rewardIds?.forEach((id: string) => deepEchoRewardIds.add(Number(id)))
})

const hasItemInSet = (itemIds: ReadonlySet<number>, itemId: number) =>
  itemIds.has(itemId)

const hasOutfitInSet = (outfitIds: ReadonlySet<number>, outfitId: number) =>
  outfitIds.has(outfitId) ||
  outfitIds.has(Number(getBaseOutfitId(String(outfitId))))

export const matchesSourceDetailFilter = (
  entry: { id: number },
  filters: Record<string, unknown>,
  entity: SourceDetailEntity
) => {
  const source =
    typeof filters.source === 'string' && filters.source ? filters.source : null
  const sourceDetail =
    typeof filters.sourceDetail === 'string' && filters.sourceDetail
      ? filters.sourceDetail
      : null
  const detail = resolveSourceDetailFilterValue(sourceDetail, source, entity)
  if (!detail) return true

  if (source !== LIMITED_BANNER_SOURCE_KEY) {
    const members = sourceGroupMembers?.get(
      getSourceTreeDetailValue(source ?? '', detail)
    )
    if (!members) return false
    return entity === 'outfit'
      ? hasOutfitInSet(members, entry.id)
      : members.has(entry.id)
  }

  if (detail === '5star') {
    return entity === 'item'
      ? hasItemInSet(limitedFiveStarItemIds, entry.id)
      : hasOutfitInSet(limitedFiveStarOutfitIds, entry.id)
  }
  if (detail === '4star-accompanying') {
    return entity === 'item'
      ? hasItemInSet(limitedAccompanyingFourStarItemIds, entry.id)
      : hasOutfitInSet(limitedAccompanyingFourStarOutfitIds, entry.id)
  }
  if (detail === '4star') {
    return entity === 'item'
      ? hasItemInSet(limitedStandaloneFourStarItemIds, entry.id)
      : hasOutfitInSet(limitedStandaloneFourStarOutfitIds, entry.id)
  }

  return entity === 'item' && hasItemInSet(deepEchoRewardIds, entry.id)
}
