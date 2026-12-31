/**
 * Wardrobe edit mode of a compendium listing. Links that send visitors to mark
 * what they own add `edit=1`; the listing then drops it from the URL, so Back
 * and refresh open the normal view.
 */
export const useListingEditMode = () => {
  const route = useRoute()
  const editMode = ref(false)
  // Call before the listing's own onMounted, which rewrites the URL.
  onMounted(() => {
    if (route.query.edit === '1') editMode.value = true
  })
  return editMode
}
