import { BANNER_DATA } from '../../data/banners'
import { CURRENT_BANNER_GROUPS, LATEST_BANNER_ID } from '../../data/config'
import OUTFIT_DATA, { type OutfitKey } from '../../data/outfits'

const unique = <T>(values: T[]) => Array.from(new Set(values))

const isOutfitKey = (id: string): id is OutfitKey => id in OUTFIT_DATA

const getSortedBannerIds = () =>
  Object.keys(BANNER_DATA)
    .map(Number)
    .filter((id) => !Number.isNaN(id) && id in BANNER_DATA)
    .sort((a, b) => b - a)

const getConfiguredBannerIds = () =>
  unique(CURRENT_BANNER_GROUPS.flatMap((group) => group.bannerIds)).filter(
    (id) => id in BANNER_DATA
  )

const getPrimaryBannerId = () => {
  if (LATEST_BANNER_ID in BANNER_DATA) return LATEST_BANNER_ID

  const [configuredBannerId] = getConfiguredBannerIds().slice(-1)
  if (configuredBannerId) return configuredBannerId

  return getSortedBannerIds()[0] ?? null
}

const getDisplayBannerIds = () =>
  unique([
    ...getConfiguredBannerIds(),
    ...[getPrimaryBannerId()].filter((id): id is number => id !== null),
    ...getSortedBannerIds(),
  ]).slice(0, 2)

const getSortedOutfitIds = () =>
  (Object.keys(OUTFIT_DATA) as OutfitKey[]).sort(
    (a, b) => Number(b) - Number(a)
  )

const getBannerOutfitIds = (
  banner: (typeof BANNER_DATA)[number] | null | undefined
) => {
  if (!banner) return []
  return [...banner.outfit5StarId, ...banner.outfit4StarId]
}

const getFeaturedOutfitIds = () => {
  const bannerOutfits = unique(
    getDisplayBannerIds().flatMap((id) => getBannerOutfitIds(BANNER_DATA[id]))
  ).filter(isOutfitKey)

  return unique([...bannerOutfits, ...getSortedOutfitIds()]).slice(0, 4)
}

const getFeaturedItemIds = (outfitIds: OutfitKey[]) => {
  const selectedItems = outfitIds.flatMap((id) => OUTFIT_DATA[id].items)
  const catalogItems = getSortedOutfitIds().flatMap(
    (id) => OUTFIT_DATA[id].items
  )

  return unique([...selectedItems, ...catalogItems]).slice(0, 5)
}

const getSyntheticPullsToObtain = (itemId: string, index: number) => {
  let seed = 0
  for (const ch of itemId) seed += ch.charCodeAt(0)
  const base = (seed + index * 17) % 18
  return base + 3
}

const getSiteUrl = () => {
  const runtimeConfig = useRuntimeConfig()
  const requestUrl = useRequestURL()

  return String(
    requestUrl.origin || runtimeConfig.public.siteUrl || ''
  ).replace(/\/$/, '')
}

type OgLocale = 'en' | 'zh'

const OG_COPY: Record<
  OgLocale,
  {
    gameTitle: string
    headline: string
    features: string[]
    navLabels: string[]
    statCards: { label: string; value: string }[]
    trackerTitle: string
    whimSearchTitle: string
    searchLabel: string
    compendiumTitle: string
    filterLabels: string[]
  }
> = {
  en: {
    gameTitle: 'Infinity Nikki',
    headline: 'Resonance Tracker',
    features: [
      'Resonance log',
      'Pull statistics',
      'Banner history',
      'Whim Search',
      'My wardrobe',
      'Outfit sharing',
    ],
    navLabels: ['Tracker', 'Resonance', 'Compendium', 'Community'],
    statCards: [
      { label: 'Total Pulls', value: '2,473' },
      { label: '5★ / 4★', value: '91 / 219' },
      { label: 'Avg 5★', value: '16.33' },
    ],
    trackerTitle: 'Pull History',
    whimSearchTitle: 'Whim Search',
    searchLabel: 'Search',
    compendiumTitle: 'Compendium',
    filterLabels: ['Version', 'Style', 'Label'],
  },
  zh: {
    gameTitle: '无限暖暖',
    headline: '暖暖共鸣录',
    features: [
      '共鸣记录',
      '抽卡统计',
      '卡池历史',
      '奇想搜索',
      '衣橱管理',
      '套装分享',
    ],
    navLabels: ['抽卡记录', '共鸣卡池', '游戏图鉴', '社区工具'],
    statCards: [
      { label: '总抽数', value: '2,473' },
      { label: '5★ / 4★', value: '91 / 219' },
      { label: '5★平均', value: '16.33' },
    ],
    trackerTitle: '共鸣记录',
    whimSearchTitle: '奇想搜索',
    searchLabel: '搜索',
    compendiumTitle: '游戏图鉴',
    filterLabels: ['版本', '风格', '标签'],
  },
}

const getLocale = (): OgLocale => {
  try {
    const route = useRoute()
    const lang = route.query.lang
    if (lang === 'zh') return 'zh'
  } catch {
    // not in a route context
  }
  return 'en'
}

export const createOgImageProps = () => {
  const locale = getLocale()
  const copy = OG_COPY[locale]
  const siteUrl = getSiteUrl()
  const assetUrl = (path: string) =>
    `${siteUrl}${path.startsWith('/') ? path : `/${path}`}`
  const outfitIds = getFeaturedOutfitIds()
  const itemIds = getFeaturedItemIds(outfitIds)
  const bannerImages = getDisplayBannerIds()
    .map((id) => BANNER_DATA[id])
    .filter((banner): banner is (typeof BANNER_DATA)[number] => Boolean(banner))
    .map((banner) => assetUrl(`/images/banners/${banner.bannerId}.png`))

  return {
    ...copy,
    locale,
    siteName: 'gongeo.us',
    logoImage: assetUrl('/images/logo.webp'),
    mascotImage: assetUrl('/images/emotes/hi.webp'),
    bannerImages,
    outfitImages: outfitIds.map((id) => assetUrl(`/images/outfits/${id}.png`)),
    itemCards: itemIds.map((id, index) => ({
      image: assetUrl(`/images/items/icons/${id}.png`),
      pullsToObtain: getSyntheticPullsToObtain(id, index),
    })),
  }
}
