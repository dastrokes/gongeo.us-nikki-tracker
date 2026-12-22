<template>
  <section
    ref="compendiumSectionRef"
    class="grid scroll-mt-16 gap-10 px-4 sm:gap-14 sm:px-0 lg:grid-cols-2 lg:gap-6"
  >
    <div
      ref="compendiumRef"
      class="discover-column flex min-w-0 flex-col"
    >
      <div class="mb-3 flex min-h-11 items-center sm:mb-4">
        <h2 class="text-2xl font-semibold text-slate-900 dark:text-slate-50">
          {{ $t('navigation.compendium') }}
        </h2>
      </div>

      <button
        type="button"
        class="mb-4 flex min-h-11 w-full min-w-0 cursor-pointer items-center gap-3 rounded-xl border border-[#DDD2E8] bg-white/80 px-3 py-2.5 text-left text-sm text-slate-600 transition-colors hover:border-rose-300 hover:bg-white focus-visible:ring-2 focus-visible:ring-rose-500/70 focus-visible:outline-hidden dark:border-[#3A3858] dark:bg-slate-950/30 dark:text-slate-400 dark:hover:border-rose-300/30 dark:hover:bg-slate-900/45"
        :aria-label="$t('default.search.placeholder')"
        aria-haspopup="dialog"
        aria-controls="global-search-overlay"
        :aria-expanded="isSearchOpen"
        @click="openSearch"
      >
        <n-icon
          size="18"
          class="shrink-0 text-rose-500 dark:text-rose-300"
        >
          <Search />
        </n-icon>
        <span class="min-w-0 flex-1 truncate">
          {{ $t('default.search.placeholder') }}
        </span>
        <kbd
          aria-hidden="true"
          class="hidden shrink-0 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-xs font-semibold text-slate-600 sm:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
        >
          /
        </kbd>
      </button>

      <!-- One card is always open: the hovered one, or Outfits at rest.
           Five in a row are too narrow on phones, so they get two rows. -->
      <div
        class="compendium-cards grid auto-rows-[10.5rem] grid-cols-6 gap-2 sm:flex sm:aspect-5/2 sm:gap-3 lg:aspect-auto lg:flex-1"
        @pointerleave="openCompendiumKey = 'outfits'"
        @focusout="openCompendiumKey = 'outfits'"
      >
        <NuxtLinkLocale
          v-for="column in compendiumColumns"
          :key="column.key"
          no-prefetch
          :to="column.path"
          class="compendium-card group relative col-span-2 flex min-w-0 flex-col overflow-hidden rounded-xl bg-[#F5F0FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 sm:rounded-2xl dark:bg-[#1E2035]"
          :class="{
            'is-open': openCompendiumKey === column.key,
            'max-sm:col-span-3':
              column.key === 'outfits' || column.key === 'items',
          }"
          @pointerenter="handleCompendiumEnter($event, column.key)"
          @focus="openCompendiumKey = column.key"
        >
          <span
            class="relative min-h-0 flex-1 overflow-hidden bg-slate-100 bg-[url('/images/bg.webp')] bg-cover bg-center dark:bg-slate-800"
          >
            <!-- The art keeps the open card's width, so opening only reveals more.
                 Outfit art is a full figure; zoom it to match the portraits.
                 focusY keeps each face whole when the art area is short. -->
            <span
              class="compendium-art absolute inset-y-0"
              :class="column.key === 'outfits' ? 'origin-top scale-[1.12]' : ''"
            >
              <NuxtImg
                v-if="column.imageId"
                :src="getImageSrc(column.imageType, column.imageId)"
                alt=""
                :preset="column.transparent ? 'tallLg' : undefined"
                :fit="column.transparent ? 'cover' : undefined"
                :width="column.transparent ? undefined : 200"
                loading="lazy"
                class="h-full w-full"
                :class="
                  column.imageType === 'prop'
                    ? 'object-contain'
                    : 'object-cover'
                "
                :style="{ objectPosition: `50% ${column.focusY}%` }"
                sizes="100px sm:300px"
              />
              <n-skeleton
                v-else
                class="h-full w-full rounded-none"
              />
            </span>
          </span>
          <!-- Below the art: on it, the label reads as that piece's name.
               srgb plus a base color: Firefox Android can show seams in the
               default oklab gradient while scrolling. -->
          <span
            class="relative flex min-w-0 shrink-0 justify-center bg-linear-to-b/srgb px-1 pt-4.5 pb-2 text-xs font-semibold text-slate-700 sm:text-[13px] dark:text-slate-200"
            :class="column.stripClass"
          >
            <span
              class="absolute top-0 left-1/2 flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-[0_2px_6px_rgb(15_23_42/0.12)] ring-1 dark:bg-[#2A2B45]"
              :class="column.badgeClass"
            >
              <n-icon size="14">
                <component :is="column.icon" />
              </n-icon>
            </span>
            <span class="max-w-full truncate">{{ $t(column.label) }}</span>
          </span>
          <span
            aria-hidden="true"
            class="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-black/8 transition-colors duration-300 ring-inset group-hover:ring-rose-300 sm:rounded-2xl dark:ring-white/15 dark:group-hover:ring-rose-300/50"
          />
        </NuxtLinkLocale>
      </div>
    </div>

    <div
      ref="exploreRef"
      class="discover-column flex min-w-0 flex-col"
    >
      <div class="mb-3 flex min-h-11 items-center sm:mb-4">
        <h2 class="text-2xl font-semibold text-slate-900 dark:text-slate-50">
          {{ $t('navigation.explore') }}
        </h2>
      </div>

      <!-- Feature tiles: every preview is drawn inside the same 96px height -->
      <div
        ref="featureRowRef"
        class="grid grid-cols-2 gap-3 md:grid-cols-3 lg:flex-1 lg:grid-rows-2"
      >
        <NuxtLinkLocale
          v-for="tile in featureTiles"
          :key="tile.key"
          no-prefetch
          :to="tile.path"
          class="feature-tile group flex min-h-38 flex-col overflow-hidden rounded-2xl border bg-linear-to-b transition-[border-color,box-shadow] duration-300 ease-out hover:shadow-[0_6px_18px_rgb(15_23_42/0.08)] focus-visible:ring-2 focus-visible:ring-rose-500/70 focus-visible:outline-hidden"
          :class="tile.surfaceClass"
          @pointerenter="isLeverPulling ||= tile.key === 'random'"
        >
          <span
            aria-hidden="true"
            class="flex min-h-26 flex-1 items-center justify-center pt-2"
            :class="
              tile.key === 'random'
                ? ''
                : 'transition-[scale] duration-300 ease-out will-change-transform motion-safe:group-hover:scale-[1.04]'
            "
          >
            <template v-if="shouldRenderFeatureAssets">
              <span
                v-if="tile.key === 'create'"
                class="grid h-24 w-20 grid-cols-3 gap-1"
              >
                <span
                  v-for="index in 9"
                  :key="index"
                  class="flex items-center justify-center rounded-md"
                  :class="
                    creationPreviewCardClasses[
                      (index - 1 + Math.floor((index - 1) / 3)) %
                        creationPreviewCardClasses.length
                    ]
                  "
                >
                  <n-icon size="13"><Tshirt /></n-icon>
                </span>
              </span>

              <LazyGachaponMachineSvg
                v-else-if="tile.key === 'random'"
                variant="compact"
                :pulling="isLeverPulling"
                class="h-24 w-20 shrink-0"
                @animationend="isLeverPulling = false"
              />

              <span
                v-else-if="tile.key === 'tierlist'"
                class="flex h-24 flex-col justify-between"
              >
                <span
                  v-for="(row, rowIndex) in tierPreviewRows"
                  :key="rowIndex"
                  class="flex gap-1"
                >
                  <span
                    v-for="(chipClass, chipIndex) in row"
                    :key="chipIndex"
                    class="size-3 rounded-[3px]"
                    :class="chipClass"
                  />
                </span>
              </span>

              <span
                v-else-if="tile.key === 'eurekas'"
                class="flex gap-2.5"
              >
                <n-icon
                  v-for="(variant, index) in eurekaPreviewVariants"
                  :key="index"
                  size="36"
                  :class="variant.iconClass"
                >
                  <SvgIcon
                    name="sparkles"
                    :gradient="variant.gradient"
                  />
                </n-icon>
              </span>

              <span
                v-else-if="tile.key === 'lookbook'"
                class="flex h-24 flex-col items-center justify-between"
              >
                <span
                  class="flex h-6 items-center gap-1.5 rounded-full bg-white/90 px-2.5 font-mono text-[10px] font-semibold tracking-wider text-slate-600 dark:bg-slate-950/60 dark:text-slate-300"
                >
                  <span class="size-1.5 rounded-full bg-sky-400" />
                  gongeous#
                </span>
                <span class="grid grid-cols-5 gap-1.5">
                  <span
                    v-for="(squareClass, index) in lookbookPreviewSquares"
                    :key="index"
                    class="size-4 rounded-[3px]"
                    :class="squareClass"
                  />
                </span>
              </span>

              <span
                v-else
                class="h-24 w-16 overflow-hidden rounded-xl border border-[#DDD2E8] bg-[#F5F0FA] dark:border-[#3A3858] dark:bg-[#1E2035]"
              >
                <NuxtImg
                  :src="getImageSrc('outfit', featuredOutfitId)"
                  preset="tallSm"
                  sizes="100px"
                  fit="cover"
                  loading="lazy"
                  alt=""
                  class="tile-silhouette h-full w-full object-cover object-top [--glow:rgb(0_0_0/0.25)] dark:[--glow:rgb(255_255_255/0.45)]"
                />
              </span>
            </template>
          </span>

          <span
            class="px-2 pt-1.5 pb-3 text-center text-sm/snug font-semibold text-slate-800 dark:text-slate-100"
          >
            {{ $t(tile.label) }}
          </span>
        </NuxtLinkLocale>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
  import type { OutfitKey } from '~~/data/outfits'
  import { Box, Tshirt, ListAlt, PaintBrush, Paw, Search } from '@vicons/fa'

  const props = defineProps<{ outfitKeys: OutfitKey[] }>()

  const { getImageSrc } = imageProvider()
  const { isOpen: isSearchOpen, openSearch } = useGlobalSearch()

  const compendiumSectionRef = ref<HTMLElement | null>(null)
  const featureRowRef = ref<HTMLElement | null>(null)
  const compendiumRef = ref<HTMLElement | null>(null)
  const exploreRef = ref<HTMLElement | null>(null)
  useScrollReveal(() => [compendiumRef.value, exploreRef.value])

  const { shouldRender: shouldRenderFeatureAssets } = useDeferredSectionRender(
    featureRowRef,
    {
      rootMargin: '300px',
    }
  )
  const { shouldRender: shouldLoadCompendiumPreviews } =
    useDeferredSectionRender(compendiumSectionRef, {
      rootMargin: '300px',
    })

  // ── Compendium items ───────────────────────────
  const compendiumItems = [
    {
      key: 'outfits',
      path: '/outfits',
      icon: Tshirt,
      label: 'common.outfits',
      stripClass:
        'bg-rose-100 from-rose-100 to-rose-50 dark:bg-rose-950 dark:from-rose-950 dark:to-[#1E2035]',
      badgeClass:
        'text-rose-500 ring-rose-200 dark:text-rose-300 dark:ring-rose-300/30',
    },
    {
      key: 'items',
      path: '/items',
      icon: ListAlt,
      label: 'common.items',
      stripClass:
        'bg-sky-100 from-sky-100 to-sky-50 dark:bg-sky-950 dark:from-sky-950 dark:to-[#1E2035]',
      badgeClass:
        'text-sky-500 ring-sky-200 dark:text-sky-300 dark:ring-sky-300/30',
    },
    {
      key: 'makeups',
      path: '/makeups',
      icon: PaintBrush,
      label: 'common.makeups',
      stripClass:
        'bg-fuchsia-100 from-fuchsia-100 to-fuchsia-50 dark:bg-fuchsia-950 dark:from-fuchsia-950 dark:to-[#1E2035]',
      badgeClass:
        'text-fuchsia-500 ring-fuchsia-200 dark:text-fuchsia-300 dark:ring-fuchsia-300/30',
    },
    {
      key: 'momo',
      path: '/momo',
      icon: Paw,
      label: 'default.momo',
      stripClass:
        'bg-violet-100 from-violet-100 to-violet-50 dark:bg-violet-950 dark:from-violet-950 dark:to-[#1E2035]',
      badgeClass:
        'text-violet-500 ring-violet-200 dark:text-violet-300 dark:ring-violet-300/30',
    },
    {
      key: 'props',
      path: '/props',
      icon: Box,
      label: 'common.props',
      stripClass:
        'bg-amber-100 from-amber-100 to-amber-50 dark:bg-amber-950 dark:from-amber-950 dark:to-[#1E2035]',
      badgeClass:
        'text-amber-500 ring-amber-200 dark:text-amber-300 dark:ring-amber-300/30',
    },
  ] as const

  type CompendiumKey = (typeof compendiumItems)[number]['key']

  const openCompendiumKey = ref<CompendiumKey>('outfits')

  const handleCompendiumEnter = (event: PointerEvent, key: CompendiumKey) => {
    if (event.pointerType === 'mouse') openCompendiumKey.value = key
  }

  // The catalog's landing preview has no decoration, so this one is hand-picked.
  const COMPENDIUM_PROP_ID = 1280010119

  type CompendiumPreviewImageType =
    'outfit' | 'item' | 'fullMakeup' | 'momo' | 'prop'

  // ── Previews and outfit silhouette ─────────────
  const catalogManifest = useCatalogManifest()
  const compendiumPreview = shallowRef<CatalogLandingPreviewSet | null>(null)

  const loadCompendiumPreview = async () => {
    let manifest: CatalogIndexManifestResponse

    try {
      manifest = await catalogManifest.load()
    } catch {
      return
    }

    compendiumPreview.value = manifest.landingPreview
  }

  watch(
    shouldLoadCompendiumPreviews,
    (shouldLoad) => {
      if (import.meta.client && shouldLoad) {
        void loadCompendiumPreview()
      }
    },
    { immediate: true }
  )

  const compendiumColumns = computed(() => {
    const preview = compendiumPreview.value
    const images: Record<
      CompendiumKey,
      {
        imageType: CompendiumPreviewImageType
        imageId: string | number | null
        transparent: boolean
        focusY: number
      }
    > = {
      outfits: {
        imageType: 'outfit',
        imageId: preview?.outfit ?? null,
        transparent: true,
        focusY: 8,
      },
      items: {
        imageType: 'item',
        imageId: preview?.item ?? null,
        transparent: false,
        focusY: 45,
      },
      makeups: {
        imageType: 'fullMakeup',
        imageId: preview?.makeup ?? null,
        transparent: false,
        focusY: 55,
      },
      momo: {
        imageType: 'momo',
        imageId: preview?.momo ?? null,
        transparent: true,
        focusY: 15,
      },
      props: {
        imageType: 'prop',
        imageId: COMPENDIUM_PROP_ID,
        transparent: false,
        focusY: 50,
      },
    }

    return compendiumItems.map((item) => ({ ...item, ...images[item.key] }))
  })

  const featuredOutfitId = useState<OutfitKey>(
    'landing-featured-outfit-id',
    () => {
      const index = Math.floor(Math.random() * props.outfitKeys.length)
      return props.outfitKeys[index] as OutfitKey
    }
  )

  // ── Feature tiles ──────────────────────────────
  // Stays on until the pull finishes, so leaving early does not snap it back.
  const isLeverPulling = ref(false)
  const featureTiles = [
    {
      key: 'create',
      path: '/create',
      label: 'navigation.creation_hub',
      surfaceClass:
        'border-rose-200/70 from-rose-100/80 to-rose-50/40 hover:border-rose-300 dark:border-rose-300/15 dark:from-rose-950/60 dark:to-[#1E2035] dark:hover:border-rose-300/40',
    },
    {
      key: 'random',
      path: '/random',
      label: 'search_page.lucky_machine_title',
      surfaceClass:
        'border-violet-200/70 from-violet-100/80 to-violet-50/40 hover:border-violet-300 dark:border-violet-300/15 dark:from-violet-950/60 dark:to-[#1E2035] dark:hover:border-violet-300/40',
    },
    {
      key: 'tierlist',
      path: '/tierlist',
      label: 'navigation.tierlist',
      surfaceClass:
        'border-amber-200/70 from-amber-100/70 to-amber-50/40 hover:border-amber-300 dark:border-amber-300/15 dark:from-amber-950/50 dark:to-[#1E2035] dark:hover:border-amber-300/40',
    },
    {
      key: 'eurekas',
      path: '/eurekas',
      label: 'navigation.eurekas',
      surfaceClass:
        'border-sky-200/70 from-sky-100/80 to-sky-50/40 hover:border-sky-300 dark:border-sky-300/15 dark:from-sky-950/60 dark:to-[#1E2035] dark:hover:border-sky-300/40',
    },
    {
      key: 'lookbook',
      path: '/lookbook',
      label: 'navigation.lookbook',
      surfaceClass:
        'border-teal-200/70 from-teal-100/70 to-teal-50/40 hover:border-teal-300 dark:border-teal-300/15 dark:from-teal-950/60 dark:to-[#1E2035] dark:hover:border-teal-300/40',
    },
    {
      key: 'quiz',
      path: '/quiz',
      label: 'quiz.title',
      surfaceClass:
        'border-fuchsia-200/70 from-fuchsia-100/70 to-fuchsia-50/40 hover:border-fuchsia-300 dark:border-fuchsia-300/15 dark:from-fuchsia-950/50 dark:to-[#1E2035] dark:hover:border-fuchsia-300/40',
    },
  ] as const

  const creationPreviewCardClasses = [
    'bg-white/85 text-rose-400 dark:bg-white/8 dark:text-rose-300',
    'bg-white/85 text-indigo-400 dark:bg-white/8 dark:text-indigo-300',
    'bg-white/85 text-amber-500 dark:bg-white/8 dark:text-amber-300',
  ] as const

  // ── Tier preview ───────────────────────────────
  const tierPreviewRows = [
    [
      'bg-red-500/90',
      'bg-red-500/80',
      'bg-red-500/70',
      'bg-red-500/60',
      'bg-red-500/50',
    ],
    [
      'bg-orange-500/90',
      'bg-orange-500/80',
      'bg-orange-500/70',
      'bg-orange-500/60',
      'bg-orange-500/50',
      'bg-orange-500/40',
    ],
    [
      'bg-yellow-500/90',
      'bg-yellow-500/80',
      'bg-yellow-500/70',
      'bg-yellow-500/60',
      'bg-yellow-500/50',
      'bg-yellow-500/40',
      'bg-yellow-500/30',
    ],
    [
      'bg-emerald-500/90',
      'bg-emerald-500/80',
      'bg-emerald-500/70',
      'bg-emerald-500/60',
      'bg-emerald-500/50',
      'bg-emerald-500/40',
    ],
    [
      'bg-cyan-500/90',
      'bg-cyan-500/80',
      'bg-cyan-500/70',
      'bg-cyan-500/60',
      'bg-cyan-500/50',
    ],
    [
      'bg-gray-500/90',
      'bg-gray-500/80',
      'bg-gray-500/70',
      'bg-gray-500/60',
      'bg-gray-500/50',
      'bg-gray-500/40',
    ],
  ] as const

  const eurekaPreviewVariants: ReadonlyArray<{
    iconClass: string
    gradient?: 'iridescent'
  }> = [
    {
      iconClass: 'text-yellow-400 dark:text-yellow-300',
    },
    {
      iconClass: 'text-blue-400 dark:text-blue-300',
    },
    {
      iconClass:
        'drop-shadow-[0_0_4px_rgba(217,70,239,0.55)] dark:drop-shadow-[0_0_5px_rgba(34,211,238,0.6)]',
      gradient: 'iridescent',
    },
  ]

  const lookbookPreviewColors = [
    'bg-amber-500/80',
    'bg-sky-500/80',
    'bg-teal-500/80',
  ] as const
  const lookbookPreviewSquares = Array.from(
    { length: 15 },
    (_, index) => lookbookPreviewColors[index % lookbookPreviewColors.length]
  )
