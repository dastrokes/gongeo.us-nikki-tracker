import { getOutfitSearchAliases as getOutfitAliases } from '~~/data/aliases'

const CHINESE_CHAR_REGEX = /[\u4e00-\u9fff]/
const DEFAULT_SEARCH_KEYS = ['name', 'searchAliases', 'searchAbilityAliases']
const CHINESE_SEARCH_KEYS = [
  'name',
  'searchAliases',
  'searchAbilityAliases',
  'pinyin',
  'pinyinInitials',
]
const DEFAULT_SEARCH_THRESHOLD = 0.2
const PINYIN_SEARCH_THRESHOLD = 0

type PinyinFunction = (typeof import('pinyin-pro'))['pinyin']

export type SearchPinyinMeta = {
  pinyin?: string[]
  pinyinInitials?: string[]
}

const toUniqueValues = (values: string[]): string[] =>
  Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)))

const ABILITY_NAME_SEPARATOR = /\s*[:：·・]\s*/

// Players call an outfit by its ability plus 套, such as 漂浮套.
const getAbilityNicknames = (name: string, locale: string) =>
  locale === 'zh' ? [`${name}套`] : []

/**
 * Search names for abilities, from the game data and its localized names.
 * `types` holds the ability types shared by several base outfits.
 */
const buildAbilitySearchNames = (
  catalog: AbilityCatalog | null | undefined,
  translate: (key: string) => string,
  locale: string
) => {
  const groups = catalog?.groups ?? []
  const getNameParts = (effectId: number) =>
    translate(`ability.${effectId}.name`).split(ABILITY_NAME_SEPARATOR)

  // A name part many abilities share, such as "Default", identifies none.
  const partCounts = new Map<string, number>()
  for (const { id } of groups.flatMap((group) => group.effects)) {
    for (const part of new Set(getNameParts(id))) {
      partCounts.set(part, (partCounts.get(part) ?? 0) + 1)
    }
  }

  const byOutfitId = new Map<number, string[]>()
  const types: Array<{ id: number; name: string; aliases: string[] }> = []

  for (const group of groups) {
    const name = translate(`abilityGroup.${group.id}.name`)
    const aliases = getAbilityNicknames(name, locale)
    const baseOutfitIds = new Set<number>()

    for (const effect of group.effects) {
      const names = [
        // Too many outfits share this type for its name to find one.
        ...(group.category === 'whimsicality' ? [] : [name, ...aliases]),
        ...getNameParts(effect.id).filter(
          (part) => (partCounts.get(part) ?? 0) < 3
        ),
      ]
      for (const outfitId of effect.outfitIds) {
        if (getOutfitVariantType(String(outfitId)) !== 'base') continue
        baseOutfitIds.add(outfitId)
        byOutfitId.set(
          outfitId,
          toUniqueValues([...(byOutfitId.get(outfitId) ?? []), ...names])
        )
      }
    }

    if (baseOutfitIds.size > 1) types.push({ id: group.id, name, aliases })
  }

  return { byOutfitId, types }
}

export const useSearchFields = (isChineseLocale: () => boolean) => {
  const pinyinFunction = shallowRef<PinyinFunction | null>(null)
  let pinyinLoadPromise: Promise<void> | null = null

  const ensurePinyinLoaded = async () => {
    if (import.meta.server || !isChineseLocale() || pinyinFunction.value) {
      return
    }

    if (!pinyinLoadPromise) {
      pinyinLoadPromise = import('pinyin-pro')
        .then(({ pinyin }) => {
          pinyinFunction.value = pinyin
        })
        .finally(() => {
          pinyinLoadPromise = null
        })
    }

    await pinyinLoadPromise
  }

  const getChineseSearchMeta = (
    values: string | readonly string[]
  ): SearchPinyinMeta => {
    if (!isChineseLocale()) {
      return {}
    }

    const pinyin = pinyinFunction.value
    if (!pinyin) {
      return {}
    }

    const pinyinCandidates: string[] = []
    const initialsCandidates: string[] = []
    const normalizedValues = (Array.isArray(values) ? values : [values])
      .map((value) => value.trim())
      .filter((value) => value.length > 0 && CHINESE_CHAR_REGEX.test(value))

    for (const value of normalizedValues) {
      const syllables = pinyin(value, {
        toneType: 'none',
        type: 'array',
        nonZh: 'removed',
      }) as string[]

      if (syllables.length === 0) {
        continue
      }

      pinyinCandidates.push(syllables.join(' '), syllables.join(''))

      const initialsArray = pinyin(value, {
        pattern: 'first',
        type: 'array',
        toneType: 'none',
        nonZh: 'removed',
      }) as string[]

      initialsCandidates.push(initialsArray.join(' '), initialsArray.join(''))
    }

    const uniquePinyinCandidates = toUniqueValues(pinyinCandidates)
    const uniqueInitialsCandidates = toUniqueValues(initialsCandidates)

    return {
      ...(uniquePinyinCandidates.length > 0
        ? { pinyin: uniquePinyinCandidates }
        : {}),
      ...(uniqueInitialsCandidates.length > 0
        ? { pinyinInitials: uniqueInitialsCandidates }
        : {}),
    }
  }

  const getSearchKeys = (): string[] => [
    ...(isChineseLocale() ? CHINESE_SEARCH_KEYS : DEFAULT_SEARCH_KEYS),
  ]
  const getSearchThreshold = () =>
    isChineseLocale() ? PINYIN_SEARCH_THRESHOLD : DEFAULT_SEARCH_THRESHOLD

  return {
    ensurePinyinLoaded,
    getChineseSearchMeta,
    buildAbilitySearchNames,
    getOutfitSearchAliases: getOutfitAliases,
    getSearchKeys,
    getSearchThreshold,
  }
}
