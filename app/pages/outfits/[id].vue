<template>
  <div class="mx-auto max-w-7xl space-y-2 sm:space-y-4">
    <CompendiumBrowseNav
      entity="outfit"
      :entity-id="outfitId"
    />
    <!-- Loading State -->
    <n-card
      v-if="loading"
      size="small"
      class="rounded-xl p-0 sm:p-2"
      content-class="p-2 sm:p-4"
    >
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-[200px_1fr] lg:gap-6">
        <!-- Image Skeleton -->
        <div class="flex justify-center lg:justify-start">
          <div
            class="relative aspect-2/3 w-full max-w-50 overflow-hidden rounded-lg"
          >
            <n-skeleton
              :sharp="false"
              class="h-full w-full"
            />
          </div>
        </div>

        <!-- Info Skeleton -->
        <div class="space-y-3">
          <div class="space-y-2">
            <h1
              v-if="outfitName"
              class="text-xl leading-tight font-bold sm:text-2xl"
            >
              {{ outfitName }}
            </h1>
            <n-skeleton
              v-else
              text
              width="60%"
              height="32px"
            />
            <n-skeleton
              width="60px"
              height="24px"
              :sharp="false"
              class="rounded-full"
            />
          </div>
          <n-skeleton
            text
            :repeat="2"
          />

          <!-- Items Skeleton -->
          <div class="space-y-2">
            <n-skeleton
              text
              width="60px"
              height="20px"
            />
            <div
              class="grid grid-cols-5 gap-2 sm:grid-cols-6 md:grid-cols-7 lg:grid-cols-8 xl:grid-cols-10"
            >
              <div
                v-for="i in 10"
                :key="i"
                class="aspect-square"
              >
                <n-skeleton
                  :sharp="false"
                  class="h-full w-full rounded-lg"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </n-card>

    <!-- Error State -->
    <n-card
      v-else-if="error"
      size="small"
      class="rounded-xl p-0 sm:p-2"
      content-class="p-2 sm:p-4"
    >
      <h1 class="sr-only">{{ $t('compendium.error_title') }}</h1>
      <n-result
        size="small"
        status="error"
        :title="$t('compendium.error_title')"
        :description="$t('compendium.error_description')"
      >
        <template #footer>
          <n-space>
            <n-button
              type="primary"
              @click="retryFetch"
            >
              {{ $t('common.retry') }}
            </n-button>
            <n-button @click="navigateToList">
              {{ $t('compendium.back_to_list') }}
            </n-button>
          </n-space>
        </template>
      </n-result>
    </n-card>

    <!-- Outfit Detail Content -->
    <template v-else-if="outfit">
      <!-- Outfit Header Card -->
      <n-card
        size="small"
        class="rounded-xl p-0 sm:p-2"
        content-class="p-2 sm:p-4"
      >
        <div class="grid grid-cols-1 gap-4 lg:grid-cols-[auto_1fr] lg:gap-6">
          <!-- Outfit Image -->
          <div class="flex items-start justify-center lg:justify-start">
            <div class="group relative w-50 max-w-full shrink-0">
              <OutfitCard
                :outfit-id="outfit.id"
                :quality="outfit.quality"
                :name="outfitName"
                size="md"
                :show-info="false"
                class="w-full shadow-lg"
              />
              <CatalogImageViewer
                :src="getImageSrc('outfit', outfit.id)"
                :alt="outfitName"
                :quality="outfit.quality"
                :width="448"
                :height="656"
              />
            </div>
          </div>

          <!-- Outfit Info -->
          <div class="space-y-4">
            <div class="flex flex-col gap-4 xl:flex-row xl:items-start">
              <div class="min-w-0 flex-1 space-y-3">
                <div class="flex flex-wrap items-center gap-2">
                  <h1 class="text-xl leading-tight font-bold sm:text-2xl">
                    {{ outfitName }}
                  </h1>
                  <NuxtLinkLocale
                    :to="outfitQualityListLocation"
                    class="transition-opacity hover:opacity-80"
                  >
                    <n-tag
                      :color="getQualityTextTheme(outfit.quality)"
                      :bordered="false"
                      round
                      size="small"
                      class="cursor-pointer"
                    >
                      <QualityLabel
                        :quality="outfit.quality"
                        icon-class="text-xs"
                      />
                    </n-tag>
                  </NuxtLinkLocale>
                  <WardrobeStatusBadge
                    v-if="wardrobeInitialized && currentOutfitWardrobeStatus"
                    :status="currentOutfitWardrobeStatus"
                    :owned="outfitProgress.owned"
                    :total="outfitProgress.total"
                    :quality="outfit.quality"
                    :evo-level="currentOutfitDisplayEvoLevel"
                    :glow-up-owned="currentOutfitDisplayGlowUpOwned"
                  />
                  <WardrobeOwnedButton
                    v-if="wardrobeInitialized"
                    :owned="currentOutfitActionOwned"
                    :disabled="!isWardrobeReady || outfitItems.length === 0"
                    :loading="wardrobeSaving"
                    :quality="outfit.quality"
                    :evo-level="currentOutfitDisplayEvoLevel"
                    :ownership-tier="getOwnershipTier('outfit', outfitId)"
                    :menu-options="outfitVariationMarkOptions"
                    variant="overlay"
                    @toggle="toggleCurrentOutfitOwned"
                    @menu-select="markCurrentOutfitVariantOwned"
                  />
                </div>

                <div class="flex flex-wrap gap-2">
                  <NuxtLinkLocale
                    v-for="label in outfitStyleLabels"
                    :key="`style-${label}`"
                    :to="outfitStyleListLocation"
                    class="transition-opacity hover:opacity-80"
                  >
                    <n-tag
                      size="small"
                      :bordered="false"
                      type="default"
                      :color="getStyleTagTheme(outfitStyleKey)"
                      class="cursor-pointer text-xs font-semibold shadow-[inset_0_-2px_0_rgba(0,0,0,0.18)]"
                    >
                      {{ label }}
                    </n-tag>
                  </NuxtLinkLocale>
                  <template
                    v-for="label in outfitLabelTags"
                    :key="`label-${label.text}`"
                  >
                    <NuxtLinkLocale
                      v-if="label.tagKey"
                      :to="getOutfitTagListLocation(label.tagKey)"
                      class="transition-opacity hover:opacity-80"
                    >
                      <n-tag
                        size="small"
                        type="default"
                        :color="label.theme"
                        round
                        class="cursor-pointer text-xs font-semibold"
                      >
                        {{ label.text }}
                      </n-tag>
                    </NuxtLinkLocale>
                    <n-tag
                      v-else
                      size="small"
                      type="default"
                      :color="label.theme"
                      round
                      class="text-xs font-semibold"
                    >
                      {{ label.text }}
                    </n-tag>
                  </template>
                </div>

                <div class="flex flex-wrap gap-2">
                  <NuxtLinkLocale
                    v-if="outfitVersionDisplay"
                    :to="outfitVersionListLocation"
                    class="transition-opacity hover:opacity-80"
                  >
                    <n-tag
                      type="default"
                      :bordered="false"
                      round
                      size="small"
                      class="cursor-pointer"
                    >
                      {{ outfitVersionDisplay }}
                    </n-tag>
                  </NuxtLinkLocale>
                  <NuxtLinkLocale
                    v-if="outfitObtainLabel && outfitObtainType != null"
                    :to="outfitSourceListLocation"
                    class="transition-opacity hover:opacity-80"
                  >
                    <n-tag
                      type="default"
                      :bordered="false"
                      round
                      size="small"
                      class="cursor-pointer"
                    >
                      {{ outfitObtainLabel }}
                    </n-tag>
                  </NuxtLinkLocale>
                  <SourceDetailTags :lines="outfitSourceLines" />
                  <NuxtLinkLocale
                    v-for="ability in outfitAbilities"
                    :key="`ability-${ability.effectId}`"
                    :to="{ path: '/outfits', query: { ability: ability.type } }"
                    class="transition-opacity hover:opacity-80"
                  >
                    <n-tag
                      type="default"
                      :bordered="false"
                      round
                      size="small"
                      class="cursor-pointer"
                    >
                      {{ ability.name }}
                    </n-tag>
                  </NuxtLinkLocale>
                </div>

                <div
                  v-if="outfitDescription"
                  class="text-sm leading-relaxed opacity-80"
                >
                  <p class="whitespace-pre-wrap">{{ outfitDescription }}</p>
                </div>
              </div>

              <div
                v-if="styleScores.length"
                class="w-full shrink-0 xl:w-40"
              >
                <div class="flex flex-col gap-1">
                  <div
                    v-for="score in styleScores"
                    :key="score.key"
                    class="flex items-stretch gap-2"
                  >
                    <n-tag
                      size="small"
                      :bordered="false"
                      type="default"
                      :color="score.theme"
                      class="min-w-24 justify-center text-sm font-semibold shadow-[inset_0_-2px_0_rgba(0,0,0,0.18)]"
                    >
                      {{ score.label }}
                    </n-tag>
                    <div
                      class="flex-1 rounded-md bg-black/5 px-2 py-0.5 text-right text-sm font-semibold tabular-nums opacity-80 dark:bg-white/10"
                    >
                      {{ score.value }}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div
              v-if="outfitItems.length > 0 || makeupItems.length > 0"
              class="space-y-2"
            >
              <!-- A wrapper each keeps the two sections spaced, not divided -->
              <div v-if="outfitItems.length > 0">
                <CollapseSection
                  :title="`${$t('common.items')} (${outfitItems.length})`"
                  default-open
                >
                  <div
                    ref="itemsGrid"
                    class="grid grid-cols-5 gap-1.5 sm:grid-cols-6 md:grid-cols-7 lg:grid-cols-8 xl:grid-cols-10"
                  >
                    <template
                      v-for="outfitItem in outfitItems"
                      :key="outfitItem.id"
                    >
                      <ItemCard
                        v-if="itemsSeen"
                        :item-id="outfitItem.id"
                        :quality="outfitItem.quality"
                        :type="resolveItemType(outfitItem)"
                        :name="$t(`item.${outfitItem.id}.name`)"
                        size="sm"
                      />
                      <!-- Same box as the card, so nothing shifts -->
                      <div
                        v-else
                        class="aspect-square min-h-15 xl:min-h-20"
                      />
                    </template>
                  </div>
                </CollapseSection>
              </div>
              <div v-if="makeupItems.length > 0">
                <CollapseSection
                  :title="`${$t('common.makeup')} (${makeupItems.length})`"
                >
                  <NuxtLinkLocale
                    v-for="id in studioSets"
                    :key="id"
                    :to="{ path: '/vanity', query: { set: id } }"
                    class="mb-2 inline-flex rounded-full bg-rose-50 px-3 py-1 text-sm font-medium text-rose-600 hover:underline dark:bg-rose-400/10 dark:text-rose-300"
                    >{{
                      $t('studio.try_set', { name: $t(`makeup.${id}.name`) })
                    }}</NuxtLinkLocale
                  >
                  <div
                    class="grid grid-cols-5 gap-1.5 sm:grid-cols-6 md:grid-cols-7 lg:grid-cols-8 xl:grid-cols-10"
                  >
                    <ItemCard
                      v-for="item in makeupItems"
                      :key="item.id"
                      :item-id="item.id"
                      :quality="item.quality"
                      :type="resolveItemType(item)"
                      :name="$t(`item.${item.id}.name`)"
                      :to="getMakeupDetailPath(item.id)"
                      size="sm"
                    />
                  </div>
                </CollapseSection>
              </div>
            </div>
          </div>
        </div>
      </n-card>

      <!-- Variations and Banner Grid (side by side on desktop) -->
      <div
        class="grid grid-cols-1 gap-2 sm:gap-4 lg:grid-cols-2 lg:items-stretch"
      >
        <!-- Outfit Variations Section -->
        <n-card
          v-if="outfitVariations.length > 1"
          size="small"
          class="h-full rounded-xl p-0 sm:p-2"
          content-class="p-2 sm:p-4"
        >
          <div class="mb-3 flex items-center justify-between">
            <h2 class="text-lg font-bold">
              {{ $t('common.variations') }}
            </h2>
          </div>
          <div
            class="grid grid-cols-4 gap-2 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-4 xl:grid-cols-5"
          >
            <div
              v-for="variation in outfitVariations"
              :key="variation.id"
            >
              <NuxtLinkLocale
                :to="getOutfitDetailPath(variation.id)"
                class="group block"
                :class="[
                  variation.id === outfitId
                    ? 'pointer-events-none cursor-default'
                    : 'cursor-pointer',
                ]"
              >
                <OutfitCard
                  :outfit-id="variation.id"
                  :quality="variation.quality"
                  :name="$t(`outfit.${variation.id}.name`)"
                  size="sm"
                  :show-info="false"
                  :class="[
                    'transition-all duration-200 ease-in-out group-hover:shadow-xl',
                    variation.id === outfitId ? '' : 'group-hover:scale-105',
                  ]"
                  :style="
                    variation.id === outfitId
                      ? getQualityRingStyle(variation.quality)
                      : ''
                  "
                />
              </NuxtLinkLocale>
              <div class="mt-1 text-center">
                <p class="text-xs font-medium opacity-80">
                  {{ variation.label }}
                </p>
              </div>
            </div>
          </div>
        </n-card>

        <!-- Banner Section -->
        <n-card
          v-if="inBanner"
          size="small"
          class="flex h-full flex-col rounded-xl p-0 sm:p-2"
          content-class="p-2 sm:p-4 flex flex-col h-full"
        >
          <h2 class="mb-3 text-lg font-bold">
            {{ $t('common.banner') }}
          </h2>
          <NuxtLinkLocale
            :to="getBannerDetailPath(inBanner.bannerId)"
            class="group block"
          >
            <div
              class="relative aspect-2/1 max-h-40 overflow-hidden rounded-lg shadow-md transition-all duration-200 ease-in-out group-hover:scale-[1.02]"
            >
              <NuxtImg
                :src="getImageSrc('banner', inBanner.bannerId)"
                :alt="$t(`banner.${inBanner.bannerId}.name`)"
                class="h-full w-full object-cover"
                preset="bannerThumb"
                fit="cover"
                loading="lazy"
                sizes="200px"
              />
            </div>
            <div class="mt-2">
              <p class="line-clamp-2 text-sm font-medium">
                {{ $t(`banner.${inBanner.bannerId}.name`) }}
              </p>
            </div>
          </NuxtLinkLocale>
        </n-card>
      </div>
    </template>

    <!-- Not Found State -->
    <n-card
      v-else
      size="small"
      class="rounded-xl p-0 sm:p-2"
      content-class="p-2 sm:p-4"
    >
      <h1 class="sr-only">{{ t('compendium.not_found_outfit') }}</h1>
      <n-result
        size="small"
        status="info"
        :title="t('compendium.not_found_outfit')"
        :description="t('error.404')"
      >
        <template #icon>
          <div class="flex justify-center">
            <NuxtImg
              :src="getImageSrc('emote', 'think')"
              class="mx-auto h-24 w-24 object-cover sm:h-32 sm:w-32"
              preset="iconLg"
              fit="cover"
              sizes="120px"
            />
          </div>
        </template>
        <template #footer>
          <n-button
            type="primary"
            @click="navigateToList"
          >
            {{ $t('compendium.back_to_list') }}
          </n-button>
        </template>
      </n-result>
    </n-card>
  </div>
