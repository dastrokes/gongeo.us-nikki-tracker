import type {
  ItemSourceCatalog,
  ItemSourceCost,
  ItemSourceDetail,
  ItemSourceLocation,
} from '~~/shared/types/itemSources'

export type ItemSourceLine = {
  key: string
  text: string
  /** Detail page of the item or outfit the line refers to. */
  to?: string
  linkText?: string
  /** Opens this place on the map instead. */
  location?: ItemSourceLocation
}

type StoreDetail = Extract<ItemSourceDetail, { k: 'mall' }>
/** A detail as shown: a regular price carries its discounts along. */
type DisplayDetail =
  | Exclude<ItemSourceDetail, { k: 'mall' }>
  | (StoreDetail & { deals?: StoreDetail[] })

/**
 * Puts discounts (such as Value Picks) into the tag of the regular price, so
 * one tag says both prices.
 */
const combineStorePrices = (
  details: readonly ItemSourceDetail[]
): DisplayDetail[] => {
  const deals = details.filter(
    (detail): detail is StoreDetail =>
      detail.k === 'mall' && detail.sale != null
  )
  const regular = details.find(
    (detail) => detail.k === 'mall' && detail.sale == null && !detail.after
  )
  if (!deals.length || !regular) return [...details]
  return details
    .filter((detail) => !deals.includes(detail as StoreDetail))
    .map((detail) =>
      detail === regular ? { ...(detail as StoreDetail), deals } : detail
    )
}

const itemSourceCatalog = shallowRef<ItemSourceCatalog | null>(null)
let itemSourceCatalogLoadPromise: Promise<ItemSourceCatalog> | null = null

const isItemSourceCatalog = (value: unknown): value is ItemSourceCatalog => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  return (
    record.schemaVersion === 1 &&
    !!record.items &&
    typeof record.items === 'object' &&
    !Array.isArray(record.items)
  )
}

