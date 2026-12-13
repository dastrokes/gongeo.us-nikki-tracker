/**
 * Lets a detail page step through the list it was opened from.
 *
 * When a listing page navigates to one of its entries it records the list's
 * URL and the ordered ids of every entry matching its filters. Detail pages
 * read that record to offer previous / next and a way back to the same list.
 * The record lives in memory only, so a detail page opened directly (or after
 * a reload) simply shows no browse controls.
 */

export type CompendiumBrowseEntity =
  'item' | 'outfit' | 'makeup' | 'momo' | 'prop'

type CompendiumBrowseContext = {
  /** Identifies one opening of the list, to drop late results. */
  token: number
  entity: CompendiumBrowseEntity
  listPath: string
  ids: number[]
  /** False while only the current page's ids are known. */
  complete: boolean
}

let browseToken = 0

const useCompendiumBrowseState = () =>
  useState<CompendiumBrowseContext | null>(
    'compendium-browse-context',
    () => null
  )

// Must match the links each listing page renders for its cards.
export const getCompendiumBrowseDetailPath = (
  entity: CompendiumBrowseEntity,
  id: number
) =>
  entity === 'item'
    ? getItemEntityDetailPath(id)
    : getEntityDetailPath(entity, id)

// The items list links makeup pieces to makeup pages, and the makeups list
// holds item ids, so those two lists can lead to either detail page.
const canBrowseFrom = (
  listEntity: CompendiumBrowseEntity,
  detailEntity: CompendiumBrowseEntity
) =>
  listEntity === detailEntity ||
  ((listEntity === 'item' || listEntity === 'makeup') &&
    (detailEntity === 'item' || detailEntity === 'makeup'))

/** Call from a listing page to record its list when an entry is opened. */
export const useCompendiumBrowseSource = ({
  entity,
  pageIds,
  fetchIds,
}: {
  entity: CompendiumBrowseEntity
  pageIds: () => readonly number[]
  fetchIds: () => Promise<{ ids: readonly number[] }>
}) => {
  const context = useCompendiumBrowseState()
  const localePath = useLocalePath()

  onBeforeRouteLeave((to, from) => {
    const ids = [...pageIds()]
    const opensEntry = ids.some(
      (id) => localePath(getCompendiumBrowseDetailPath(entity, id)) === to.path
    )
    if (!opensEntry) return

    const record: CompendiumBrowseContext = {
      token: ++browseToken,
      entity,
      listPath: from.fullPath,
      ids,
      complete: false,
    }
    context.value = record

    // The page's own ids are enough to start; swap in the full list once the
    // listing has worked it out, unless another list has been opened since.
    fetchIds()
      .then((result) => {
        // useState hands back a reactive copy, so compare tokens, not objects.
        if (context.value?.token !== record.token) return
        context.value = { ...record, ids: [...result.ids], complete: true }
      })
      .catch(() => {})
  })
}

/** Call from a detail page to get previous / next and back-to-list. */
export const useCompendiumBrowse = (
  entity: CompendiumBrowseEntity,
  id: Readonly<Ref<number | null | undefined>>
) => {
  const context = useCompendiumBrowseState()
  const router = useRouter()
  const localePath = useLocalePath()

  const index = computed(() => {
    const current = context.value
    if (!current || id.value == null) return -1
    if (!canBrowseFrom(current.entity, entity)) return -1
    return current.ids.indexOf(id.value)
  })

  const active = computed(() => index.value >= 0)
  const total = computed(() =>
    context.value?.complete ? context.value.ids.length : null
  )
  const position = computed(() => index.value + 1)

  const idAt = (offset: number) => {
    const current = context.value
    if (!current || index.value < 0) return null
    return current.ids[index.value + offset] ?? null
  }
  const previousId = computed(() => idAt(-1))
  const nextId = computed(() => idAt(1))

  // Stepping replaces the history entry, so the browser's back button still
  // returns straight to the list.
  const goTo = (targetId: number | null) => {
    const current = context.value
    if (!current || targetId == null) return
    void router.replace(
      localePath(getCompendiumBrowseDetailPath(current.entity, targetId))
    )
  }
  const goPrevious = () => goTo(previousId.value)
  const goNext = () => goTo(nextId.value)

  const backToList = () => {
    const current = context.value
    if (!current) return
    if (import.meta.client && window.history.state?.back === current.listPath) {
      router.back()
      return
    }
    void navigateTo(current.listPath)
  }

  return {
    active,
    position,
    total,
    previousId,
    nextId,
    goPrevious,
    goNext,
    backToList,
  }
}
