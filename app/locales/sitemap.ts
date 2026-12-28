import { defaultLocale, i18nLocales } from './locales'
import { getOgImageSrc } from '../utils/imageProvider'
import { getItemType, makeupItemTypes } from '../utils/itemType'
import {
  getEntityNameMessageIds,
  getLocaleMessageText,
} from '../utils/entityLocaleMessages'
import {
  SEO_BANNER_LIST_PATHS,
  SEO_ITEM_LIST_PATHS,
  SEO_MAKEUP_LIST_PATHS,
  SEO_MOMO_LIST_PATHS,
  SEO_OUTFIT_LIST_PATHS,
  SEO_PROP_LIST_PATHS,
} from '../utils/seoListRouteDefinitions'
import {
  getEntityDetailPath,
  hasEntitySlugId,
  type EntitySlugType,
} from '../utils/entitySlugs'

const BASE_PATHS = [
  '/',
  '/import',
  '/tracker',
  '/global',
  '/timeline',
  '/quiz',
  '/ranking',
  '/feedback',
  '/guideline',
  '/faq',
  '/about',
  '/contact',
  '/vote',
  '/login',
  '/profile',
  '/items',
  '/props',
  '/momo',
  '/makeups',
  '/vanity',
  '/outfits',
  '/banners',
  '/tierlist',
  '/create',
] as const

const SEO_LIST_PATHS = [
  ...SEO_ITEM_LIST_PATHS,
  ...SEO_MAKEUP_LIST_PATHS,
  ...SEO_MOMO_LIST_PATHS,
  ...SEO_OUTFIT_LIST_PATHS,
  ...SEO_BANNER_LIST_PATHS,
  ...SEO_PROP_LIST_PATHS,
]
const STATIC_SITEMAP_PATHS = [...BASE_PATHS, ...SEO_LIST_PATHS]

type TranslationDictionary = Record<string, unknown>
type LocaleDefinition = (typeof i18nLocales)[number]
type LocaleCode = (typeof i18nLocales)[number]['code']
type TranslationSection =
  'banner' | 'outfit' | 'item' | 'momo' | 'makeup' | 'prop'
type TranslationLoader = () => Promise<TranslationDictionary>

type SitemapUrl = {
  loc: string
  _sitemap: string
  alternatives: Array<{
    href: string
    hreflang: string
  }>
  images: Array<{
    loc: string
    title: string
    caption: string
  }>
}

type ContentConfig = {
  ids: string[]
  entity: EntitySlugType
  localeKey: TranslationSection
  routePrefix: string
  imageType: Parameters<typeof getOgImageSrc>[0]
  fallbackLabel: string
}

type ContentConfigOptions = {
  idFilter?: (id: string) => boolean
}

