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

  const openLink = (
    link: PendingPearpalLink,
    regionScope: CatalogRegionScope
  ) =>
    window.open(
      createPearpalMapUrl(link.location, regionScope, link.catalogId),
      '_blank',
      'noopener,noreferrer'
    )

  const openMap = (
    location: ItemSketchChestLocation,
    catalogId: string = PEARPAL_CHEST_CATALOG_ID
  ) => {
    const link = { location, catalogId }
    if (hasActiveRegionScope.value) {
      openLink(link, activeRegionScope.value)
      return
    }

    pendingLink.value = link
    regionPromptOpen.value = true
  }

  const selectRegion = (regionScope: CatalogRegionScope) => {
    const link = pendingLink.value
    setActiveRegionScope(regionScope)
    regionPromptOpen.value = false
    pendingLink.value = null

    if (link) openLink(link, regionScope)
  }

  return {
    regionPromptOpen,
    regionOptions,
    openMap,
    selectRegion,
  }
}
