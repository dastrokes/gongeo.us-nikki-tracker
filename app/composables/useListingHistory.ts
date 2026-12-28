import type { RouteLocationRaw } from 'vue-router'

/**
 * Keeps a listing's page number in step with browser history. A page change
 * adds a history entry, so Back returns to the previous page of results.
 * Every other change replaces the current entry.
 */
export const useListingHistory = (currentPage: Ref<number>) => {
  const route = useRoute()
  const router = useRouter()
  let applyingRoute = false
  let deferredLocation: (() => RouteLocationRaw) | null = null

  const syncRoute = (buildLocation: () => RouteLocationRaw) => {
    if (applyingRoute) {
      deferredLocation = buildLocation
      return
    }

    const location = buildLocation()
    void (isListingPageChange(
      router.currentRoute.value,
      router.resolve(location)
    )
      ? router.push(location)
      : router.replace(location))
  }

  // Restoring filters from the URL resets the page to 1. Hold URL updates and
  // restore the URL's page once those resets have run.
  watch(
    () => route.fullPath,
    () => {
      applyingRoute = true
      void nextTick(() => {
        currentPage.value = normalizeCatalogListingPage(route.query.page)
        applyingRoute = false
        const buildLocation = deferredLocation
        deferredLocation = null
        if (buildLocation) syncRoute(buildLocation)
      })
    }
  )

  return { syncRoute }
}
