import type { TreeSelectOption } from 'naive-ui'

export type OutfitAbility = {
  effectId: number
  groupId: number
  category: AbilityCategory
}

export const getAbilityCategoryLabelKey = (category: AbilityCategory) =>
  `compendium.ability_category.${category}`

export const buildOutfitAbilityIndex = (
  catalog: AbilityCatalog | null | undefined
) => {
  const abilitiesByOutfitId = new Map<number, OutfitAbility[]>()

  for (const group of catalog?.groups ?? []) {
    for (const effect of group.effects) {
      for (const outfitId of effect.outfitIds) {
        const abilities = abilitiesByOutfitId.get(outfitId) ?? []
        abilities.push({
          effectId: effect.id,
          groupId: group.id,
          category: group.category,
        })
        abilitiesByOutfitId.set(outfitId, abilities)
      }
    }
  }

  return abilitiesByOutfitId
}

// Matches every outfit that has an ability. Not "all", which listing cache keys
// use for no filter.
const ANY_ABILITY = 'any'

// A filter value is "any", a category key or an ability type id.
export const matchesAbilityFilter = (
  abilities: readonly OutfitAbility[] | undefined,
  value: string
) =>
  (abilities ?? []).some(
    (ability) =>
      value === ANY_ABILITY ||
      ability.category === value ||
      String(ability.groupId) === value
  )

const ABILITY_CATEGORIES: readonly string[] = [
  'travel',
  'gathering',
  'interaction',
  'combat',
  'instrument',
  'whimsicality',
  'spectacle',
  'home',
] satisfies AbilityCategory[]

// Every ability type has a name, so an id without one is unknown. Names are
// available on the server, unlike the ability data.
export const resolveAbilityFilterValue = (
  value: string | null | undefined,
  te: (key: string) => boolean
) =>
  value &&
  (value === ANY_ABILITY ||
    ABILITY_CATEGORIES.includes(value) ||
    (/^\d+$/.test(value) && te(`abilityGroup.${value}.name`)))
    ? value
    : null

export const getAbilityFilterLabelKey = (value: string) => {
  if (value === ANY_ABILITY) return 'compendium.all_ability_outfits'
  return ABILITY_CATEGORIES.includes(value)
    ? getAbilityCategoryLabelKey(value as AbilityCategory)
    : `abilityGroup.${value}.name`
}

// All ability outfits first, then categories in the order the data lists them.
// A category holding a single ability type is shown as one entry. Entries
// matching none of `facetEntries` are marked unavailable.
export const buildAbilityTreeOptions = ({
  index,
  facetEntries,
  t,
}: {
  index: CatalogLocalIndex | null | undefined
  facetEntries: ReadonlyArray<{ id: number }> | null
  t: (key: string) => string
}): TreeSelectOption[] => {
  const groups = index?.abilities?.groups ?? []
  const toOption = (value: string): TreeSelectOption => ({
    key: value,
    value,
    label: t(getAbilityFilterLabelKey(value)),
    unavailable:
      !!facetEntries &&
      !facetEntries.some((entry) =>
        matchesAbilityFilter(index?.abilitiesByOutfitId.get(entry.id), value)
      ),
  })

  if (!groups.length) return []

  const categories = [...new Set(groups.map((group) => group.category))]
  const categoryOptions = categories.map((category) => {
    const children = groups
      .filter((group) => group.category === category)
      .map((group) => toOption(String(group.id)))
    return {
      ...toOption(category),
      ...(children.length > 1 && { children }),
    }
  })

  return [toOption(ANY_ABILITY), ...categoryOptions]
}