</template>

<script setup lang="ts">
  import type { DropdownOption } from 'naive-ui'

  definePageMeta({ key: (route) => `outfit-detail-${route.params.id}` })

  type WardrobeVariantMarkKey =
    | VariantType
    | 'complete-set'
    | 'unmark-all'
    | 'mark-current-owned'
    | 'unmark-current'
  type WardrobeVariantMarkDividerKey = 'divider-glowup' | 'divider-bulk'
  type WardrobeVariantMarkOption = DropdownOption & {
    key: WardrobeVariantMarkKey | WardrobeVariantMarkDividerKey
  }

  const { t, te, locale } = useI18n()
  const message = useMessage()
  const dialog = useDialog()
  const localePath = useLocalePath()
  const requestEvent = useRequestEvent()

  // Get outfit ID from route
  const {
    entityId: outfitId,
    canonicalUrl: canonicalOutfitUrl,
    redirectToCanonicalSlug,
  } = useEntityDetailRoute(outfitSlugHelpers)

  await redirectToCanonicalSlug()

  // Composable
  const { fetchOutfitById } = useSupabaseOutfits()
  const { getImageSrc } = imageProvider()
  const catalogIndex = useCatalogIndex()
  const {
    initialized: wardrobeInitialized,
    saving: wardrobeSaving,
    canMutate: isWardrobeReady,
    ownedItemIds,
    getOutfitProgress,
    getOwnershipTier,
    markOutfitOwned,
  } = useWardrobe()
  const ownedItemIdSet = computed(() => new Set(ownedItemIds.value))

  const { load: loadItemSourceCatalog, getOutfitSourceLines } =
    useItemSourceDetails()
  if (import.meta.client) {
    void catalogIndex
      .load(['items', 'outfits', 'outfitItems', 'abilities'])
      .catch(() => undefined)
    void loadItemSourceCatalog().catch((error) => {
      console.warn(
        `Failed to load item source catalog: ${toErrorMessage(error)}`
      )
    })
  }

  const outfitVariationIds = computed(() =>
    getCatalogGroupIds(catalogIndex.index.value, 'outfit', outfitId.value)
  )
  const outfitKey = computed(() => `outfit-${outfitId.value}-${locale.value}`)

  const {
    data: outfit,
    pending: outfitPending,
    status: outfitStatus,
    error,
    refresh,
  } = await useAsyncData(
    () => outfitKey.value,
    () =>
      Number.isFinite(outfitId.value) ? fetchOutfitById(outfitId.value) : null,
    {
      default: () => null,
      lazy: true,
      server: false,
    }
  )
  const loading = computed(
    () => outfitPending.value || outfitStatus.value === 'idle'
  )

  if (
    import.meta.server &&
    requestEvent &&
    !outfitSlugHelpers.hasId(outfitId.value)
  ) {
    setResponseStatus(requestEvent, 404)
    applyPageCacheHeaders(requestEvent, 'noStore')
  }

  const resolveItemType = (item: { id: number; type?: string }) =>
    item.type ? getItemType(item.type) : getItemType(item.id)

  // Computed component items sorted by category order
  const outfitSourceLines = computed(() =>
    getOutfitSourceLines(outfitItems.value.map((item) => item.id))
  )
  const outfitItems = computed(() => {
    if (!outfit.value?.outfit_items) return []
    const items = outfit.value.outfit_items.map((oi) => oi.items)
    return sortItemsByCategory(items)
  })
  const outfitProgress = computed(() =>
    getOutfitProgress(outfitItems.value.map((item) => item.id))
  )

  // Item art starts downloading as soon as a card mounts, so the open Items
  // section mounts its cards only once it scrolls into view
  const itemsGrid = useTemplateRef<HTMLElement>('itemsGrid')
  const itemsSeen = ref(false)
  const { stop: stopItemsObserver } = useIntersectionObserver(
    itemsGrid,
    ([entry]) => {
      if (!entry?.isIntersecting) return
      itemsSeen.value = true
      stopItemsObserver()
    }
  )

  // Computed full makeup component rows sorted by canonical makeup type order
  const studioSets = computed(() =>
    (outfit.value?.makeup_outfits ?? [])
      .map((entry) => entry.makeups.id)
      .filter((id) => studioSetIds.includes(id))
  )

  const makeupItems = computed(() => {
    const components = (
      (outfit.value as OutfitWithItems | null)?.makeup_outfits || []
    ).flatMap((entry) => entry.makeups.components || [])
    const uniqueComponents = new Map(components.map((item) => [item.id, item]))
    return sortItemsByCategory(Array.from(uniqueComponents.values()))
  })

  const outfitAbilities = computed(() =>
    (
      catalogIndex.index.value?.abilitiesByOutfitId.get(outfitId.value) ?? []
    ).map((ability) => ({
      effectId: ability.effectId,
      type: String(ability.groupId),
      name: t(`ability.${ability.effectId}.name`),
    }))
  )

  const outfitStyleLabels = computed(() => {
    const styleKey = outfitStyleKey.value
    if (!styleKey) return []
    const style = STYLE_DEFINITIONS.find((s) => s.key === styleKey)
    return style ? [t(style.i18nKey)] : []
  })

  const outfitStyleKey = computed(() => {
    if (!outfit.value) return null
    return (
      outfit.value.style_key ||
      (outfit.value.props ? resolveStyleKeyFromProps(outfit.value.props) : null)
    )
  })
  const outfitStyleListLocation = computed(() => {
    const styleKey = outfitStyleKey.value
    if (!styleKey) return '/outfits'

    const slug = resolveSeoStyleSlug(styleKey)
    return slug
      ? `/outfits/style/${slug}`
      : {
          path: '/outfits',
          query: { style: styleKey },
        }
  })
  const outfitQualityListLocation = computed(() => {
    if (!outfit.value) return '/outfits'

    const slug = resolveSeoOutfitQualitySlug(outfit.value.quality)
    return slug
      ? `/outfits/quality/${slug}`
      : {
          path: '/outfits',
          query: { quality: outfit.value.quality },
        }
  })

  const styleScores = computed(() => {
    if (!outfit.value?.props) return []
    return STYLE_DEFINITIONS.map((style, index) => {
      const rawValue = outfit.value?.props?.[index]
      const value = Number(rawValue)
      return {
        key: style.key,
        label: t(style.i18nKey),
        value: Number.isFinite(value) ? value : 0,
        theme: getStyleTagTheme(style.key),
      }
    })
  })

  const outfitLabelTags = computed(() => {
    if (!outfit.value?.tags) return []
    return resolveTagI18nKeys(outfit.value.tags).map((key) => {
      const tagDef = TAG_DEFINITIONS.find((t) => t.i18nKey === key)
      return {
        text: t(key),
        theme: getLabelTagTheme(key),
        tagKey: tagDef?.key || null,
      }
    })
  })
  const getOutfitTagListLocation = (tagKey: string) => {
    const slug = resolveSeoTagSlug(tagKey)
    return slug
      ? `/outfits/tag/${slug}`
      : {
          path: '/outfits',
          query: { label: tagKey },
        }
  }

  const getVariationDisplayRank = (variantType: VariantType) => {
    if (variantType === 'base') return 0
    if (variantType === 'evo1') return 1
    if (variantType === 'evo2') return 2
    if (variantType === 'evo3') return 3
    return 4
  }

  // Computed outfit variations with labels
  const outfitVariations = computed(() => {
    if (!outfit.value) return []

    return outfitVariationIds.value
      .map((id) => ({
        id,
        quality: outfit.value!.quality,
        type: getOutfitVariantType(String(id)),
      }))
      .sort((a, b) => {
        return (
          getVariationDisplayRank(a.type) - getVariationDisplayRank(b.type) ||
          a.id - b.id
        )
      })
      .map((v) => {
        let levelKey = '1' // base
        if (v.type === 'glowup') {
          levelKey = 'glow'
        } else if (v.type === 'evo1') {
          levelKey = '2'
        } else if (v.type === 'evo2') {
          levelKey = '3'
        } else if (v.type === 'evo3') {
          levelKey = '4'
        }

        return {
          id: v.id,
          quality: v.quality,
          label: t(`banner.outfit.level.${levelKey}`),
        }
      })
  })

  // Find banner for this outfit
  const inBanner = computed(() => {
    if (!outfit.value) return null

    // Check current outfit ID
    let banner = getBannerForOutfit(String(outfit.value.id))
    if (banner) return banner

    // Check all variation IDs
    for (const variationId of outfitVariationIds.value) {
      banner = getBannerForOutfit(String(variationId))
      if (banner) return banner
    }

    return null
  })

  // Get outfit name from i18n
  const outfitName = computed(() => {
    const key = `outfit.${outfitId.value}.name`
    const name = t(key)
    // Resolve from the route ID so server HTML has the name before data loads
    return outfit.value || name !== key ? name : ''
  })
  const outfitSeoName = computed(
    () => outfitName.value || t('navigation.outfit_detail')
  )
  const outfitSeoTitle = computed(() =>
    outfitName.value
      ? `${outfitName.value} - ${t('navigation.outfit_detail')}`
      : t('navigation.outfit_detail')
  )

  const outfitVersion = computed(() => {
    if (!outfit.value) return null
    const obtainType = (outfit.value as OutfitWithItems).obtain_type
    return getVersionFromId(obtainType ?? outfit.value.id)
  })

  const outfitVersionDisplay = computed(() => {
    if (!outfitVersion.value) return null
    const key = `version.${outfitVersion.value}`
    const label = te(key) ? t(key) : null
    return label ? `${outfitVersion.value} - ${label}` : outfitVersion.value
  })
  const outfitVersionListLocation = computed(() => {
    if (!outfitVersion.value) return '/outfits'

    const slug = resolveSeoVersionSlug(outfitVersion.value)
    return slug
      ? `/outfits/version/${slug}`
      : {
          path: '/outfits',
          query: { version: outfitVersion.value },
        }
  })

  const outfitObtainType = computed(() => {
    if (!outfit.value) return null
    return (outfit.value as OutfitWithItems).obtain_type
  })

  // The quest log tab the outfit comes from, named like the source filter.
  const { ready: sourceGroupsReady, settled: sourceGroupsSettled } =
    useSourceGroupCatalog()
  const outfitSourceDetail = computed(() => {
    if (!sourceGroupsReady.value) return null
    const obtainType = outfitObtainType.value
    if (obtainType === null || obtainType === undefined) return null
    return resolveTaggedSourceDetail(
      resolveItemObtainGroupKey(outfit.value?.id, obtainType),
      outfit.value?.id,
      'outfit'
    )
  })
  const outfitObtainLabel = computed(() => {
    const obtainType = outfitObtainType.value
    if (obtainType === null || obtainType === undefined) return null
    // A quest tag waits for the quest tabs instead of showing the theme name
    // first; it falls back to the theme name if they fail to load.
    if (
      !sourceGroupsSettled.value &&
      isTaggedSourceGroup(
        resolveItemObtainGroupKey(outfit.value?.id, obtainType)
      )
    ) {
      return null
    }
    if (outfitSourceDetail.value) return t(outfitSourceDetail.value.labelKey)
    const movedKey = resolveMovedObtainGroupLabelKey(
      outfit.value?.id,
      obtainType
    )
    if (movedKey) return t(movedKey)
    const key = `obtain.${obtainType}.name`
    const translated = t(key)
    return translated !== key ? translated : `${obtainType}`
  })
  const outfitSourceListLocation = computed(() => {
    const obtainType = outfitObtainType.value
    if (obtainType === null || obtainType === undefined) {
      return '/outfits'
    }

    const groupKey = resolveItemObtainGroupKey(outfit.value?.id, obtainType)
    const slug =
      groupKey && isObtainGroupVisibleInOutfits(groupKey)
        ? resolveSeoOutfitSourceSlug(groupKey)
        : null
    if (slug && outfitSourceDetail.value) {
      return {
        path: `/outfits/source/${slug}`,
        query: { sourceDetail: outfitSourceDetail.value.key },
      }
    }
    return slug
      ? `/outfits/source/${slug}`
      : {
          path: '/outfits',
          query: { source: obtainType },
        }
  })

  // Get outfit description from database (if available in outfit_translations)
  const outfitDescription = computed(() => {
    if (!outfit.value) return ''
    // Description comes from database outfit_translations table
    // The fetchOutfitById composable should fetch this
    return (
      (outfit.value as OutfitWithItems & { description?: string })
        .description || ''
    )
  })

  // Retry fetch
  const retryFetch = () => {
    refresh()
  }

  const outfitVariationMarkOptions = computed<WardrobeVariantMarkOption[]>(
    () => {
      if (!outfit.value) return []
      if (outfit.value.quality < 4) return []

      return [
        { key: 'base', label: t('wardrobe.actions.base') },
        { key: 'evo1', label: t('banner.outfit.level.2') },
        ...(outfit.value.quality >= 5
          ? [
              {
                key: 'evo2',
                label: t('banner.outfit.level.3'),
              },
              {
                key: 'evo3',
                label: t('banner.outfit.level.4'),
              },
            ]
          : []),
        { key: 'divider-glowup', type: 'divider' },
        {
          key: 'glowup',
          owned: currentOutfitGlowUpOwned.value,
          label: t(
            currentOutfitGlowUpOwned.value
              ? 'wardrobe.actions.unmark_glowup'
              : 'wardrobe.actions.mark_glowup'
          ),
        },
        { key: 'divider-bulk', type: 'divider' },
        { key: 'complete-set', label: t('wardrobe.actions.mark_all') },
        { key: 'unmark-all', label: t('wardrobe.actions.unmark_all') },
      ]
    }
  )

  const getVariantMarkMaxRank = (key: WardrobeVariantMarkKey) => {
    if (key === 'base') return 0
    if (key === 'glowup') return 1
    if (key === 'evo1') return 2
    if (key === 'evo2') return 3
    if (key === 'evo3') return 4
    return 0
  }
  const getEvoLevel = (variantType: VariantType) => {
    if (variantType === 'evo1') return 1
    if (variantType === 'evo2') return 2
    if (variantType === 'evo3') return 3
    return null
  }
  const getCurrentOutfitGroupIds = (
    index: CatalogLocalIndex | null = catalogIndex.index.value
  ) => getCatalogGroupIds(index, 'outfit', outfitId.value)
  const getItemGroupIds = (
    itemId: number,
    index: CatalogLocalIndex | null = catalogIndex.index.value
  ) => getCatalogGroupIds(index, 'item', itemId)

  const currentOutfitEvoLevel = computed(() => {
    if (!outfit.value || outfitItems.value.length === 0) return null

    return (
      (['evo3', 'evo2', 'evo1'] as const)
        .map((variantType) => ({
          variantType,
          level: getEvoLevel(variantType),
        }))
        .find(({ variantType }) =>
          outfitItems.value.every((item) =>
            getItemGroupIds(item.id).some(
              (relatedId) =>
                getItemVariantType(relatedId) === variantType &&
                ownedItemIdSet.value.has(relatedId)
            )
          )
        )?.level ?? null
    )
  })
  const currentOutfitGlowUpItemIds = computed(() => {
    if (!outfit.value || outfitItems.value.length === 0) return []

    return normalizeWardrobeItemIds(
      outfitItems.value.flatMap((item) =>
        getItemGroupIds(item.id).filter(
          (relatedId) => getItemVariantType(relatedId) === 'glowup'
        )
      )
    )
  })
  const currentOutfitGlowUpOwned = computed(
    () =>
      currentOutfitGlowUpItemIds.value.length > 0 &&
      currentOutfitGlowUpItemIds.value.every((itemId) =>
        ownedItemIdSet.value.has(itemId)
      )
  )
  const currentOutfitEffectiveOwned = computed(
    () =>
      outfitProgress.value.status === 'owned' ||
      Boolean(currentOutfitEvoLevel.value)
  )
  const currentOutfitVariantType = computed(() =>
    getOutfitVariantType(String(outfitId.value))
  )
  const currentOutfitActionOwned = computed(() =>
    currentOutfitVariantType.value === 'base'
      ? currentOutfitEffectiveOwned.value
      : outfitProgress.value.status === 'owned'
  )
  const currentOutfitWardrobeStatus = computed(() => {
    if (currentOutfitVariantType.value === 'base') {
      if (currentOutfitEvoLevel.value) return 'evo-owned'
      if (currentOutfitGlowUpOwned.value) return 'glowup-owned'
      return outfitProgress.value.status === 'missing'
        ? null
        : outfitProgress.value.status
    }
    if (currentOutfitVariantType.value === 'glowup') {
      return outfitProgress.value.status === 'missing'
        ? null
        : outfitProgress.value.status === 'owned'
          ? 'glowup-owned'
          : outfitProgress.value.status
    }
    return outfitProgress.value.status === 'missing'
      ? null
      : outfitProgress.value.status
  })
  const currentOutfitDisplayEvoLevel = computed(() =>
    currentOutfitVariantType.value === 'base'
      ? currentOutfitEvoLevel.value
      : null
  )
  const currentOutfitDisplayGlowUpOwned = computed(
    () =>
      currentOutfitVariantType.value === 'base' &&
      currentOutfitGlowUpOwned.value
  )

  const confirmOutfitUnowned = () =>
    new Promise<boolean>((resolve) => {
      dialog.warning({
        title: t('common.confirm'),
        content: t('wardrobe.confirm.outfit_unowned', {
          count: outfitItems.value.length,
        }),
        positiveText: t('common.confirm'),
        negativeText: t('common.cancel'),
        onPositiveClick: () => resolve(true),
        onNegativeClick: () => resolve(false),
        onClose: () => resolve(false),
      })
    })

  const toggleCurrentOutfitOwned = async () => {
    const owned = !currentOutfitActionOwned.value
    if (!owned && !(await confirmOutfitUnowned())) {
      return
    }

    try {
      if (!owned && outfit.value) {
        if (currentOutfitVariantType.value !== 'base') {
          await markOutfitOwned(
            outfitItems.value.map((item) => item.id),
            false
          )
          return
        }

        const currentRank = getOutfitVariantRank(currentOutfitVariantType.value)
        const targetOutfitIds = getCurrentOutfitGroupIds().filter(
          (relatedId) =>
            getOutfitVariantRank(getOutfitVariantType(String(relatedId))) >=
            currentRank
        )

        await catalogIndex.load(['outfits', 'outfitItems'])
        const index = catalogIndex.index.value
        const itemIds = normalizeWardrobeItemIds(
          targetOutfitIds.flatMap(
            (targetOutfitId) => index?.outfitItemsById.get(targetOutfitId) ?? []
          )
        )

        if (itemIds.length > 0) {
          await markOutfitOwned(itemIds, false)
        }
        return
      }

      if (owned && currentOutfitVariantType.value !== 'base') {
        const selectedOutfitId = outfitId.value
        const selectedItemIds = outfitItems.value.map((item) => item.id)
        await catalogIndex.load(['outfits', 'outfitItems'])
        const index = catalogIndex.index.value
        const targetOutfitIds = getOutfitOwnershipMarkIds(
          index,
          selectedOutfitId
        )
        const itemIds = normalizeWardrobeItemIds(
          selectedItemIds.concat(
            targetOutfitIds.flatMap(
              (targetOutfitId) =>
                index?.outfitItemsById.get(targetOutfitId) ?? []
            )
          )
        )

        if (itemIds.length > 0) {
          await markOutfitOwned(itemIds, true)
        }
        return
      }

      await markOutfitOwned(
        outfitItems.value.map((item) => item.id),
        owned
      )
    } catch {
      message.error(t('wardrobe.error.save'))
    }
  }

  const markCurrentOutfitVariantOwned = async (key: string) => {
    if (!outfit.value) return

    try {
      const variantKey = key as WardrobeVariantMarkKey
      const relatedOutfitIds = getCurrentOutfitGroupIds()
      const maxRank = getVariantMarkMaxRank(variantKey)
      if (variantKey === 'unmark-all') {
        const targetOutfitIds = relatedOutfitIds.filter(
          (relatedId) =>
            getOutfitVariantRank(getOutfitVariantType(String(relatedId))) >= 0
        )

        await catalogIndex.load(['outfits', 'outfitItems'])
        const index = catalogIndex.index.value
        const itemIds = normalizeWardrobeItemIds(
          targetOutfitIds.flatMap(
            (targetOutfitId) => index?.outfitItemsById.get(targetOutfitId) ?? []
          )
        )

        if (itemIds.length > 0) {
          await markOutfitOwned(itemIds, false)
        }
        return
      }
      if (variantKey === 'complete-set') {
        await catalogIndex.load(['outfits', 'outfitItems'])
        const index = catalogIndex.index.value
        const itemIds = normalizeWardrobeItemIds(
          relatedOutfitIds.flatMap(
            (targetOutfitId) => index?.outfitItemsById.get(targetOutfitId) ?? []
          )
        )

        if (itemIds.length > 0) {
          await markOutfitOwned(itemIds, true)
        }
        return
      }
      if (variantKey === 'glowup' && currentOutfitGlowUpOwned.value) {
        await markOutfitOwned(currentOutfitGlowUpItemIds.value, false)
        return
      }

      const targetOutfitIds = relatedOutfitIds.filter((relatedId) => {
        const variantType = getOutfitVariantType(String(relatedId))
        return variantKey === 'glowup'
          ? variantType === 'base' || variantType === 'glowup'
          : variantType !== 'glowup' &&
              getOutfitVariantRank(variantType) <= maxRank
      })
      const clearOutfitIds =
        Number.isFinite(maxRank) && variantKey !== 'glowup'
          ? relatedOutfitIds.filter((relatedId) => {
              const variantType = getOutfitVariantType(String(relatedId))
              return (
                variantType !== 'glowup' &&
                getOutfitVariantRank(variantType) > maxRank
              )
            })
          : []
      await catalogIndex.load(['outfits', 'outfitItems'])
      const index = catalogIndex.index.value
      const itemIds = normalizeWardrobeItemIds(
        targetOutfitIds.flatMap(
          (targetOutfitId) => index?.outfitItemsById.get(targetOutfitId) ?? []
        )
      )
      const clearItemIds = normalizeWardrobeItemIds(
        clearOutfitIds.flatMap(
          (targetOutfitId) => index?.outfitItemsById.get(targetOutfitId) ?? []
        )
      )

      if (itemIds.length > 0) {
        await markOutfitOwned(itemIds, true)
      }
      if (clearItemIds.length > 0) {
        await markOutfitOwned(clearItemIds, false)
      }
    } catch {
      message.error(t('wardrobe.error.save'))
    }
  }

  // Navigate to list
  const navigateToList = () => {
    navigateTo(localePath('/outfits'))
  }

  // SEO Meta Tags
  const ogOutfitImage = computed(() =>
    outfitName.value ? getOgImageSrc('outfit', outfitId.value) : undefined
  )

  useSeoMeta({
    title: () =>
      `${outfitSeoTitle.value} - ${t('meta.game_title')} - ${t('navigation.title')}`,
    description: () =>
      t('meta.description.outfit_detail', {
        name: outfitSeoName.value,
      }),
    ogTitle: () =>
      `${outfitSeoTitle.value} - ${t('meta.game_title')} - ${t('navigation.title')}`,
    ogDescription: () =>
      t('meta.description.outfit_detail', {
        name: outfitSeoName.value,
      }),
    ogImage: () => ogOutfitImage.value,
    twitterTitle: () =>
      `${outfitSeoTitle.value} - ${t('meta.game_title')} - ${t('navigation.title')}`,
    twitterDescription: () =>
      t('meta.description.outfit_detail', {
        name: outfitSeoName.value,
      }),
    twitterImage: () => ogOutfitImage.value,
  })

  useHead({
    link: () =>
      canonicalOutfitUrl.value
        ? [{ rel: 'canonical', href: canonicalOutfitUrl.value }]
        : [],
  })
</script>
