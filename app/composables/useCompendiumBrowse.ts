/**
 * Lets a detail page step through the list it was opened from.
 *
 * When a listing page navigates to one of its entries it records the list's
 * URL and the ordered ids of every entry matching its filters. Detail pages
 * read that record to offer previous / next and a way back to the same list.
 * Records are kept per history entry, so going back through several lists finds
 * each of them again.
 * They live in memory only, so a detail page opened directly (or after
 * a reload) simply shows no browse controls.
 */

export type CompendiumBrowseEntity =
  'item' | 'outfit' | 'makeup' | 'momo' | 'prop'

type CompendiumBrowseContext = {
  /** Identifies one opening of the list, to drop late results. */
  token: number
  /** History position of the page the list is on. */
  position: number
  entity: CompendiumBrowseEntity
  listPath: string
  ids: number[]
  /** False while only the current page's ids are known. */
  complete: boolean
  /** Names the list on the way back to it; defaults to a general label. */
  labelKey?: string
  /** Show every entry as a strip; only for lists short enough to show whole. */
  strip: boolean
  /** Where the strip was scrolled to, as each step remounts the detail page. */
  stripScroll: number | null
}

const MAX_BROWSE_CONTEXTS = 10
let browseToken = 0

const getHistoryPosition = (): number =>
  import.meta.client ? (window.history.state?.position ?? 0) : 0

const useCompendiumBrowseState = () =>
  // Most recent first.
  useState<CompendiumBrowseContext[]>('compendium-browse-contexts', () => [])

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
  labelKey,
  strip = false,
}: {
  entity: CompendiumBrowseEntity
  pageIds: () => readonly number[]
  /** Leave out when the page already shows every entry. */
  fetchIds?: () => Promise<{ ids: readonly number[] }>
  labelKey?: string
  strip?: boolean
}) => {
  const contexts = useCompendiumBrowseState()
  const localePath = useLocalePath()

  onBeforeRouteLeave((to, from) => {
    // On browser back / forward the history entry has already changed, and the
    // page being returned to still has its own record.
    if (window.history.state?.current === to.fullPath) return

    const ids = [...pageIds()]
    const opensEntry = ids.some(
      (id) => localePath(getCompendiumBrowseDetailPath(entity, id)) === to.path
    )
    if (!opensEntry) return

    const token = ++browseToken
    const position = getHistoryPosition()
    // Replaces whatever was opened from this history entry or after it, and
    // keeps the lists that led here, so going back finds them again.
    contexts.value = [
      {
        token,
        position,
        entity,
        listPath: from.fullPath,
        ids,
        complete: !fetchIds,
        labelKey,
        strip,
        stripScroll: null,
      },
      ...contexts.value.filter((context) => context.position < position),
    ].slice(0, MAX_BROWSE_CONTEXTS)

    // The page's own ids are enough to start; swap in the full list once the
    // listing has worked it out, unless the record is gone by then.
    fetchIds?.()
      .then((result) => {
        contexts.value = contexts.value.map((context) =>
          context.token === token
            ? { ...context, ids: [...result.ids], complete: true }
            : context
        )
      })
      .catch(() => {})
  })
}

/** Call from a detail page to get previous / next and back-to-list. */
export const useCompendiumBrowse = (
  entity: CompendiumBrowseEntity,
  id: Readonly<Ref<number | null | undefined>>
) => {
  const contexts = useCompendiumBrowseState()
  const pagePosition = getHistoryPosition()
  const router = useRouter()
  const localePath = useLocalePath()

  // The list this page was opened from, or else the latest one before it, which
  // covers links followed from one entry to another.
  const context = computed(() => {
    const holdsPage = (candidate: CompendiumBrowseContext) =>
      id.value != null &&
      canBrowseFrom(candidate.entity, entity) &&
      candidate.ids.includes(id.value)
    const earlier = contexts.value.filter(
      (candidate) => candidate.position < pagePosition
    )
    return (
      earlier.find(
        (candidate) =>
          candidate.position === pagePosition - 1 && holdsPage(candidate)
      ) ??
      earlier.slice(0, 1).find(holdsPage) ??
      null
    )
  })
  const index = computed(() =>
    context.value && id.value != null ? context.value.ids.indexOf(id.value) : -1
  )

  const active = computed(() => index.value >= 0)
  const total = computed(() =>
    context.value?.complete ? context.value.ids.length : null
  )
  const labelKey = computed(
    () => context.value?.labelKey ?? 'compendium.back_to_list'
  )
  const position = computed(() => index.value + 1)

  const idAt = (offset: number) => {
    const current = context.value
    if (!current || index.value < 0) return null
    return current.ids[index.value + offset] ?? null
  }
  const previousId = computed(() => idAt(-1))
  const nextId = computed(() => idAt(1))

  const stripIds = computed(() =>
    active.value && context.value?.strip ? context.value.ids : []
  )
  const stripScroll = computed({
    get: () => context.value?.stripScroll ?? null,
    set: (value) => {
      if (context.value) context.value.stripScroll = value
    },
  })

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
    labelKey,
    position,
    total,
    previousId,
    nextId,
    stripIds,
    stripScroll,
    goPrevious,
    goNext,
    backToList,
  }
}
