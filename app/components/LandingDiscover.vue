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
           Six in a row are too narrow on phones, so they get two rows. -->
      <div
        class="compendium-cards grid grid-cols-3 gap-2 sm:flex sm:aspect-5/2 lg:aspect-auto lg:flex-1"
        @pointerleave="openCompendiumKey = 'outfits'"
        @focusout="openCompendiumKey = 'outfits'"
      >
        <NuxtLinkLocale
          v-for="column in compendiumColumns"
          :key="column.key"
          no-prefetch
          :to="column.path"
          class="compendium-card group relative flex min-w-0 flex-col overflow-hidden rounded-xl bg-[#F5F0FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 sm:rounded-2xl dark:bg-[#1E2035]"
          :class="{ 'is-open': openCompendiumKey === column.key }"
          @pointerenter="handleCompendiumEnter($event, column.key)"
          @focus="openCompendiumKey = column.key"
        >
          <span
            class="relative min-h-0 overflow-hidden bg-slate-100 bg-[url('/images/bg.webp')] bg-cover bg-center max-sm:aspect-3/4 sm:flex-1 dark:bg-slate-800"
          >
            <!-- The art keeps the open card's width, so opening only reveals more.
                 Outfit art is a full figure; zoom it to match the portraits.
                 focusY keeps each face whole when the art area is short.
                 On phones the art area is nearly as tall as the art itself. -->
            <span
              class="compendium-art absolute inset-y-0"
              :class="{
                'origin-top scale-[1.12]': column.key === 'outfits',
                'max-sm:scale-120': column.contain,
              }"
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
                :class="column.contain ? 'object-contain' : 'object-cover'"
                :style="{ objectPosition: `50% ${column.focusY}%` }"
                sizes="200px sm:300px"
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
            class="relative flex min-w-0 shrink-0 justify-center bg-linear-to-b/srgb px-1 pt-4.5 pb-2 text-xs font-semibold text-slate-700 sm:px-0 sm:text-[13px] lg:max-xl:text-[11px] lg:max-xl:tracking-tight dark:text-slate-200"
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

      <!-- Feature tiles: every preview sits in the same 112 x 96px frame and is
           drawn in its tile's one hue. -->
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
          :class="[
            tile.surfaceClass,
            { 'is-playing': playingTiles.has(tile.key) },
          ]"
          @pointerenter="playingTiles.add(tile.key)"
          @animationend="playingTiles.delete(tile.key)"
        >
          <span
            aria-hidden="true"
            class="flex shrink-0 justify-center pt-3"
          >
            <span
              class="flex h-24 w-28 items-center justify-center overflow-hidden rounded-xl bg-white/80 ring-1 dark:bg-slate-950/35"
              :class="tile.frameClass"
            >
              <template v-if="shouldRenderFeatureAssets">
                <!-- The Makeups card's look and a palette -->
                <span
                  v-if="tile.key === 'vanity'"
                  class="flex h-full w-full items-center"
                >
                  <span
                    class="h-full w-15 shrink-0 overflow-hidden bg-fuchsia-100/70 dark:bg-fuchsia-400/10"
                  >
                    <NuxtImg
                      v-if="compendiumPreview?.makeup"
                      :src="getImageSrc('fullMakeup', compendiumPreview.makeup)"
                      width="200"
                      sizes="100px"
                      loading="lazy"
                      alt=""
                      class="beauty-lab-face h-full w-full object-cover"
                    />
                  </span>
                  <span
                    class="grid flex-1 grid-cols-2 justify-items-center gap-y-2 px-1.5"
                  >
                    <span
                      v-for="(swatchClass, index) in beautyLabSwatchClasses"
                      :key="index"
                      class="size-4.5 rounded-full"
                      :class="[swatchClass, index === 2 ? 'tile-swatch' : '']"
                    />
                  </span>
                </span>

                <span
                  v-else-if="tile.key === 'create'"
                  class="grid grid-cols-3 gap-1"
                >
                  <span
                    v-for="index in 9"
                    :key="index"
                    class="flex h-6 w-7 items-center justify-center rounded-md"
                    :class="
                      index % 2
                        ? 'bg-sky-100 text-sky-500 dark:bg-sky-400/15 dark:text-sky-300'
                        : 'bg-sky-300 text-white dark:bg-sky-400/45 dark:text-sky-50'
                    "
                  >
                    <n-icon
                      size="13"
                      :class="index === 5 ? 'tile-shirt' : ''"
                      ><Tshirt
                    /></n-icon>
                  </span>
                </span>

                <LazyGachaponMachineSvg
                  v-else-if="tile.key === 'random'"
                  variant="compact"
                  :pulling="playingTiles.has('random')"
                  class="h-22 w-18 shrink-0"
                />

                <span
                  v-else-if="tile.key === 'tierlist'"
                  class="flex flex-col gap-1"
                >
                  <span
                    v-for="row in tierPreviewRows"
                    :key="row.tier"
                    class="flex gap-1"
                  >
                    <span
                      class="flex h-4.5 w-5 items-center justify-center rounded-[5px] text-[10px] font-bold"
                      :class="row.labelClass"
                    >
                      {{ row.tier }}
                    </span>
                    <span
                      v-for="index in row.count"
                      :key="index"
                      class="size-4.5 rounded-[5px] bg-amber-100 dark:bg-amber-400/15"
                      :class="
                        row.tier === 'B' && index === 3 ? 'tile-chip' : ''
                      "
                    />
                  </span>
                </span>

                <span
                  v-else-if="tile.key === 'lookbook'"
                  class="flex flex-col items-center gap-2"
                >
                  <span
                    class="flex h-5.5 w-23 items-center justify-center rounded-full bg-teal-100 font-mono text-[10px] font-semibold tracking-wider text-teal-600 dark:bg-teal-400/15 dark:text-teal-200"
                  >
                    <span class="tile-code">gongeous#</span>
                  </span>
                  <span class="grid grid-cols-4 gap-1">
                    <span
                      v-for="index in 8"
                      :key="index"
                      class="size-5 rounded-[5px]"
                      :class="
                        lookbookPreviewClasses[
                          index % lookbookPreviewClasses.length
                        ]
                      "
                    />
                  </span>
                </span>

                <!-- The silhouette and its answers -->
                <span
                  v-else
                  class="flex h-full w-full items-center gap-2 pr-2.5"
                >
                  <span
                    class="h-full w-15 shrink-0 overflow-hidden bg-rose-100/70 dark:bg-rose-400/10"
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
                  <span class="flex flex-1 flex-col gap-1.5">
                    <span
                      v-for="index in 4"
                      :key="index"
                      class="h-3 rounded-full"
                      :class="
                        index === 2
                          ? 'bg-rose-400 dark:bg-rose-400/80'
                          : 'bg-rose-100 dark:bg-rose-400/15'
                      "
                    />
                  </span>
                </span>
              </template>
            </span>
          </span>

          <span
            class="flex flex-1 items-center justify-center px-2 py-2 text-center text-sm/snug font-semibold text-slate-800 dark:text-slate-100"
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
  import SvgIcon from '~/components/SvgIcon.vue'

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
  const EurekaIcon = () => h(SvgIcon, { name: 'sparkles' })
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
    {
      key: 'eurekas',
      path: '/eurekas',
      icon: EurekaIcon,
      label: 'common.eurekas',
      stripClass:
        'bg-teal-100 from-teal-100 to-teal-50 dark:bg-teal-950 dark:from-teal-950 dark:to-[#1E2035]',
      badgeClass:
        'text-teal-500 ring-teal-200 dark:text-teal-300 dark:ring-teal-300/30',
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
    'outfit' | 'item' | 'fullMakeup' | 'momo' | 'prop' | 'eureka'

  // ── Previews and outfit silhouette ─────────────
  const catalogManifest = useCatalogManifest()
  const compendiumPreview = shallowRef<CatalogLandingPreviewSet | null>(null)
  // It has no Eureka either; the newest one comes from its own small catalog.
  const eurekaCatalog = useEurekaCatalog()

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
        eurekaCatalog.load().catch(() => undefined)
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
        contain?: boolean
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
        contain: true,
        focusY: 50,
      },
      eurekas: {
        imageType: 'eureka',
        // On 5-star sets the last color is the iridescent one.
        imageId: eurekaCatalog.entries.value[0]?.colors.at(-1)?.id ?? null,
        transparent: false,
        contain: true,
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
  // Hovering plays one small motion per tile. A tile stays here until its motion
  // finishes, so leaving early does not snap it back.
  const playingTiles = reactive(new Set<string>())

  // Hues follow the compendium where the subject matches: makeup is fuchsia and
  // outfits are rose.
  const featureTiles = [
    {
      key: 'vanity',
      path: '/vanity',
      label: 'studio.title',
      surfaceClass:
        'border-fuchsia-200/70 from-fuchsia-100/80 to-fuchsia-50/40 hover:border-fuchsia-300 dark:border-fuchsia-300/15 dark:from-fuchsia-950/60 dark:to-[#1E2035] dark:hover:border-fuchsia-300/40',
      frameClass: 'ring-fuchsia-200/80 dark:ring-fuchsia-300/20',
    },
    {
      key: 'create',
      path: '/create',
      label: 'navigation.creation_hub',
      surfaceClass:
        'border-sky-200/70 from-sky-100/80 to-sky-50/40 hover:border-sky-300 dark:border-sky-300/15 dark:from-sky-950/60 dark:to-[#1E2035] dark:hover:border-sky-300/40',
      frameClass: 'ring-sky-200/80 dark:ring-sky-300/20',
    },
    {
      key: 'random',
      path: '/random',
      label: 'search_page.lucky_machine_title',
      surfaceClass:
        'border-violet-200/70 from-violet-100/80 to-violet-50/40 hover:border-violet-300 dark:border-violet-300/15 dark:from-violet-950/60 dark:to-[#1E2035] dark:hover:border-violet-300/40',
      frameClass: 'ring-violet-200/80 dark:ring-violet-300/20',
    },
    {
      key: 'tierlist',
      path: '/tierlist',
      label: 'navigation.tierlist',
      surfaceClass:
        'border-amber-200/70 from-amber-100/80 to-amber-50/40 hover:border-amber-300 dark:border-amber-300/15 dark:from-amber-950/60 dark:to-[#1E2035] dark:hover:border-amber-300/40',
      frameClass: 'ring-amber-200/80 dark:ring-amber-300/20',
    },
    {
      key: 'lookbook',
      path: '/lookbook',
      label: 'navigation.lookbook',
      surfaceClass:
        'border-teal-200/70 from-teal-100/80 to-teal-50/40 hover:border-teal-300 dark:border-teal-300/15 dark:from-teal-950/60 dark:to-[#1E2035] dark:hover:border-teal-300/40',
      frameClass: 'ring-teal-200/80 dark:ring-teal-300/20',
    },
    {
      key: 'quiz',
      path: '/quiz',
      label: 'quiz.title',
      surfaceClass:
        'border-rose-200/70 from-rose-100/80 to-rose-50/40 hover:border-rose-300 dark:border-rose-300/15 dark:from-rose-950/60 dark:to-[#1E2035] dark:hover:border-rose-300/40',
      frameClass: 'ring-rose-200/80 dark:ring-rose-300/20',
    },
  ] as const

  const beautyLabSwatchClasses = [
    'bg-fuchsia-100 dark:bg-fuchsia-400/15',
    'bg-fuchsia-200 dark:bg-fuchsia-400/35',
    'bg-fuchsia-400 dark:bg-fuchsia-400/80',
    'bg-fuchsia-100 dark:bg-fuchsia-400/15',
    'bg-fuchsia-200 dark:bg-fuchsia-400/35',
    'bg-fuchsia-300 dark:bg-fuchsia-400/55',
  ] as const

  const tierPreviewRows = [
    {
      tier: 'S',
      count: 3,
      labelClass: 'bg-amber-500 text-white dark:bg-amber-400/80',
    },
    {
      tier: 'A',
      count: 2,
      labelClass: 'bg-amber-400 text-white dark:bg-amber-400/60',
    },
    {
      tier: 'B',
      count: 3,
      labelClass: 'bg-amber-300 text-white dark:bg-amber-400/45',
    },
    {
      tier: 'C',
      count: 1,
      labelClass:
        'bg-amber-200 text-amber-600 dark:bg-amber-400/30 dark:text-amber-100',
    },
  ] as const

  const lookbookPreviewClasses = [
    'bg-teal-400 dark:bg-teal-400/70',
    'bg-teal-200 dark:bg-teal-400/35',
    'bg-teal-100 dark:bg-teal-400/15',
  ] as const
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

  /* 1.7 of 6.7 shares: the open card's width, gaps aside. */
  @media (min-width: 40rem) {
    .compendium-art {
      left: 50%;
      width: 25.4cqw;
      margin-left: -12.7cqw;
    }
  }

  /* Closer than the Makeups card, which shows the same portrait. */
  .beauty-lab-face {
    object-position: 52% 50%;
    transform: scale(1.3);
    transform-origin: 50% 65%;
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

  /* The selected shade is picked. */
  .is-playing .tile-swatch {
    animation: tile-swatch 500ms ease-in-out;
  }

  /* The middle outfit turns around once. */
  .is-playing .tile-shirt {
    animation: tile-shirt 600ms ease-in-out;
  }

  /* A piece tries the empty spot one tier up. */
  .is-playing .tile-chip {
    animation: tile-chip 800ms ease-in-out;
  }

  /* The code is typed, one of its nine characters at a time. */
  .is-playing .tile-code {
    animation: tile-code 600ms steps(9);
  }

  @keyframes tile-swatch {
    50% {
      transform: scale(1.18);
    }
  }

  @keyframes tile-shirt {
    to {
      transform: rotateY(360deg);
    }
  }

  /* One row: an 18px chip and a 4px gap. */
  @keyframes tile-chip {
    35%,
    60% {
      transform: translateY(-22px);
    }
  }

  @keyframes tile-code {
    from {
      clip-path: inset(0 100% 0 0);
    }
    to {
      clip-path: inset(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .feature-tile :is(.tile-swatch, .tile-shirt, .tile-chip, .tile-code) {
      animation: none;
    }

    .compendium-card,
    .tile-silhouette {
      transition: none;
    }
  }
</style>
