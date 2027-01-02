<template>
  <div class="mx-auto max-w-7xl space-y-2 sm:space-y-4">
    <CompendiumBrowseNav
      entity="makeup"
      :entity-id="makeupId"
    />
    <n-card
      v-if="loading"
      size="small"
      class="rounded-xl p-0 sm:p-2"
      content-class="p-2 sm:p-4"
    >
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-[200px_1fr] lg:gap-6">
        <div class="flex items-start justify-center lg:justify-start">
          <div class="w-50 max-w-full shrink-0">
            <div class="relative aspect-2/3 w-full overflow-hidden rounded-lg">
              <n-skeleton
                :sharp="false"
                class="h-full w-full"
              />
            </div>
            <!-- Holds the vanity button's place, so the name below stays put. -->
            <n-skeleton
              v-if="studioLink"
              height="36px"
              :sharp="false"
              class="mt-3 rounded-full"
            />
          </div>
        </div>
        <div class="space-y-3">
          <h1
            v-if="makeupName"
            class="text-xl leading-tight font-bold max-lg:min-h-8 max-lg:content-center sm:text-2xl"
          >
            {{ makeupName }}
          </h1>
          <n-skeleton
            v-else
            text
            width="60%"
            height="32px"
          />
          <div class="flex gap-2">
            <n-skeleton
              width="60px"
              height="24px"
              :sharp="false"
              class="rounded-full"
            />
            <n-skeleton
              width="80px"
              height="24px"
              :sharp="false"
              class="rounded-full"
            />
          </div>
          <n-skeleton
            text
            :repeat="2"
          />
        </div>
      </div>
    </n-card>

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

    <template v-else-if="makeup">
      <n-card
        size="small"
        class="rounded-xl p-0 sm:p-2"
        content-class="p-2 sm:p-4"
      >
        <div class="grid grid-cols-1 gap-4 lg:grid-cols-[auto_1fr] lg:gap-6">
          <div class="flex items-start justify-center lg:justify-start">
            <div class="w-50 max-w-full shrink-0">
              <div
                v-if="isFullMakeup"
                class="group relative aspect-2/3 w-full overflow-hidden rounded-lg shadow-lg"
              >
                <div
                  class="absolute inset-0 bg-slate-100 bg-[url('/images/bg.webp')] bg-cover bg-center"
                ></div>
                <div
                  class="absolute inset-0"
                  :style="getQualityOverlayStyle(makeup.quality)"
                ></div>
                <NuxtImg
                  :src="getImageSrc('fullMakeup', makeup.id)"
                  :alt="makeupName"
                  class="absolute inset-0 z-10 h-full w-full object-cover transition-transform duration-300 will-change-transform group-hover:scale-105"
                  preset="tallLg"
                  fit="cover"
                  loading="eager"
                  sizes="200px"
                />
                <CatalogImageViewer
                  :src="getImageSrc('fullMakeup', makeup.id)"
                  :alt="makeupName"
                  :quality="makeup.quality"
                  :width="520"
                  :height="724"
                />
              </div>
              <div
                v-else
                class="group relative aspect-2/3 w-full overflow-hidden rounded-lg shadow-lg"
              >
                <div
                  class="absolute inset-0 bg-slate-100 bg-[url('/images/bg.webp')] bg-cover bg-center"
                ></div>
                <div
                  class="absolute inset-0"
                  :style="getQualityOverlayStyle(makeup.quality)"
                ></div>
                <NuxtImg
                  :src="getImageSrc(showIcon ? 'itemIcon' : 'item', makeup.id)"
                  :alt="makeupName"
                  class="absolute inset-0 z-10 h-full w-full transition-all duration-300 will-change-transform"
                  :class="
                    showIcon
                      ? 'object-contain p-8'
                      : 'object-cover group-hover:scale-105'
                  "
                  :preset="showIcon ? 'iconLg' : 'tallLg'"
                  fit="cover"
                  loading="eager"
                  sizes="200px"
                />
                <CatalogImageViewer
                  :src="getImageSrc('item', makeup.id)"
                  :alt="makeupName"
                  :quality="makeup.quality"
                  :width="520"
                  :height="724"
                />
                <div
                  class="absolute top-2 right-2 z-30 opacity-0 transition-opacity duration-300 group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100"
                >
                  <button
                    class="relative flex items-center justify-center rounded-full border border-white/20 bg-black/30 p-1.5 text-white/90 opacity-70 backdrop-blur-md transition-colors hover:bg-black/50 hover:opacity-100 max-lg:size-8 max-lg:before:absolute max-lg:before:-inset-1 dark:bg-black/50 dark:hover:bg-black/70"
                    type="button"
                    :aria-label="t('default.accessibility.switch_image')"
                    :aria-pressed="showIcon"
                    @click="showIcon = !showIcon"
                  >
                    <n-icon size="14"><Images /></n-icon>
                  </button>
                </div>
              </div>
              <NuxtLinkLocale
                v-if="studioLink"
                :to="studioLink"
                class="mt-3 flex min-h-9 items-center justify-center gap-2 rounded-full bg-rose-50 px-3 py-1.5 text-center text-sm font-medium text-rose-600 transition-colors hover:bg-rose-100 dark:bg-rose-400/15 dark:text-rose-300 dark:hover:bg-rose-400/25"
                @click.capture="returnToStudio"
                ><n-icon><Palette /></n-icon
                >{{ t('studio.title') }}</NuxtLinkLocale
              >
            </div>
          </div>

          <div class="space-y-4">
            <div class="flex flex-col gap-4 xl:flex-row xl:items-start">
              <div class="min-w-0 flex-1 space-y-3">
                <div class="flex flex-wrap items-center gap-2">
                  <h1
                    class="text-xl leading-tight font-bold max-lg:min-h-8 max-lg:content-center sm:text-2xl"
                  >
                    {{ makeupName }}
                  </h1>
                  <NuxtLinkLocale
                    :to="makeupQualityListLocation"
                    class="transition-opacity hover:opacity-80"
                  >
                    <n-tag
                      :color="getQualityTextTheme(makeup.quality)"
                      :bordered="false"
                      round
                      size="small"
                      class="cursor-pointer"
                    >
                      <QualityLabel
                        :quality="makeup.quality"
                        icon-class="text-xs"
                      />
                    </n-tag>
                  </NuxtLinkLocale>
                  <NuxtLinkLocale
                    :to="makeupTypeListLocation"
                    class="transition-opacity hover:opacity-80"
                  >
                    <n-tag
                      type="default"
                      :bordered="false"
                      round
                      size="small"
                      class="cursor-pointer"
                    >
                      {{ $t(`type.${makeup.type}`) }}
                    </n-tag>
                  </NuxtLinkLocale>
                  <WardrobeOwnedButton
                    :owned="isMakeupTracked"
                    :disabled="!canToggleMakeupTracked"
                    :loading="wardrobeToggleLoading"
                    :quality="makeup.quality"
                    variant="overlay"
                    @toggle="toggleTrackedMakeup"
                  />
                </div>

                <div class="flex flex-wrap gap-2">
                  <NuxtLinkLocale
                    v-if="makeupStyleLabel"
                    :to="makeupStyleListLocation"
                    class="transition-opacity hover:opacity-80"
                  >
                    <n-tag
                      size="small"
                      :bordered="false"
                      type="default"
                      :color="getStyleTagTheme(makeup.style_key)"
                      class="cursor-pointer text-xs font-semibold shadow-[inset_0_-2px_0_rgba(0,0,0,0.18)]"
                    >
                      {{ makeupStyleLabel }}
                    </n-tag>
                  </NuxtLinkLocale>
                </div>

                <div class="flex flex-wrap gap-2">
                  <NuxtLinkLocale
                    v-if="makeupVersionDisplay"
                    :to="makeupVersionListLocation"
                    class="transition-opacity hover:opacity-80"
                  >
                    <n-tag
                      type="default"
                      :bordered="false"
                      round
                      size="small"
                      class="cursor-pointer"
                    >
                      {{ makeupVersionDisplay }}
                    </n-tag>
                  </NuxtLinkLocale>
                  <NuxtLinkLocale
                    v-if="makeupObtainLabel && makeupObtainType != null"
                    :to="makeupSourceListLocation"
                    class="transition-opacity hover:opacity-80"
                  >
                    <n-tag
                      type="default"
                      :bordered="false"
                      round
                      size="small"
                      class="cursor-pointer"
                    >
                      {{ makeupObtainLabel }}
                    </n-tag>
                  </NuxtLinkLocale>
                  <template
                    v-for="shop in makeupShops"
                    :key="shop.id"
                  >
                    <MapLinkTag
                      v-for="link in shop.mapLinks"
                      :key="link.key"
                      :href="link.href"
                      :label="shop.label"
                      :tooltip="t('common.sources.pearpal_website')"
                      @click="
                        handlePearpalMapClick(
                          $event,
                          link.location,
                          PEARPAL_CLOTHING_STORE_CATALOG_ID
                        )
                      "
                    />
                    <n-tag
                      v-if="!shop.mapLinks.length"
                      type="default"
                      :bordered="false"
                      round
                      size="small"
                    >
                      <template #icon>
                        <n-icon aria-hidden="true">
                          <Store />
                        </n-icon>
                      </template>
                      {{ shop.label }}
                    </n-tag>
                  </template>
                  <SourceDetailTags :lines="makeupSourceLines" />
                </div>

                <div
                  v-if="!isFullMakeup && makeupDescription"
                  class="text-sm leading-relaxed opacity-80"
                >
                  <p class="whitespace-pre-wrap">{{ makeupDescription }}</p>
                </div>
              </div>
            </div>

            <CollapsePills
              :sections="[
                {
                  key: 'makeup',
                  title: $t('common.makeup'),
                  count: componentMakeups.length,
                  stateKey: 'makeup-parts',
                },
              ]"
            >
              <template #makeup>
                <div
                  class="grid grid-cols-5 gap-1.5 sm:grid-cols-6 md:grid-cols-7 lg:grid-cols-8 xl:grid-cols-10"
                >
                  <ItemCard
                    v-for="item in componentMakeups"
                    :key="item.id"
                    :class="
                      item.id === makeupId
                        ? 'pointer-events-none rounded-md'
                        : ''
                    "
                    :style="
                      item.id === makeupId
                        ? getQualityRingStyle(item.quality)
                        : ''
                    "
                    :item-id="item.id"
                    :quality="item.quality"
                    :type="resolveMakeupType(item)"
                    :name="$t(`item.${item.id}.name`)"
                    :to="getMakeupDetailPath(item.id)"
                    size="sm"
                  />
                </div>
              </template>
            </CollapsePills>
          </div>
        </div>
      </n-card>

      <div class="grid grid-cols-1 gap-2 sm:gap-4 lg:grid-cols-2">
        <n-card
          v-if="showVariationSection"
          size="small"
          class="rounded-xl p-0 sm:p-2"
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
            <NuxtLinkLocale
              v-for="variation in itemVariations"
              :key="variation.id"
              :to="getMakeupDetailPath(variation.id)"
              class="group block"
              :class="[
                variation.id === makeupId
                  ? 'pointer-events-none cursor-default'
                  : 'cursor-pointer',
              ]"
            >
              <div
                class="relative aspect-2/3 overflow-hidden rounded-lg shadow-md transition-all duration-200 ease-in-out will-change-transform"
                :class="[
                  variation.id === makeupId ? '' : 'group-hover:scale-105',
                ]"
                :style="
                  variation.id === makeupId
                    ? getQualityRingStyle(variation.quality)
                    : ''
                "
              >
                <div
                  class="absolute inset-0 bg-slate-100 bg-[url('/images/bg.webp')] bg-cover bg-center"
                ></div>
                <div
                  class="absolute inset-0"
                  :style="getQualityOverlayStyle(variation.quality)"
                ></div>
                <NuxtImg
                  :src="
                    variation.type === 'fullMakeup'
                      ? getImageSrc('fullMakeup', variation.id)
                      : getImageSrc('item', variation.id)
                  "
                  :alt="
                    variation.type === 'fullMakeup'
                      ? $t(`makeup.${variation.id}.name`)
                      : $t(`item.${variation.id}.name`)
                  "
                  class="absolute inset-0 z-10 h-full w-full object-cover"
                  preset="tallSm"
                  fit="cover"
                  loading="lazy"
                  sizes="100px"
                />
              </div>
              <div class="mt-1 text-center">
                <p class="text-xs font-medium opacity-80">
                  {{ variation.label }}
                </p>
              </div>
            </NuxtLinkLocale>
          </div>
        </n-card>

        <n-card
          v-if="relatedOutfits.length > 0"
          size="small"
          class="rounded-xl p-0 sm:p-2"
          content-class="p-2 sm:p-4"
        >
          <h2 class="mb-3 text-lg font-bold">
            {{ $t('common.outfit') }}
          </h2>
          <div
            class="grid grid-cols-4 gap-2 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-4 xl:grid-cols-5"
          >
            <div
              v-for="outfit in relatedOutfits"
              :key="outfit.id"
            >
              <NuxtLinkLocale
                :to="getOutfitDetailPath(outfit.id)"
                class="group block"
              >
                <OutfitCard
                  :outfit-id="outfit.id"
                  :quality="outfit.quality"
                  :name="$t(`outfit.${outfit.id}.name`)"
                  size="sm"
                  :show-info="false"
                  class="transition-all duration-200 ease-in-out group-hover:scale-105 group-hover:shadow-xl"
                />
              </NuxtLinkLocale>
              <div class="mt-1 text-center">
                <p class="line-clamp-2 text-xs font-medium">
                  {{ outfit.label }}
                </p>
              </div>
            </div>
          </div>
        </n-card>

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
              class="relative aspect-2/1 max-h-40 overflow-hidden rounded-lg shadow-md transition-all duration-200 ease-in-out will-change-transform group-hover:scale-[1.02]"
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

    <n-card
      v-else
      size="small"
      class="rounded-xl p-0 sm:p-2"
      content-class="p-2 sm:p-4"
    >
      <h1 class="sr-only">{{ t('compendium.not_found_item') }}</h1>
      <n-result
        size="small"
        status="info"
        :title="t('compendium.not_found_item')"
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

    <n-modal
      v-model:show="pearpalRegionPromptOpen"
      preset="card"
      :title="t('wardrobe.onboarding.region_title')"
      class="mx-auto w-[calc(100vw-2rem)] max-w-md"
      :auto-focus="false"
    >
      <n-button-group
        size="medium"
        class="w-full"
      >
        <n-button
          v-for="option in pearpalRegionOptions"
          :key="option.value"
          class="flex-1 justify-center"
          secondary
          @click="selectPearpalRegion(option.value)"
        >
          {{ option.label }}
        </n-button>
      </n-button-group>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
  import { Images, Store, Palette } from '@vicons/fa'

  definePageMeta({ key: (route) => `makeup-detail-${route.params.id}` })

  const { t, te, locale } = useI18n()
  const message = useMessage()
  const localePath = useLocalePath()
  const router = useRouter()
  const requestEvent = useRequestEvent()
  const { fetchMakeupById } = useSupabaseItems()
  const catalogIndex = useCatalogIndex()
  const { getImageSrc } = imageProvider()
  const showIcon = ref(false)
  const wardrobeToggleLoading = ref(false)
  const {
    canMutate: isWardrobeReady,
    init: initWardrobe,
    isMakeupOwned,
    getFullMakeupProgress,
    markMakeupsOwned,
    toggleMakeupOwned,
  } = useWardrobe()

  const {
    entityId: makeupId,
    canonicalUrl: canonicalMakeupUrl,
    redirectToCanonicalSlug,
  } = useEntityDetailRoute(makeupSlugHelpers)

  await redirectToCanonicalSlug()
  const { catalog: itemShopCatalog, load: loadItemShopCatalog } =
    useItemShopCatalog()
  const {
    load: loadItemSourceCatalog,
    getSourceLines,
    getOutfitSourceLines,
  } = useItemSourceDetails()
  const {
    regionPromptOpen: pearpalRegionPromptOpen,
    regionOptions: pearpalRegionOptions,
    getMapHref: getPearpalMapHref,
    handleMapClick: handlePearpalMapClick,
    selectRegion: selectPearpalRegion,
  } = usePearpalMapLink()
  if (import.meta.client) {
    void catalogIndex.load(['makeups']).catch(() => undefined)
    void loadItemShopCatalog().catch((error) => {
      console.warn(`Failed to load item shop catalog: ${toErrorMessage(error)}`)
    })
    void loadItemSourceCatalog().catch((error) => {
      console.warn(
        `Failed to load item source catalog: ${toErrorMessage(error)}`
      )
    })
  }
  const makeupVariationIds = computed(() =>
    getCatalogGroupIds(catalogIndex.index.value, 'makeup', makeupId.value)
  )
  const makeupKey = computed(() => `makeup-${makeupId.value}-${locale.value}`)

  const {
    data: makeup,
    pending: makeupPending,
    status: makeupStatus,
    error,
    refresh,
  } = await useAsyncData(
    () => makeupKey.value,
    () =>
      Number.isFinite(makeupId.value) ? fetchMakeupById(makeupId.value) : null,
    {
      default: () => null,
      lazy: true,
      server: false,
    }
  )
  const loading = computed(
    () => makeupPending.value || makeupStatus.value === 'idle'
  )

  if (
    import.meta.server &&
    requestEvent &&
    !makeupSlugHelpers.hasId(makeupId.value)
  ) {
    setResponseStatus(requestEvent, 404)
    applyPageCacheHeaders(requestEvent, 'noStore')
  }

  // Full makeup IDs have 8 digits, single makeup item IDs have 10
  const isFullMakeup = computed(() =>
    makeup.value
      ? makeup.value.type === 'fullMakeup'
      : String(makeupId.value).length === 8
  )
  const studioLink = computed(() =>
    makeupStudioLink(makeupId.value, catalogIndex.index.value)
  )
  const makeupName = computed(() => {
    const key = `${isFullMakeup.value ? 'makeup' : 'item'}.${makeupId.value}.name`
    const name = t(key)
    // Resolve from the route ID so server HTML has the name before data loads
    return makeup.value || name !== key ? name : ''
  })
  const makeupSeoName = computed(
    () => makeupName.value || t('navigation.makeup')
  )
  const makeupSeoTitle = computed(() =>
    makeupName.value
      ? `${makeupName.value} - ${t('navigation.makeup')}`
      : t('navigation.makeup')
  )
  const makeupDescription = computed(() =>
    isFullMakeup.value ? '' : makeup.value?.description || ''
  )
  const makeupObtainType = computed(() => makeup.value?.obtain_type ?? null)
  const makeupVersion = computed(() =>
    makeup.value ? getVersionFromId(makeupObtainType.value) : null
  )
  const makeupVersionDisplay = computed(() => {
    if (!makeupVersion.value) return null
    const key = `version.${makeupVersion.value}`
    const label = te(key) ? t(key) : null
    return label ? `${makeupVersion.value} - ${label}` : makeupVersion.value
  })
  const makeupVersionListLocation = computed(() => {
    if (!makeupVersion.value) return '/makeups'
    const slug = resolveSeoVersionSlug(makeupVersion.value)
    return slug
      ? `/makeups/version/${slug}`
      : {
          path: '/makeups',
          query: { version: makeupVersion.value },
        }
  })
  // The quest log tab the makeup comes from, named like the source filter.
  const { ready: sourceGroupsReady, settled: sourceGroupsSettled } =
    useSourceGroupCatalog()
  const makeupSourceDetail = computed(() => {
    if (!sourceGroupsReady.value) return null
    const obtainType = makeupObtainType.value
    if (obtainType === null || obtainType === undefined) return null
    return resolveTaggedSourceDetail(
      resolveItemObtainGroupKey(makeupId.value, obtainType),
      makeupId.value,
      'makeup'
    )
  })
  const makeupObtainLabel = computed(() => {
    const obtainType = makeupObtainType.value
    if (obtainType === null || obtainType === undefined) return null
    // A quest tag waits for the quest tabs instead of showing the theme name
    // first; it falls back to the theme name if they fail to load.
    if (
      !sourceGroupsSettled.value &&
      isTaggedSourceGroup(resolveItemObtainGroupKey(makeupId.value, obtainType))
    ) {
      return null
    }
    if (makeupSourceDetail.value) return t(makeupSourceDetail.value.labelKey)
    const movedKey = resolveMovedObtainGroupLabelKey(makeupId.value, obtainType)
    if (movedKey) return t(movedKey)
    const key = `obtain.${obtainType}.name`
    const translated = t(key)
    return translated !== key ? translated : `${obtainType}`
  })
  // A clothing store's name is the makeup's detailed source, shown after its
  // source tag.
  const makeupShops = computed(() =>
    (itemShopCatalog.value?.items[String(makeupId.value)] ?? []).flatMap(
      (shopId) => {
        const key = `shop.${shopId}.name`
        if (!te(key)) return []
        const label = t(key)
        const locations =
          itemShopCatalog.value?.stores?.[String(shopId)]?.locations ?? []
        const mapLinks = locations.map((location) => ({
          key: `${location.worldId}:${location.spawnerId}`,
          href: getPearpalMapHref(location, PEARPAL_CLOTHING_STORE_CATALOG_ID),
          location,
        }))
        return [{ id: shopId, label, mapLinks }]
      }
    )
  )
  const makeupSourceListLocation = computed(() => {
    const obtainType = makeupObtainType.value
    if (obtainType === null || obtainType === undefined) return '/makeups'
    const groupKey = resolveItemObtainGroupKey(makeupId.value, obtainType)
    const slug = resolveSeoItemSourceSlug(groupKey)
    if (slug && makeupSourceDetail.value) {
      return {
        path: `/makeups/source/${slug}`,
        query: { sourceDetail: makeupSourceDetail.value.key },
      }
    }
    return slug
      ? `/makeups/source/${slug}`
      : {
          path: '/makeups',
          query: { source: obtainType },
        }
  })
  const makeupStyleLabel = computed(() => {
    const styleKey = makeup.value?.style_key
    const style = styleKey ? STYLE_BY_KEY.get(styleKey) : null
    return style ? t(style.i18nKey) : null
  })
  const makeupStyleListLocation = computed(() => {
    const styleKey = makeup.value?.style_key
    if (!styleKey) return '/makeups'
    const slug = resolveSeoStyleSlug(styleKey)
    return slug
      ? `/makeups/style/${slug}`
      : {
          path: '/makeups',
          query: { style: styleKey },
        }
  })
  const makeupTypeListLocation = computed(() => {
    const type = makeup.value?.type
    if (!type) return '/makeups'
    const slug = resolveSeoMakeupTypeSlug(type)
    return slug
      ? `/makeups/${slug}`
      : {
          path: '/makeups',
          query: { type },
        }
  })
  const makeupQualityListLocation = computed(() =>
    makeup.value
      ? {
          path: '/makeups',
          query: { quality: makeup.value.quality },
        }
      : '/makeups'
  )
  const componentMakeups = computed(() => makeup.value?.components ?? [])
  const makeupSourceLines = computed(() =>
    isFullMakeup.value
      ? getOutfitSourceLines(
          componentMakeups.value.map((item) => item.id),
          'topup_points'
        )
      : getSourceLines(makeupId.value)
  )
  const trackedMakeupIds = computed(() =>
    isFullMakeup.value
      ? componentMakeups.value.map((item) => item.id)
      : makeup.value
        ? [makeup.value.id]
        : []
  )
  const isMakeupTracked = computed(() => {
    if (!makeup.value) return false
    if (!isFullMakeup.value) return isMakeupOwned(makeup.value.id)

    return (
      getFullMakeupProgress(trackedMakeupIds.value).status === 'owned' &&
      trackedMakeupIds.value.length > 0
    )
  })
  const canToggleMakeupTracked = computed(
    () => isWardrobeReady.value && trackedMakeupIds.value.length > 0
  )
  const resolveMakeupType = (item: { id: number; type?: string }) =>
    item.type ? getItemType(item.type) : getItemType(item.id)
  const getVariantLevelKey = (variantType: VariantType) => {
    if (variantType === 'glowup') return 'glow'
    if (variantType === 'evo1') return '2'
    if (variantType === 'evo2') return '3'
    if (variantType === 'evo3') return '4'
    return '1'
  }
  const getVariationDisplayRank = (variantType: VariantType) => {
    if (variantType === 'base') return 0
    if (variantType === 'evo1') return 1
    if (variantType === 'evo2') return 2
    if (variantType === 'evo3') return 3
    return 4
  }
  const formatFullMakeupVariantLabel = (variantType: VariantType) => {
    const level = t(`banner.outfit.level.${getVariantLevelKey(variantType)}`)
    const separator = ['ja', 'ko', 'tw', 'zh'].includes(locale.value)
      ? '·'
      : ': '
    return `${level}${separator}${t('type.fullMakeup')}`
  }
  const relatedOutfits = computed(() =>
    (makeup.value?.related_outfits ?? [])
      .map((outfit) => ({
        ...outfit,
        variantType: getOutfitVariantType(String(outfit.id)),
      }))
      .sort(
        (a, b) =>
          getVariationDisplayRank(a.variantType) -
            getVariationDisplayRank(b.variantType) || a.id - b.id
      )
      .map((outfit) => ({
        ...outfit,
        label: t(
          `banner.outfit.level.${getVariantLevelKey(outfit.variantType)}`
        ),
      }))
  )
  const itemVariations = computed(() => {
    if (!makeup.value) return []

    const catalogIds =
      isFullMakeup.value || makeupVariationIds.value.length > 1
        ? makeupVariationIds.value
        : []
    const parentFullMakeupIds = isFullMakeup.value
      ? []
      : (makeup.value.variations ?? []).map((variation) => variation.id)
    const parentFullMakeupIdSet = new Set(parentFullMakeupIds)
    const variationIds = [
      ...catalogIds,
      ...parentFullMakeupIds.filter((id) => !catalogIds.includes(id)),
    ]

    return variationIds
      .map((id) => {
        const isFullMakeupVariation =
          isFullMakeup.value || parentFullMakeupIdSet.has(id)
        const type = isFullMakeupVariation ? 'fullMakeup' : makeup.value!.type
        const variantType =
          catalogIndex.index.value?.makeupById.get(id)?.variantType ?? 'base'
        const variation = {
          id,
          quality: makeup.value!.quality,
          type,
          variantType,
        }

        return {
          ...variation,
          label:
            isFullMakeupVariation && !isFullMakeup.value
              ? formatFullMakeupVariantLabel(variantType)
              : t(`banner.outfit.level.${getVariantLevelKey(variantType)}`),
        }
      })
      .sort(
        (a, b) =>
          getVariationDisplayRank(a.variantType) -
          getVariationDisplayRank(b.variantType)
      )
  })
  const showVariationSection = computed(() =>
    isFullMakeup.value
      ? itemVariations.value.length > 1
      : itemVariations.value.length > 0
  )
  const inBanner = computed(() => {
    if (!makeup.value) return null

    for (const outfit of relatedOutfits.value) {
      const outfitId = String(outfit.id)
      const banner =
        getBannerForOutfit(outfitId) ||
        getBannerForOutfit(getBaseOutfitId(outfitId))
      if (banner) return banner
    }

    return null
  })

  const listingPath = computed(() => localePath('/makeups'))
  const canNavigateBackToList = computed(() => {
    if (!import.meta.client) return false
    const back = window.history.state?.back
    return typeof back === 'string' && back.startsWith(listingPath.value)
  })
  const retryFetch = () => {
    refresh()
  }
  const toggleTrackedMakeup = async () => {
    if (!makeup.value || wardrobeToggleLoading.value) return

    wardrobeToggleLoading.value = true
    try {
      if (isFullMakeup.value) {
        await markMakeupsOwned(trackedMakeupIds.value, !isMakeupTracked.value)
      } else {
        await toggleMakeupOwned(makeup.value.id)
      }
    } catch {
      message.error(t('wardrobe.error.save'))
    } finally {
      wardrobeToggleLoading.value = false
    }
  }
  // Coming from the studio, go back to the look in progress instead of opening
  // a new one with only this makeup.
  const returnToStudio = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const back = window.history.state?.back
    if (
      typeof back !== 'string' ||
      back.split(/[?#]/)[0] !== localePath('/vanity')
    )
      return
    event.preventDefault()
    router.back()
  }
  const navigateToList = () => {
    if (canNavigateBackToList.value) {
      router.back()
      return
    }
    navigateTo(listingPath.value)
  }

  watch(makeupId, () => {
    showIcon.value = false
  })

  onMounted(() => {
    void initWardrobe()
  })

  const ogImage = computed(() =>
    makeupName.value
      ? getOgImageSrc(
          isFullMakeup.value ? 'fullMakeup' : 'item',
          makeupId.value
        )
      : undefined
  )

  useSeoMeta({
    title: () =>
      `${makeupSeoTitle.value} - ${t('meta.game_title')} - ${t('navigation.title')}`,
    description: () =>
      t('meta.description.item_detail', {
        name: makeupSeoName.value,
      }),
    ogTitle: () =>
      `${makeupSeoTitle.value} - ${t('meta.game_title')} - ${t('navigation.title')}`,
    ogDescription: () =>
      t('meta.description.item_detail', {
        name: makeupSeoName.value,
      }),
    ogImage: () => ogImage.value,
    twitterTitle: () =>
      `${makeupSeoTitle.value} - ${t('meta.game_title')} - ${t('navigation.title')}`,
    twitterDescription: () =>
      t('meta.description.item_detail', {
        name: makeupSeoName.value,
      }),
    twitterImage: () => ogImage.value,
  })

  useHead({
    link: () =>
      canonicalMakeupUrl.value
        ? [{ rel: 'canonical', href: canonicalMakeupUrl.value }]
        : [],
  })
</script>
