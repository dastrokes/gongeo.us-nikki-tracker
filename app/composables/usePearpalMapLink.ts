type PendingPearpalLink = {
  location: ItemSketchChestLocation
  catalogId: string
}

/**
 * Pear-Pal map links that ask for the player's region on first use.
 */
export const usePearpalMapLink = () => {
  const { t, locale } = useI18n()
  const { activeRegionScope, hasActiveRegionScope, setActiveRegionScope } =
    useWardrobeSettings()
  const regionPromptOpen = ref(false)
  const pendingLink = shallowRef<PendingPearpalLink | null>(null)

  const regionOptions = computed(() => {
    const globalOption = {
      label: t('wardrobe.region.global'),
      value: 'global' as const,
    }
    const cnOption = {
      label: t('import.regions.china'),
      value: 'cn' as const,
    }
    return locale.value === 'zh'
      ? [cnOption, globalOption]
      : [globalOption, cnOption]
  })

  const getMapHref = (location: ItemSketchChestLocation, catalogId?: string) =>
    createPearpalMapUrl(location, activeRegionScope.value, catalogId)

  const handleMapClick = (
    event: MouseEvent,
    location: ItemSketchChestLocation,
    catalogId: string = PEARPAL_CHEST_CATALOG_ID
  ) => {
    if (hasActiveRegionScope.value) return

    event.preventDefault()
    pendingLink.value = { location, catalogId }
    regionPromptOpen.value = true
  }

  const selectRegion = (regionScope: CatalogRegionScope) => {
    const link = pendingLink.value
    setActiveRegionScope(regionScope)
    regionPromptOpen.value = false
    pendingLink.value = null

    if (link) {
      window.open(
        createPearpalMapUrl(link.location, regionScope, link.catalogId),
        '_blank',
        'noopener,noreferrer'
      )
    }
  }

  return {
    regionPromptOpen,
    regionOptions,
    getMapHref,
    handleMapClick,
    selectRegion,
  }
}
