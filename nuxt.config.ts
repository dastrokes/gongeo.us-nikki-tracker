// https://nuxt.com/docs/api/configuration/nuxt-config
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import { NaiveUiResolver } from 'unplugin-vue-components/resolvers'
import Components from 'unplugin-vue-components/vite'
import { defaultLocale, i18nLocales } from './app/locales/locales'
import {
  SEO_BANNER_LIST_PATHS,
  SEO_ITEM_LIST_PATHS,
  SEO_MAKEUP_LIST_PATHS,
  SEO_MOMO_LIST_PATHS,
  SEO_OUTFIT_LIST_PATHS,
  SEO_PROP_LIST_PATHS,
} from './app/utils/seoListRouteDefinitions'
import {
  getCacheHeaders,
  i18nMessages,
  pageStatic,
  pageTheme,
  pageThemeNoTag,
  pageThemeQuery,
  sitemapHeaders,
} from './shared/utils/cacheProfiles'
import { getImageProvider } from './app/utils/imageProvider'

// Moves the one-time token of an auth email link out of the address before the
// ad, analytics and error scripts can read it. app/pages/confirm.vue reads
// it back; without session storage the token stays in the address.
const authTokenScript = `(function(){if(!/^(\\/[a-z]{2})?\\/confirm\\/?$/.test(location.pathname))return;var q=new URLSearchParams(location.search),t=q.get('token_hash');if(!t)return;try{sessionStorage.setItem('auth-token-hash',t);q.delete('token_hash');history.replaceState(null,'',location.pathname+'?'+q)}catch(e){}})()`

const siteUrl = process.env.NUXT_PUBLIC_SITE_URL || 'https://gongeo.us'
const dataApiBaseUrl = process.env.NUXT_PUBLIC_DATA_API_BASE_URL || ''
const useDataApiDevProxy =
  process.env.NODE_ENV === 'development' && /^https?:\/\//.test(dataApiBaseUrl)
const dataApiUpstream = useDataApiDevProxy ? new URL(dataApiBaseUrl) : null
const catalogRevision = (() => {
  try {
    return createHash('sha256')
      .update(
        readFileSync(new URL('./public/catalog/index.json', import.meta.url))
      )
      .digest('hex')
      .slice(0, 12)
  } catch {
    return process.env.COMMIT_REF || process.env.DEPLOY_ID || 'dev'
  }
})()
const sitemapSourceTimeout = 10000
const getSitemapLocaleSource = (
  localeCode: string
): [string, { timeout: number }] => [
  `/api/__sitemap__/urls?locale=${encodeURIComponent(localeCode)}`,
  { timeout: sitemapSourceTimeout },
]
const sitemapLocaleSources: Record<
  string,
  { sources: [string, { timeout: number }][] }
> = Object.fromEntries(
  i18nLocales.map((locale) => [
    locale.language || locale.code,
    {
      sources: [getSitemapLocaleSource(locale.code)],
    },
  ])
)
const imagekitBaseUrl =
  process.env.NUXT_PUBLIC_IMAGEKIT_BASE_URL || 'https://ik.imagekit.io/gongeous'
const cdnBaseUrl =
  process.env.NUXT_PUBLIC_IMAGE_CDN_BASE_URL || 'https://cdn.gongeo.us'
const activeImageProvider = getImageProvider()
const nuxtImageProvider = activeImageProvider
const transformedImageFormat =
  activeImageProvider === 'imagekit' ? 'auto' : 'webp'
const imageQuality = 80
const isAdSenseEnabled =
  process.env.NUXT_PUBLIC_ENABLE_ADSENSE === 'true' ||
  (process.env.NODE_ENV === 'production' &&
    process.env.CONTEXT === 'production')