const translationLoaders = {
  en: {
    banner: () =>
      import('./en/banner.json').then(
        (module) => module.default as TranslationDictionary
      ),
    outfit: () =>
      import('./en/outfit.json').then(
        (module) => module.default as TranslationDictionary
      ),
    item: () =>
      import('./en/item.json').then(
        (module) => module.default as TranslationDictionary
      ),
    momo: () =>
      import('./en/momo.json').then(
        (module) => module.default as TranslationDictionary
      ),
    makeup: () =>
      import('./en/makeup.json').then(
        (module) => module.default as TranslationDictionary
      ),
    prop: () =>
      import('./en/prop.json').then(
        (module) => module.default as TranslationDictionary
      ),
  },
  de: {
    banner: () =>
      import('./de/banner.json').then(
        (module) => module.default as TranslationDictionary
      ),
    outfit: () =>
      import('./de/outfit.json').then(
        (module) => module.default as TranslationDictionary
      ),
    item: () =>
      import('./de/item.json').then(
        (module) => module.default as TranslationDictionary
      ),
    momo: () =>
      import('./de/momo.json').then(
        (module) => module.default as TranslationDictionary
      ),
    makeup: () =>
      import('./de/makeup.json').then(
        (module) => module.default as TranslationDictionary
      ),
    prop: () =>
      import('./de/prop.json').then(
        (module) => module.default as TranslationDictionary
      ),
  },
  es: {
    banner: () =>
      import('./es/banner.json').then(
        (module) => module.default as TranslationDictionary
      ),
    outfit: () =>
      import('./es/outfit.json').then(
        (module) => module.default as TranslationDictionary
      ),
    item: () =>
      import('./es/item.json').then(
        (module) => module.default as TranslationDictionary
      ),
    momo: () =>
      import('./es/momo.json').then(
        (module) => module.default as TranslationDictionary
      ),
    makeup: () =>
      import('./es/makeup.json').then(
        (module) => module.default as TranslationDictionary
      ),
    prop: () =>
      import('./es/prop.json').then(
        (module) => module.default as TranslationDictionary
      ),
  },
  fr: {
    banner: () =>
      import('./fr/banner.json').then(
        (module) => module.default as TranslationDictionary
      ),
    outfit: () =>
      import('./fr/outfit.json').then(
        (module) => module.default as TranslationDictionary
      ),
    item: () =>
      import('./fr/item.json').then(
        (module) => module.default as TranslationDictionary
      ),
    momo: () =>
      import('./fr/momo.json').then(
        (module) => module.default as TranslationDictionary
      ),
    makeup: () =>
      import('./fr/makeup.json').then(
        (module) => module.default as TranslationDictionary
      ),
    prop: () =>
      import('./fr/prop.json').then(
        (module) => module.default as TranslationDictionary
      ),
  },

  it: {
    banner: () =>
      import('./it/banner.json').then(
        (module) => module.default as TranslationDictionary
      ),
    outfit: () =>
      import('./it/outfit.json').then(
        (module) => module.default as TranslationDictionary
      ),
    item: () =>
      import('./it/item.json').then(
        (module) => module.default as TranslationDictionary
      ),
    momo: () =>
      import('./it/momo.json').then(
        (module) => module.default as TranslationDictionary
      ),
    makeup: () =>
      import('./it/makeup.json').then(
        (module) => module.default as TranslationDictionary
      ),
    prop: () =>
      import('./it/prop.json').then(
        (module) => module.default as TranslationDictionary
      ),
  },
  ja: {
    banner: () =>
      import('./ja/banner.json').then(
        (module) => module.default as TranslationDictionary
      ),
    outfit: () =>
      import('./ja/outfit.json').then(
        (module) => module.default as TranslationDictionary
      ),
    item: () =>
      import('./ja/item.json').then(
        (module) => module.default as TranslationDictionary
      ),
    momo: () =>
      import('./ja/momo.json').then(
        (module) => module.default as TranslationDictionary
      ),
    makeup: () =>
      import('./ja/makeup.json').then(
        (module) => module.default as TranslationDictionary
      ),
    prop: () =>
      import('./ja/prop.json').then(
        (module) => module.default as TranslationDictionary
      ),
  },
  ko: {
    banner: () =>
      import('./ko/banner.json').then(
        (module) => module.default as TranslationDictionary
      ),
    outfit: () =>
      import('./ko/outfit.json').then(
        (module) => module.default as TranslationDictionary
      ),
    item: () =>
      import('./ko/item.json').then(
        (module) => module.default as TranslationDictionary
      ),
    momo: () =>
      import('./ko/momo.json').then(
        (module) => module.default as TranslationDictionary
      ),
    makeup: () =>
      import('./ko/makeup.json').then(
        (module) => module.default as TranslationDictionary
      ),
    prop: () =>
      import('./ko/prop.json').then(
        (module) => module.default as TranslationDictionary
      ),
  },
  pt: {
    banner: () =>
      import('./pt/banner.json').then(
        (module) => module.default as TranslationDictionary
      ),
    outfit: () =>
      import('./pt/outfit.json').then(
        (module) => module.default as TranslationDictionary
      ),
    item: () =>
      import('./pt/item.json').then(
        (module) => module.default as TranslationDictionary
      ),
    momo: () =>
      import('./pt/momo.json').then(
        (module) => module.default as TranslationDictionary
      ),
    makeup: () =>
      import('./pt/makeup.json').then(
        (module) => module.default as TranslationDictionary
      ),
    prop: () =>
      import('./pt/prop.json').then(
        (module) => module.default as TranslationDictionary
      ),
  },

  zh: {
    banner: () =>
      import('./zh/banner.json').then(
        (module) => module.default as TranslationDictionary
      ),
    outfit: () =>
      import('./zh/outfit.json').then(
        (module) => module.default as TranslationDictionary
      ),
    item: () =>
      import('./zh/item.json').then(
        (module) => module.default as TranslationDictionary
      ),
    momo: () =>
      import('./zh/momo.json').then(
        (module) => module.default as TranslationDictionary
      ),
    makeup: () =>
      import('./zh/makeup.json').then(
        (module) => module.default as TranslationDictionary
      ),
    prop: () =>
      import('./zh/prop.json').then(
        (module) => module.default as TranslationDictionary
      ),
  },
  tw: {
    banner: () =>
      import('./tw/banner.json').then(
        (module) => module.default as TranslationDictionary
      ),
    outfit: () =>
      import('./tw/outfit.json').then(
        (module) => module.default as TranslationDictionary
      ),
    item: () =>
      import('./tw/item.json').then(
        (module) => module.default as TranslationDictionary
      ),
    momo: () =>
      import('./tw/momo.json').then(
        (module) => module.default as TranslationDictionary
      ),
    makeup: () =>
      import('./tw/makeup.json').then(
        (module) => module.default as TranslationDictionary
      ),
    prop: () =>
      import('./tw/prop.json').then(
        (module) => module.default as TranslationDictionary
      ),
  },
} satisfies Record<LocaleCode, Record<TranslationSection, TranslationLoader>>

