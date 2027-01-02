import {
  studioSlots,
  type StudioSlot,
} from '~~/shared/utils/makeupStudioAssets'
import type { LocationQuery } from 'vue-router'

/** Search, filters and page of the makeup grid. */
export interface StudioBrowse {
  search: string
  filters: Record<string, string | number | null>
  page: number
}

interface StudioReturn {
  position: number
  from: string
  /** Page the studio was left for. */
  leftTo: string
  look: StudioLook
  active: StudioSlot | 'fullMakeup'
  history: StudioPieces[]
  future: StudioPieces[]
  browse?: StudioBrowse
}

const returnKey = 'gongeous-vanity-return'

export function useMakeupStudio() {
  const route = useRoute()
  const savedTone = useLocalStorage('gongeous-vanity-skin-tone', '01', {
    writeDefaults: false,
  })
  const savedFrame = useLocalStorage<StudioLook['frame']>(
    'gongeous-vanity-frame',
    'face',
    { writeDefaults: false }
  )
  const savedHair = useLocalStorage('gongeous-vanity-hair', '', {
    writeDefaults: false,
  })
  const savedHairColor = useLocalStorage('gongeous-vanity-hair-color', '', {
    writeDefaults: false,
  })
  const look = shallowRef<StudioLook>()
  const invalid = ref(false)
  const manualLink = ref('')
  const message = useMessage()
  const { t } = useI18n()
  const catalog = useCatalogIndex()
  const studio = shallowRef<ReturnType<typeof studioCatalog>>()
  const failed = ref(false)
  const history = shallowRef<StudioPieces[]>([])
  const future = shallowRef<StudioPieces[]>([])
  const copied = ref(false)
  const { start: hideCopied } = useTimeoutFn(
    () => {
      copied.value = false
    },
    1800,
    { immediate: false }
  )
  const initial = shallowRef<StudioPieces>()
  const active = ref<StudioSlot | 'fullMakeup'>('fullMakeup')
  const browse = shallowRef<StudioBrowse>()
  // On browser back, history.state already belongs to the next page when the
  // leave guard runs, so note this entry's position while it is current.
  const position = import.meta.client ? window.history.state?.position : null
  // Every look shares one cached page. Nuxt stores the rendered URL in it, so drop
  // the query or the first visitor's look would open for everyone.
  if (import.meta.server) useNuxtApp().payload.path = route.path
  // The router only knows the URL the studio was opened with; see syncUrl.
  let address = route.fullPath

  onBeforeRouteLeave((to) => {
    if (!look.value) return
    // Switching language reopens the studio from the URL the router knows.
    if (
      address !== route.fullPath &&
      to.path.endsWith('/vanity') &&
      to.path !== route.path
    ) {
      address = route.fullPath
      return {
        path: to.path,
        query: linkQuery(look.value),
        state: { studioStart: { ...initial.value! } },
      }
    }
    const record: StudioReturn = {
      position,
      from: address,
      leftTo: to.fullPath,
      look: look.value,
      active: active.value,
      history: history.value,
      future: future.value,
      browse: browse.value,
    }
    try {
      sessionStorage.setItem(returnKey, JSON.stringify(record))
    } catch {
      // Without storage the studio simply opens from its URL.
    }
  })

  // Lets a piece's page step through the other pieces of this look.
  const pieceIds = () =>
    studioSlots.flatMap((slot) => look.value?.pieces[slot] || [])
  useCompendiumBrowseSource({
    entity: 'makeup',
    pageIds: pieceIds,
    labelKey: 'studio.title',
    strip: true,
  })

  // Vue Router stores the page we came back from in history.state.forward, so
  // shared links and fresh visits never pick up an earlier look.
  function takeReturn() {
    try {
      const record: StudioReturn | null = JSON.parse(
        sessionStorage.getItem(returnKey) ?? 'null'
      )
      if (
        !record ||
        record.position !== position ||
        record.from !== route.fullPath ||
        record.leftTo !== window.history.state?.forward
      )
        return
      sessionStorage.removeItem(returnKey)
      const { query, parse } = studio.value!
      const { look, invalid } = parse(query(record.look))
      if (!invalid) return { ...record, look }
    } catch {
      // Fall back to the look in the URL.
    }
  }

  // A look opened from a query, with the visitor's saved display preferences.
  // Shared looks override those preferences for this visit only.
  function open(query: LocationQuery) {
    const opening = studio.value!.parse(query)
    if ('look' in query) return opening
    if (!('tone' in query) && studioTones.includes(savedTone.value))
      opening.look.tone = savedTone.value
    if (!('hair' in query) && isStudioHair(savedHair.value))
      opening.look.hair = savedHair.value
    if (!('hairColor' in query) && isStudioHairColor(savedHairColor.value))
      opening.look.hairColor = savedHairColor.value
    if (!('frame' in query) && studioFrames.includes(savedFrame.value))
      opening.look.frame = savedFrame.value
    return opening
  }

  // The shortest query that opens this look again.
  function linkQuery(current: StudioLook): LocationQuery {
    if (!Object.values(current.pieces).some(Boolean)) return {}
    const { match, query } = studio.value!
    const full = query(current)
    const id = match(current.pieces)
    if (!id) return full
    const short = { set: String(id) }
    return query(open(short).look).look === full.look ? short : full
  }

  // Refreshing or copying the URL keeps the current look. This bypasses the
  // router, which would reopen the page and scroll it to the top.
  function syncUrl() {
    const search = new URLSearchParams(
      linkQuery(look.value!) as Record<string, string>
    ).toString()
    address = window.location.pathname + (search && '?' + search)
    window.history.replaceState(
      {
        ...window.history.state,
        current: address,
        // Restore goes back to the first look, even after a refresh.
        studioStart: { ...initial.value! },
      },
      '',
      address
    )
  }

  const load = async () => {
    failed.value = false
    try {
      await catalog.loadEntity('makeup')
      studio.value = studioCatalog(catalog.index.value!)
      const opening = open(route.query)
      initial.value = window.history.state?.studioStart ?? opening.look.pieces
      const returned = takeReturn()
      if (returned) {
        history.value = returned.history
        future.value = returned.future
        active.value = returned.active
        browse.value = returned.browse
        look.value = returned.look
        return
      }
      look.value = opening.look
      invalid.value = opening.invalid
      const { pieces } = opening.look
      const slots = studioSlots.filter((slot) => pieces[slot])
      if (slots.length && !studio.value.match(pieces)) active.value = slots[0]!
      else if (!studio.value.sets.size)
        active.value =
          studioSlots.find((slot) => studio.value!.idsFor(slot).length) ??
          'fullMakeup'
    } catch {
      failed.value = true
    }
  }
  onMounted(load)
  const set = computed(
    () => look.value && studio.value?.match(look.value.pieces)
  )
  function update(change: Partial<StudioLook>) {
    const current = look.value!
    const next = { ...current, ...change }
    if (change.tone && studioTones.includes(change.tone))
      savedTone.value = change.tone
    if (change.hair) savedHair.value = change.hair
    if (change.hairColor) savedHairColor.value = change.hairColor
    if (change.frame) savedFrame.value = change.frame
    if (JSON.stringify(current) === JSON.stringify(next)) return
    if (change.pieces) {
      future.value = []
      history.value = [...history.value.slice(-49), current.pieces]
    }
    look.value = next
  }
  function equip(id: number) {
    const slot = active.value
    update({
      pieces:
        slot === 'fullMakeup'
          ? studio.value!.sets.get(id)!
          : { ...look.value!.pieces, [slot]: id },
    })
  }
  function undo() {
    const last = history.value.at(-1)
    if (!last) return
    future.value = [...future.value, look.value!.pieces]
    history.value = history.value.slice(0, -1)
    look.value = { ...look.value!, pieces: last }
  }
  function redo() {
    const next = future.value.at(-1)
    if (!next) return
    history.value = [...history.value, look.value!.pieces]
    future.value = future.value.slice(0, -1)
    look.value = { ...look.value!, pieces: next }
  }
  useEventListener('keydown', (event: KeyboardEvent) => {
    if (
      !look.value ||
      event.defaultPrevented ||
      event.altKey ||
      !(event.ctrlKey || event.metaKey) ||
      event.key.toLowerCase() !== 'z'
    )
      return
    if (
      event.target instanceof HTMLElement &&
      (event.target.isContentEditable ||
        event.target.closest('input,textarea,select,[role="dialog"]'))
    )
      return
    if (document.querySelector('.n-drawer,.n-modal')) return
    event.preventDefault()
    if (event.shiftKey) redo()
    else undo()
  })
  watch(look, (current, previous) => {
    if (previous && current) {
      invalid.value = false
      syncUrl()
    }
    copied.value = false
  })
  function reset() {
    if (initial.value) update({ pieces: initial.value })
  }
  async function share() {
    if (!look.value || !studio.value) return
    const snapshot = look.value
    const url = new URL(window.location.href)
    url.hash = ''
    url.search = new URLSearchParams(studio.value.query(snapshot)).toString()
    try {
      if (navigator.clipboard?.writeText)
        await navigator.clipboard.writeText(url.href)
      else if (!copySelectedText(url.href)) {
        manualLink.value = url.href
        return
      }
      if (snapshot !== look.value) return
      copied.value = true
      hideCopied()
      message.success(t('tierlist.share.copied'))
    } catch {
      manualLink.value = url.href
    }
  }
  return {
    studio,
    failed,
    load,
    active,
    browse,
    look,
    set,
    invalid,
    manualLink,
    copied,
    redo,
    canRedo: computed(() => !!future.value.length),
    canUndo: computed(() => !!history.value.length),
    showReset: computed(() => Object.values(initial.value ?? {}).some(Boolean)),
    canReset: computed(() =>
      studioSlots.some(
        (slot) => look.value?.pieces[slot] !== initial.value?.[slot]
      )
    ),
    clearAll: () => update({ pieces: naturalPieces() }),
    update,
    equip,
    undo,
    reset,
    share,
  }
}

// HTTP development origins may lack the async Clipboard API.
function copySelectedText(value: string) {
  const input = document.createElement('textarea')
  input.value = value
  input.readOnly = true
  input.style.cssText =
    'position:fixed;top:0;left:0;opacity:0;pointer-events:none'
  const previous = document.activeElement
  document.body.append(input)
  try {
    input.focus({ preventScroll: true })
    input.select()
    return document.execCommand('copy')
  } finally {
    input.remove()
    if (previous instanceof HTMLElement) previous.focus({ preventScroll: true })
  }
}