export default defineNuxtConfig({
  devtools: { enabled: false },

  vue: {
    compilerOptions: {
      // <outfit-spin> is a plain custom element (app/utils/outfitSpin.ts).
      isCustomElement: (tag) => tag === 'outfit-spin',
    },
  },

  // Add global CSS files
  css: ['~/assets/styles/global.css'],

  modules: [
    '@nuxt/eslint',
    '@nuxt/fonts',
    '@nuxt/image',
    '@nuxtjs/device',
    '@nuxtjs/i18n',
    '@nuxtjs/robots',
    '@nuxtjs/sitemap',
    '@pinia/nuxt',
    '@vueuse/nuxt',
    '@sentry/nuxt/module',
    'nuxt-echarts',
  ],

  app: {
    head: {
      script: [
        {
          'data-cfasync': 'false',
          innerHTML: authTokenScript,
          tagPriority: 'critical',
        },
        ...(isAdSenseEnabled
          ? [
              {
                'data-cfasync': 'false',
                src: 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9717879492261560',
                async: true,
                crossorigin: 'anonymous' as const,
              },
            ]
          : []),
        {
          'data-cfasync': 'false',
          src: 'https://api.gongeo.us/script.js',
          defer: true,
          'data-website-id': 'dd22ab5d-2045-4450-aaff-f513339b5ca6',
          'data-domains': 'gongeo.us',
        },
      ],
    },
  },

  i18n: {
    restructureDir: 'app/locales',
    langDir: './',
    vueI18n: 'i18n.config',
    baseUrl: siteUrl,
    locales: i18nLocales,
    defaultLocale: defaultLocale,
    strategy: 'prefix_except_default',
    detectBrowserLanguage: {
      cookieKey: 'i18n_redirected',
      fallbackLocale: defaultLocale,
      redirectOn: 'root',
    },
    experimental: {
      httpCacheDuration: 86400,
      compactRoutes: true,
      preserveScrollOnLocaleSwitch: true,
    },
  },

  site: {
    url: siteUrl,
  },

  hooks: {
    'pages:extend'(pages) {
      const addSeoListRoutes = (
        basePath: string,
        routeNamePrefix: string,
        paths: readonly string[]
      ) => {
        const basePage = pages.find((page) => page.path === basePath)
        if (!basePage?.file) return

        paths.forEach((path) => {
          const suffix = path
            .replace(`${basePath}/`, '')
            .replace(/[^a-z0-9]+/gi, '-')
          pages.push({
            name: `${routeNamePrefix}-${suffix}`,
            path,
            file: basePage.file,
          })
        })
      }

      addSeoListRoutes('/makeups', 'seo-makeups', SEO_MAKEUP_LIST_PATHS)
      addSeoListRoutes('/items', 'seo-items', SEO_ITEM_LIST_PATHS)
      addSeoListRoutes('/outfits', 'seo-outfits', SEO_OUTFIT_LIST_PATHS)
      addSeoListRoutes('/momo', 'seo-momo', SEO_MOMO_LIST_PATHS)
      addSeoListRoutes('/banners', 'seo-banners', SEO_BANNER_LIST_PATHS)
      addSeoListRoutes('/props', 'seo-props', SEO_PROP_LIST_PATHS)
    },
  },

  sitemap: {
    cacheMaxAgeSeconds: 60 * 60 * 24,
    sitemaps: sitemapLocaleSources,
  },

  robots: {
    groups: [
      { userAgent: ['*'], disallow: ['/error'] },
      // SEO-research crawlers; also blocked by a Cloudflare WAF rule.
      {
        userAgent: [
          'AhrefsBot',
          'AhrefsSiteAudit',
          'SemrushBot',
          'SemrushBot-BA',
          'SemrushBot-SI',
          'SiteAuditBot',
          'SplitSignalBot',
        ],
        disallow: ['/'],
      },
    ],
  },

  runtimeConfig: {
    supabaseSecretKey: process.env.SUPABASE_SECRET_KEY,
    voteSupabaseSecretKey: '',

    public: {
      supabaseUrl: process.env.SUPABASE_DATABASE_URL,
      supabasePublishableKey: process.env.SUPABASE_PUBLISHABLE_KEY,
      voteSupabaseUrl: process.env.VOTE_SUPABASE_URL ?? '',
      voteSupabasePublishableKey:
        process.env.VOTE_SUPABASE_PUBLISHABLE_KEY ?? '',
      dataApiBaseUrl,
      siteUrl,
      catalogRevision,
      imagekitBaseUrl,
      cdnBaseUrl,
      // Dev serves the git-ignored copies in public/turntables; production uses the cdn.
      turntableBaseUrl:
        process.env.NUXT_PUBLIC_TURNTABLE_BASE_URL ||
        (process.env.NODE_ENV === 'production'
          ? `${cdnBaseUrl}/turntables`
          : '/turntables'),
      imageProvider: activeImageProvider,
      adsenseEnabled: isAdSenseEnabled,
    },
  },

  image: {
    dir: '../public',
    provider: nuxtImageProvider,
    domains: [imagekitBaseUrl, cdnBaseUrl],
    imagekit: {
      baseURL: imagekitBaseUrl,
    },
    format: ['webp'],
    quality: 80,
    presets: {
      bannerHero: {
        modifiers: {
          width: 600,
          height: 300,
          format: transformedImageFormat,
          quality: imageQuality,
        },
      },
      bannerThumb: {
        modifiers: {
          width: 200,
          height: 100,
          format: transformedImageFormat,
          quality: imageQuality,
        },
      },
      tallLg: {
        modifiers: {
          width: 200,
          height: 300,
          format: transformedImageFormat,
          quality: imageQuality,
        },
      },
      tallSm: {
        modifiers: {
          width: 100,
          height: 150,
          format: transformedImageFormat,
          quality: imageQuality,
        },
      },
      squareLg: {
        modifiers: {
          width: 320,
          height: 320,
          format: transformedImageFormat,
          quality: imageQuality,
        },
      },
      squareSm: {
        modifiers: {
          width: 160,
          height: 160,
          format: transformedImageFormat,
          quality: imageQuality,
        },
      },
      iconLg: {
        modifiers: {
          width: 120,
          height: 120,
          format: transformedImageFormat,
          quality: imageQuality,
        },
      },
      iconSm: {
        modifiers: {
          width: 60,
          height: 60,
          format: transformedImageFormat,
          quality: imageQuality,
        },
      },
    },
    screens: {
      xs: 320,
      sm: 640,
      md: 768,
      lg: 1024,
      xl: 1280,
      xxl: 1536,
      '2xl': 1536,
    },
  },

  fonts: {
    // The font stack lives in --font-family-default, so let @nuxt/fonts inject
    // its metric-matched fallback there too.
    processCSSVariables: true,
    families: [
      {
        name: 'Outfit',
        provider: 'google',
        weights: ['400 700'],
        styles: ['normal'],
        preload: { subsets: ['latin'] },
        // Explicit so the emoji families in the CSS stack are not used as
        // metric fallbacks for Latin text.
        fallbacks: [
          'Segoe UI',
          'Helvetica Neue',
          'Arial',
          'Noto Sans',
          'Liberation Sans',
        ],
      },
    ],
  },

  echarts: {
    renderer: 'canvas',
    charts: ['BarChart', 'LineChart', 'CustomChart'],
    components: [
      'TooltipComponent',
      'LegendComponent',
      'GridComponent',
      'TitleComponent',
      'DataZoomComponent',
      'MarkLineComponent',
    ],
  },

  routeRules: {
    ...(dataApiUpstream
      ? {
          '/_dev/data-api/**': {
            proxy: `${dataApiUpstream.origin}/**`,
          },
        }
      : {}),
    ...(() => {
      const localePrefixes = i18nLocales
        .filter((locale) => locale.code !== defaultLocale)
        .map((locale) => `/${locale.code}`)

      type I18nRouteRule = {
        prerender?: boolean
        ssr?: boolean
        headers?: Record<string, string>
      }

      const buildLocalizedRules = (paths: string[], rule: I18nRouteRule) =>
        Object.fromEntries(
          paths.flatMap((path) =>
            [
              path,
              ...localePrefixes.map((prefix) =>
                path === '/' ? prefix : `${prefix}${path}`
              ),
            ].map((route) => [route, rule])
          )
        )

      return {
        '/_i18n/**': {
          headers: i18nMessages,
        },
        '/sitemap_index.xml': {
          headers: sitemapHeaders,
        },
        '/__sitemap__/**': {
          headers: sitemapHeaders,
        },
        ...buildLocalizedRules(
          [
            '/',
            '/import',
            '/tracker',
            '/global',
            '/stats',
            '/wardrobe',
            '/eurekas',
          ],
          {
            headers: pageTheme,
          }
        ),
        ...buildLocalizedRules(
          [
            '/banners/**',
            '/outfits/**',
            '/items/**',
            '/makeups/**',
            '/momo/**',
            '/props/**',
          ],
          {
            headers: pageThemeNoTag,
          }
        ),
        ...buildLocalizedRules(
          [
            '/banners',
            '/outfits',
            '/items',
            '/makeups',
            '/momo',
            '/props',
            '/global/**',
            '/timeline',
            '/tierlist',
            '/search',
            '/random',
            '/lookbook',
            '/vanity',
            '/create',
            ...SEO_BANNER_LIST_PATHS,
            ...SEO_OUTFIT_LIST_PATHS,
            ...SEO_ITEM_LIST_PATHS,
            ...SEO_MAKEUP_LIST_PATHS,
            ...SEO_MOMO_LIST_PATHS,
            ...SEO_PROP_LIST_PATHS,
          ],
          {
            headers: pageThemeQuery,
          }
        ),
        ...buildLocalizedRules(
          [
            '/error',
            '/faq',
            '/about',
            '/login',
            '/profile',
            '/quiz',
            '/feedback',
            '/guideline',
            '/contact',
            '/og-preview',
          ],
          {
            headers: pageStatic,
            ssr: false,
          }
        ),
        ...buildLocalizedRules(
          [
            '/confirm',
            '/ranking',
            '/ranking/1x',
            '/ranking/2x',
            '/vote',
            '/vote/1x',
            '/vote/2x',
          ],
          {
            headers: getCacheHeaders('page', 'noStore'),
            ssr: false,
          }
        ),
        ...buildLocalizedRules(['/ranking/**', '/vote/**'], {
          headers: getCacheHeaders('page', 'noStore'),
        }),
      }
    })(),
  },

  nitro: {
    preset: 'netlify',
    future: {
      nativeSWR: true,
    },
    prerender: {
      autoSubfolderIndex: false,
    },
  },

  compatibilityDate: '2025-10-01',

  experimental: {
    appManifest: false,
  },

  vite: {
    plugins: [
      tailwindcss(),
      Components({
        resolvers: [NaiveUiResolver()],
        dts: true,
      }),
    ],
    build: {
      chunkSizeWarningLimit: 1000,
    },
    optimizeDeps: {
      include: [
        'echarts',
        'echarts/core',
        'echarts/charts',
        'echarts/components',
        'echarts/renderers',
        '@fingerprintjs/fingerprintjs',
        '@vicons/fa',
        '@vueuse/integrations/useSortable',
        '@supabase/supabase-js',
        '@zumer/snapdom',
        'fflate',
        'idb',
        'snappyjs',
        'sortablejs',
        'fuse.js',
        'pinyin-pro',
        // Naive UI is served file by file in dev; without these its libraries
        // add over a thousand requests to every page load.
        'naive-ui > date-fns',
        'naive-ui > date-fns/locale',
        'naive-ui > date-fns-tz',
        'naive-ui > lodash-es',
      ],
    },
  },

  sentry: {
    org: 'dastrokes',
    project: 'gongeous',
    sourcemaps: {
      disable: true,
    },

    telemetry: false,
    enabled: process.env.NODE_ENV === 'production',
  },

  sourcemap: false,
})