export const useItemSourceDetails = () => {
  const { t, te, locale } = useI18n()

  const load = async () => {
    if (itemSourceCatalog.value) return itemSourceCatalog.value
    if (itemSourceCatalogLoadPromise) return itemSourceCatalogLoadPromise

    itemSourceCatalogLoadPromise = (async () => {
      const manifest = await useCatalogManifest().load()
      const file = manifest.files?.sources
      if (!file?.path) {
        throw new Error('Item source catalog file is unavailable')
      }
      const payload = await $fetch<unknown>(file.path)
      if (!isItemSourceCatalog(payload)) {
        throw new Error('Item source catalog payload is malformed')
      }
      itemSourceCatalog.value = payload
      return payload
    })()

    try {
      return await itemSourceCatalogLoadPromise
    } finally {
      itemSourceCatalogLoadPromise = null
    }
  }

  const sourceName = (kind: string, id: number | string) => {
    const key = `source.${kind}.${id}.name`
    return te(key) ? t(key) : null
  }
  const detailKey = (key: string, params?: Record<string, unknown>) =>
    t(`compendium.source_detail.${key}`, params ?? {})
  const formatNumber = (value: number) =>
    new Intl.NumberFormat(locale.value).format(value)
  const formatCost = (cost: ItemSourceCost[]) =>
    cost
      .map(([currencyId, amount]) =>
        [formatNumber(amount), sourceName('item', currencyId)]
          .filter(Boolean)
          .join(' ')
      )
      .join(' + ')
  // Prices in one currency read as "300 / 60 Stellarite".
  const formatPrices = (prices: readonly StoreDetail[]) => {
    const [first] = prices
    if (!first) return ''
    const currency = first.cost[0]?.[0]
    const single = prices.every(
      ({ cost }) => cost.length === 1 && cost[0]?.[0] === currency
    )
    if (!single || currency === undefined)
      return prices.map(({ cost }) => formatCost(cost)).join(' / ')
    return [
      prices.map(({ cost }) => formatNumber(cost[0]![1])).join(' / '),
      sourceName('item', currency),
    ]
      .filter(Boolean)
      .join(' ')
  }
  const level = (lv: number) => detailKey('level', { level: lv })
  const join = (...parts: (string | null | undefined)[]) =>
    parts.filter(Boolean).join(' · ')

  const getLocation = (detail: DisplayDetail) =>
    itemSourceCatalog.value?.locations?.[
      'id' in detail ? `${detail.k}:${detail.id}` : detail.k
    ]

  const formatText = (
    detail: DisplayDetail
  ): Omit<ItemSourceLine, 'key'> | null => {
    switch (detail.k) {
      // Store goods show their price only; store names and sale dates add
      // little.
      case 'mall':
        return { text: formatPrices([detail, ...(detail.deals ?? [])]) }
      // Free outfits from the Heartfelt Gifts event.
      case 'gift':
        return te('source.heartfelt.name')
          ? { text: t('source.heartfelt.name') }
          : null
      case 'topup':
        return {
          text: detailKey('topup_points', { points: formatNumber(detail.pts) }),
        }
      // Pack and battle pass names say nothing a player can act on; the
      // source tag already says it is a paid pack.
      case 'pack':
      case 'battlepass':
        return null
      case 'journey':
        return {
          text: join(
            level(detail.lv),
            detailKey('topup_points', { points: formatNumber(detail.pts) })
          ),
        }
      // The source tag already names the quest kind or the styling
      // challenges, so the name only shows as a link to its place.
      case 'quest':
      case 'styling': {
        const name = getLocation(detail) && sourceName(detail.k, detail.id)
        return name ? { text: name } : null
      }
      case 'reputation':
        return {
          text: join(sourceName('reputation', detail.id), level(detail.lv)),
        }
      case 'building':
        return {
          text: join(
            sourceName('building', detail.id),
            detail.lv ? level(detail.lv) : detailKey('building_gift')
          ),
        }
      case 'tailoring':
        return {
          text: join(sourceName('label', 'boutique'), level(detail.lv)),
        }
      case 'babytitan':
        return {
          text: join(
            detailKey('baby_titan'),
            detailKey('affinity_level', { level: detail.lv })
          ),
        }
      case 'fishing':
        return { text: detailKey('momo_fishing') }
      // The item page already links a glow-up to its base item.
      case 'glowup':
        return null
      case 'monster': {
        const monster = sourceName('monster', detail.id)
        return monster ? { text: detailKey('defeat', { monster }) } : null
      }
      case 'evolution':
        return {
          text: detailKey('evolution_of'),
          to: getOutfitDetailPath(detail.outfit),
          linkText: t(`outfit.${detail.outfit}.name`),
        }
      default:
        // The mini-games use the game's own names.
        return { text: sourceName('label', detail.k) ?? detailKey(detail.k) }
    }
  }

  const formatDetail = (detail: DisplayDetail) => {
    const line = formatText(detail)
    const location = getLocation(detail)
    return line && location ? { ...line, location } : line
  }

  // Sources reached by level: one line per source, at one level.
  const levelSourceKey = (detail: ItemSourceDetail) =>
    (detail.k === 'reputation' ||
      detail.k === 'tailoring' ||
      detail.k === 'babytitan' ||
      (detail.k === 'building' && detail.lv)) &&
    typeof detail.lv === 'number'
      ? `${detail.k}:${'id' in detail ? detail.id : ''}`
      : null
  const levelOf = (detail: ItemSourceDetail) =>
    'lv' in detail ? (detail.lv ?? 0) : 0

  // The points a top-up event needs for every piece of an outfit.
  const getOutfitTopUpPoints = (
    eventId: number,
    outfitItemIds: readonly number[]
  ) =>
    Math.max(
      0,
      ...outfitItemIds.flatMap((id) =>
        (itemSourceCatalog.value?.items[String(id)] ?? []).flatMap((detail) =>
          detail.k === 'topup' && detail.id === eventId ? [detail.pts] : []
        )
      )
    )

  /**
   * Display lines for an item's sources, without empty or repeated ones. With
   * its outfit's pieces, a top-up line also gives the full outfit's points.
   */
  const getSourceLines = (
    itemId: number | string,
    outfitItemIds: readonly number[] = []
  ): ItemSourceLine[] => {
    const allDetails = itemSourceCatalog.value?.items[String(itemId)] ?? []
    // A top-up event or Treasured Journey can grant a piece twice: at its own
    // tier, then again in the tier that grants the whole outfit. The piece's
    // own tier is the lowest one.
    const details = allDetails.filter(
      (detail) =>
        !allDetails.some(
          (other) =>
            (detail.k === 'topup' &&
              other.k === 'topup' &&
              other.id === detail.id &&
              other.pts < detail.pts) ||
            (detail.k === 'journey' &&
              other.k === 'journey' &&
              other.pts < detail.pts) ||
            // The lowest level that grants the item.
            (levelSourceKey(detail) !== null &&
              levelSourceKey(other) === levelSourceKey(detail) &&
              levelOf(other) < levelOf(detail))
        )
    )
    const lines = new Map<string, ItemSourceLine>()
    combineStorePrices(details).forEach((detail, index) => {
      const outfitPoints =
        detail.k === 'topup' && outfitItemIds.length > 1
          ? getOutfitTopUpPoints(detail.id, outfitItemIds)
          : 0
      const line =
        detail.k === 'topup' && outfitPoints > detail.pts
          ? {
              text: detailKey('topup_with_outfit', {
                points: formatNumber(detail.pts),
                outfit: formatNumber(outfitPoints),
              }),
            }
          : detail.k === 'topup' && outfitPoints === detail.pts
            ? {
                text: detailKey('topup_full_outfit', {
                  points: formatNumber(detail.pts),
                }),
              }
            : formatDetail(detail)
      if (!line?.text) return
      const key = `${line.text}|${line.to ?? ''}`
      if (!lines.has(key)) lines.set(key, { key: `${index}`, ...line })
    })
    return [...lines.values()]
  }

  /**
   * An outfit's sources, merged from its pieces: one line per top-up event or
   * levelled source at what completes the outfit, and every other distinct
   * line once.
   * Glow-up links to the pieces' base items are left out. A full makeup look
   * merges the same way, with its top-up points not labelled as an outfit's.
   */
  const getOutfitSourceLines = (
    itemIds: readonly number[],
    topUpKey: 'topup_full_outfit' | 'topup_points' = 'topup_full_outfit'
  ) => {
    const merged = new Map<string, ItemSourceDetail>()
    for (const itemId of itemIds) {
      for (const detail of itemSourceCatalog.value?.items[String(itemId)] ??
        []) {
        if (detail.k === 'glowup') continue
        // The Treasured Journey level that completes the outfit.
        if (detail.k === 'journey') {
          const current = merged.get('journey')
          if (!current || (current.k === 'journey' && current.pts < detail.pts))
            merged.set('journey', detail)
          continue
        }
        // The level that completes the outfit.
        const levelKey = levelSourceKey(detail)
        if (levelKey) {
          const current = merged.get(levelKey)
          if (!current || levelOf(current) < levelOf(detail))
            merged.set(levelKey, detail)
          continue
        }
        if (detail.k === 'topup') {
          const key = `topup:${detail.id}`
          const current = merged.get(key)
          if (!current || (current.k === 'topup' && current.pts < detail.pts))
            merged.set(key, detail)
          continue
        }
        merged.set(JSON.stringify(detail), detail)
      }
    }

    const lines = new Map<string, ItemSourceLine>()
    for (const [index, detail] of combineStorePrices([
      ...merged.values(),
    ]).entries()) {
      const mergeKey = String(index)
      const line =
        detail.k === 'topup'
          ? {
              text: detailKey(topUpKey, {
                points: formatNumber(detail.pts),
              }),
            }
          : formatDetail(detail)
      if (!line?.text) continue
      const key = `${line.text}|${line.to ?? ''}`
      if (!lines.has(key)) lines.set(key, { key: mergeKey, ...line })
    }
    return [...lines.values()]
  }

  return {
    catalog: readonly(itemSourceCatalog),
    load,
    getSourceLines,
    getOutfitSourceLines,
  }
}