const contentConfigCache = new Map<string, Promise<ContentConfig>>()

const getSitemapLocaleName = (locale: LocaleDefinition) =>
  locale.language || locale.code

const getLocalePrefix = (localeCode: LocaleCode) =>
  localeCode === defaultLocale ? '' : `/${localeCode}`

const getLocalizedPath = (path: string, localeCode: LocaleCode) => {
  const prefix = getLocalePrefix(localeCode)
  return path === '/' ? `${prefix}/` : `${prefix}${path}`
}

const getSitemapAlternatives = (path: string) => [
  {
    href: getLocalizedPath(path, defaultLocale),
    hreflang: 'x-default',
  },
  ...i18nLocales.map((locale) => ({
    href: getLocalizedPath(path, locale.code),
    hreflang: getSitemapLocaleName(locale),
  })),
]

export function resolveSitemapLocaleCode(
  localeValue?: string | null
): LocaleCode | undefined {
  if (!localeValue) return undefined

  const normalizedLocale = localeValue.trim().toLowerCase()
  return i18nLocales.find(
    (locale) =>
      locale.code.toLowerCase() === normalizedLocale ||
      getSitemapLocaleName(locale).toLowerCase() === normalizedLocale
  )?.code
}

const loadTranslations = async (
  localeCode: LocaleCode,
  section: TranslationSection
): Promise<TranslationDictionary> => {
  const loader = translationLoaders[localeCode]?.[section]

  if (!loader) {
    throw new Error(
      `Missing sitemap translations for locale "${localeCode}" and section "${section}"`
    )
  }

  return loader()
}