</script>

<style scoped>
  .compendium-cards {
    container-type: inline-size;
  }

  .compendium-card {
    flex: 1 1 0%;
    /* No long tail: widths snap to whole pixels, so a slow finish creeps. */
    transition: flex-grow 320ms cubic-bezier(0.25, 0.46, 0.45, 0.94);
  }

  .compendium-card.is-open {
    flex-grow: 1.7;
  }

  .compendium-art {
    width: 100%;
  }

  /* 1.7 of 5.7 shares: the open card's width, gaps aside. */
  @media (min-width: 40rem) {
    .compendium-art {
      left: 50%;
      width: 29.8cqw;
      margin-left: -14.9cqw;
    }
  }

  /* A small version of the quiz: black art with a glow on the panel color. */
  .tile-silhouette {
    filter: brightness(0) drop-shadow(0 0 5px var(--glow));
    /* The whole figure, enlarged just enough to hide the art's cut edges. */
    transform: scale(1.06);
    transform-origin: 50% 20%;
    transition: filter 500ms ease;
  }

  @media (hover: hover) {
    .feature-tile:hover .tile-silhouette {
      filter: brightness(1) drop-shadow(0 0 5px var(--glow));
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .compendium-card,
    .tile-silhouette {
      transition: none;
    }
  }
</style>
