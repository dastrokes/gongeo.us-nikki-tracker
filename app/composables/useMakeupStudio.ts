import {
  studioSlots,
  type StudioSlot,
} from '~~/shared/utils/makeupStudioAssets'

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
  const load = async () => {
    failed.value = false
    try {
      await catalog.loadEntity('makeup')
      studio.value = studioCatalog(catalog.index.value!)
      const opening = studio.value.parse(route.query)
      // Shared looks override display preferences for this visit only.
      if (!('look' in route.query)) {
        if (!('tone' in route.query) && studioTones.includes(savedTone.value))
          opening.look.tone = savedTone.value
        if (!('hair' in route.query) && isStudioHair(savedHair.value))
          opening.look.hair = savedHair.value
        if (
          !('frame' in route.query) &&
          studioFrames.includes(savedFrame.value)
        )
          opening.look.frame = savedFrame.value
      }
      look.value = opening.look
      invalid.value = opening.invalid
      initial.value = opening.look.pieces
      const slots = studioSlots.filter((slot) => initial.value![slot])
      if (slots.length && !studio.value.match(initial.value))
        active.value = slots[0]!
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
    if (previous && current) invalid.value = false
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