const loadContentConfig = async (
  localeKey: TranslationSection,
  entity: EntitySlugType,
  routePrefix: string,
  imageType: Parameters<typeof getOgImageSrc>[0],
  fallbackLabel: string,
  options: ContentConfigOptions = {}
): Promise<ContentConfig> => {
  const cacheKey = `${localeKey}:${routePrefix}:${fallbackLabel}`
  const cached = contentConfigCache.get(cacheKey)

  if (cached) {
    return cached
  }

  const promise = loadTranslations(defaultLocale, localeKey).then(
    (translations) => ({
      // Named entities missing from the catalog have no detail page
      ids: getEntityNameMessageIds(translations, localeKey, {
        idFilter: options.idFilter,
      }).filter((id) => hasEntitySlugId(entity, id)),
      entity,
      localeKey,
      routePrefix,
      imageType,
      fallbackLabel,
    })
  )

  contentConfigCache.set(cacheKey, promise)
  return promise
}

const loadContentConfigs = () =>
  Promise.all([
    loadContentConfig('banner', 'banner', 'banners', 'banner', 'Banner'),
    loadContentConfig('outfit', 'outfit', 'outfits', 'outfit', 'Outfit'),
    loadContentConfig('item', 'item', 'items', 'item', 'Item', {
      idFilter: (id) =>
        !(makeupItemTypes as readonly string[]).includes(getItemType(id)),
    }),
    loadContentConfig('momo', 'momo', 'momo', 'momo', "Momo's Cloak"),
    loadContentConfig('item', 'makeup', 'makeups', 'item', 'Makeup', {
      idFilter: (id) =>
        (makeupItemTypes as readonly string[]).includes(getItemType(id)),
    }),
    loadContentConfig(
      'makeup',
      'makeup',
      'makeups',
      'fullMakeup',
      'Full Makeup'
    ),
    loadContentConfig('prop', 'prop', 'props', 'prop', 'Decoration'),
  ])

function resolveLocales(localeCode?: LocaleCode) {
  return localeCode
    ? i18nLocales.filter((locale) => locale.code === localeCode)
    : i18nLocales
}

export function buildSitemap(localeCode?: LocaleCode) {
  return Promise.all([
    Promise.resolve(baseSitemap(localeCode)),
    contentSitemap(localeCode),
  ]).then(([baseRoutes, contentRoutes]) => [...baseRoutes, ...contentRoutes])
}

export function baseSitemap(localeCode?: LocaleCode) {
  const results: SitemapUrl[] = []

  resolveLocales(localeCode).forEach((locale) => {
    STATIC_SITEMAP_PATHS.forEach((path) => {
      results.push({
        loc: getLocalizedPath(path, locale.code),
        _sitemap: getSitemapLocaleName(locale),
        alternatives: getSitemapAlternatives(path),
        images: [],
      })
    })
  })

  return results
}

export async function contentSitemap(localeCode?: LocaleCode) {
  const results: SitemapUrl[] = []
  const locales = resolveLocales(localeCode)
  const contentConfigs = await loadContentConfigs()

  for (const config of contentConfigs) {
    const fallbackTranslations = await loadTranslations(
      defaultLocale,
      config.localeKey
    )

    for (const locale of locales) {
      const { code } = locale
      const localeTranslations =
        code === defaultLocale
          ? fallbackTranslations
          : await loadTranslations(code, config.localeKey)

      for (const contentId of config.ids) {
        const path = getEntityDetailPath(config.entity, contentId)
        const translationKey = `${config.localeKey}.${contentId}.name`
        const name =
          getLocaleMessageText(localeTranslations?.[translationKey]) ||
          getLocaleMessageText(fallbackTranslations?.[translationKey]) ||
          `${config.fallbackLabel} ${contentId}`

        results.push({
          loc: getLocalizedPath(path, code),
          _sitemap: getSitemapLocaleName(locale),
          alternatives: getSitemapAlternatives(path),
          images: [
            {
              loc: getOgImageSrc(config.imageType, contentId),
              title: name,
              caption: name,
            },
          ],
        })
      }
    }
  }

  return results
}
