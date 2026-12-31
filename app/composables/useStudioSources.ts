/** Where a makeup comes from, worded the same in the preview and the export. */
export function useStudioSources() {
  const { t, te } = useI18n()
  const { index } = useCatalogIndex()
  const { ready: sourceGroupsReady } = useSourceGroupCatalog()
  // A set's outfits are one outfit and its evolutions; the lowest ID is the
  // base, or the evolution the makeup belongs to.
  function outfitOf(id: number) {
    const outfits = (
      index.value?.fullMakeupIdsByMakeupId.get(id) ?? []
    ).flatMap((set) => index.value!.outfitIdsByFullMakeupId.get(set) ?? [])
    if (!outfits.length) return
    const outfit = Math.min(...outfits)
    return { id: outfit, name: t('outfit.' + outfit + '.name') }
  }
  // Worded as on the makeup's compendium page.
  function sourceOf(id: number) {
    const outfit = outfitOf(id)
    const obtain = index.value?.makeupById.get(id)?.obtain_type
    if (obtain == null) return { outfit, group: null, name: '', version: '' }
    const group = resolveItemObtainGroupKey(id, obtain)
    const quest =
      sourceGroupsReady.value && resolveTaggedSourceDetail(group, id, 'makeup')
    const source =
      (quest && quest.labelKey) ||
      resolveMovedObtainGroupLabelKey(id, obtain) ||
      'obtain.' + obtain + '.name'
    const version = getVersionFromId(obtain)
    const versionKey = 'version.' + version
    return {
      outfit,
      group,
      name: te(source) ? t(source) : '',
      version: !version
        ? ''
        : te(versionKey)
          ? version + ' - ' + t(versionKey)
          : version,
    }
  }
  return { sourceOf }
}
