export const LISTING_CRITICAL_IMAGE_COUNT = 6
export const BANNER_RAIL_INITIAL_IMAGE_COUNT = 10

export const LISTING_PAGE_SIZE_STANDARD = 18
export const LISTING_PAGE_SIZE_THUMBNAIL = 48
export const LISTING_PAGE_SIZE_STANDARD_COMPACT = 12
export const LISTING_PAGE_SIZE_THUMBNAIL_COMPACT = 36
export const COMPENDIUM_TIER_ENTRY_LIMIT = 200

export type ListingDisplayMode = 'standard' | 'thumbnail'

export type ListingCardCorner = 'top-right' | 'top-left' | 'wardrobe'

type ListingAsyncStatus = 'idle' | 'pending' | 'success' | 'error'

export const getListingPageSize = (
  mode: ListingDisplayMode,
  compact = false
) => {
  if (mode === 'thumbnail') {
    return compact
      ? LISTING_PAGE_SIZE_THUMBNAIL_COMPACT
      : LISTING_PAGE_SIZE_THUMBNAIL
  }

  return compact
    ? LISTING_PAGE_SIZE_STANDARD_COMPACT
    : LISTING_PAGE_SIZE_STANDARD
}

export const getListingImageSizes = (mode: ListingDisplayMode) =>
  mode === 'thumbnail' ? '100px' : '200px'

export const getListingImagePreset = (mode: ListingDisplayMode) =>
  mode === 'thumbnail' ? 'tallSm' : 'tallLg'

export const getListingOutfitCardSize = (
  mode: ListingDisplayMode
): 'sm' | 'md' => (mode === 'thumbnail' ? 'sm' : 'md')

export const isListingInitialLoading = ({
  error,
  entryCount,
  pending,
  status,
}: {
  error: unknown
  entryCount: number
  pending: boolean
  status: ListingAsyncStatus | string
}) => !error && entryCount === 0 && (status === 'idle' || pending)

export const getListingWardrobeCacheKey = (
  ownershipMode: string,
  mutationVersion: number
) => (ownershipMode === 'all' ? 'all' : mutationVersion)

export const getListingImageLoading = (
  index: number,
  eagerCount = LISTING_CRITICAL_IMAGE_COUNT
) => (index < eagerCount ? 'eager' : 'lazy')

export const getListingImageFetchPriority = (index: number) =>
  index === 0 ? 'high' : 'auto'

export const getListingCardAnimationClass = (_index: number) =>
  'animate-fade-in-up will-change-transform motion-reduce:animate-none'

/** Use with `animate-fade-in-up`: a soft fade that starts after `delay` ms. */
export const getFadeInStyle = (delay: number, duration: number, rise = 0) => ({
  '--animate-fade-in-up': `fade-in-up ${duration}ms ease-out ${Math.round(delay)}ms backwards`,
  '--fade-in-rise': `${rise}px`,
})

// A soft ripple across the cards; the whole grid is in place within 600ms.
export const getListingCardAnimationStyle = (index: number) =>
  getFadeInStyle(Math.min(index, 8) * 25, 380, 12)

export const getListingQualityOverlayClass = (quality: number) => {
  switch (quality) {
    case 8:
      return 'bg-violet-500/5'
    case 6:
      return 'bg-fuchsia-500/5'
    case 5:
      return 'bg-yellow-500/5'
    case 4:
      return 'bg-blue-500/5'
    case 3:
      return 'bg-green-500/5'
    default:
      return 'bg-gray-500/5'
  }
}

type ListingRouteLocation = { path: string; query: Record<string, unknown> }

/** True when two listing URLs differ only by their page number. */
export const isListingPageChange = (
  from: ListingRouteLocation,
  to: ListingRouteLocation
) => {
  if (from.path !== to.path) return false

  const keys = new Set([...Object.keys(from.query), ...Object.keys(to.query)])
  keys.delete('page')
  for (const key of keys) {
    if (String(from.query[key] ?? '') !== String(to.query[key] ?? '')) {
      return false
    }
  }

  return (
    normalizeCatalogListingPage(from.query.page) !==
    normalizeCatalogListingPage(to.query.page)
  )
}
