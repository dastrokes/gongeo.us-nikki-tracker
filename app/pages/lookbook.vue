<template>
  <div class="mx-auto max-w-5xl space-y-2 sm:space-y-4">
    <n-card
      size="small"
      class="rounded-xl"
      content-class="p-2 sm:p-4"
    >
      <div class="flex flex-col gap-5">
        <div
          class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between"
        >
          <div class="flex min-w-0 flex-col gap-2">
            <h1 class="page-title">
              {{ t('navigation.lookbook') }}
            </h1>
            <p
              class="max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-300"
            >
              {{ t('lookbook.description') }}
            </p>
          </div>
          <p
            class="flex shrink-0 flex-wrap items-center gap-1.5 text-xs leading-5 text-slate-500 lg:justify-end lg:pt-1 dark:text-slate-400"
          >
            <span>{{ t('lookbook.decoder_credit') }}</span>
            <a
              href="https://nikki.ranaxro.com/"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1 font-medium text-cyan-600 no-underline hover:text-cyan-700 dark:text-cyan-300 dark:hover:text-cyan-200"
            >
              <span>{{ nikkiAlbumLabel }}</span>
              <n-icon size="11"><ExternalLinkAlt /></n-icon>
            </a>
          </p>
        </div>

        <div
          class="flex flex-col gap-3 rounded-lg border border-slate-200/70 bg-slate-50/70 p-2 lg:flex-row lg:items-center lg:justify-between dark:border-slate-700/70 dark:bg-slate-950/25"
        >
          <div class="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
            <div class="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-2">
              <n-input
                v-model:value="lookbookInput"
                :placeholder="t('lookbook.input_placeholder')"
                :disabled="loading"
                :status="hasInvalidLookbookInput ? 'error' : undefined"
                clearable
                size="medium"
                class="min-w-0 sm:w-58"
                @keyup.enter="decodeCurrentInput"
              />
              <n-tooltip trigger="hover">
                <template #trigger>
                  <n-button
                    circle
                    secondary
                    size="medium"
                    :aria-label="t('lookbook.paste')"
                    :disabled="loading"
                    @click="pasteFromClipboard"
                  >
                    <template #icon>
                      <n-icon><Paste /></n-icon>
                    </template>
                  </n-button>
                </template>
                {{ t('lookbook.paste') }}
              </n-tooltip>
            </div>

            <n-button
              type="primary"
              size="medium"
              class="w-full sm:w-auto"
              :loading="loading"
              :disabled="
                !normalizedInputCode || normalizedInputCode === decodedCode
              "
              @click="decodeCurrentInput"
            >
              <template #icon>
                <n-icon><Th /></n-icon>
              </template>
              {{ t('lookbook.preview') }}
            </n-button>
          </div>

          <div class="flex flex-wrap items-center gap-2 lg:justify-end">
            <n-button
              v-if="hasMakeup"
              secondary
              type="primary"
              :disabled="loading || preparingMakeup"
              :aria-busy="preparingMakeup"
              aria-haspopup="dialog"
              @click="openMakeup"
            >
              <span class="relative grid place-items-center">
                <span
                  :class="{
                    'opacity-0 transition-opacity delay-150 duration-100':
                      preparingMakeup,
                  }"
                  >{{ t('lookbook.preview_makeup') }}</span
                >
                <span
                  class="absolute flex"
                  :class="
                    preparingMakeup
                      ? 'opacity-100 transition-opacity delay-150 duration-100'
                      : 'opacity-0'
                  "
                  aria-hidden="true"
                  ><n-spin
                    v-if="preparingMakeup"
                    size="small"
                /></span>
              </span>
            </n-button>
            <div class="flex items-center gap-2">
              <n-popover
                trigger="click"
                placement="bottom-end"
                :show-arrow="false"
              >
                <template #trigger>
                  <n-button
                    quaternary
                    circle
                    size="small"
                    :aria-label="t('lookbook.display_options')"
                  >
                    <template #icon>
                      <n-icon :depth="3"><Cog /></n-icon>
                    </template>
                  </n-button>
                </template>
                <div class="flex min-w-42 flex-col gap-3 p-1">
                  <label
                    class="flex items-center justify-between gap-4 font-medium whitespace-nowrap text-slate-600 dark:text-slate-300"
                  >
                    {{ t('lookbook.hide_item_info') }}
                    <n-switch
                      v-model:value="hideItemInfo"
                      size="small"
                    />
                  </label>
                  <label
                    class="flex items-center justify-between gap-4 font-medium whitespace-nowrap text-slate-600 dark:text-slate-300"
                  >
                    {{ t('lookbook.preview_image') }}
                    <n-switch
                      v-model:value="showPreviewImages"
                      size="small"
                    />
                  </label>
                  <label
                    class="flex items-center justify-between gap-4 font-medium whitespace-nowrap text-slate-600 dark:text-slate-300"
                  >
                    {{ t('lookbook.show_ownership') }}
                    <n-switch
                      v-model:value="showOwnership"
                      size="small"
                    />
                  </label>
                </div>
              </n-popover>

              <n-popselect
                :options="copyOptions"
                :show-checkmark="false"
                trigger="click"
                placement="bottom-end"
                size="small"
                @update:value="handleCopyAction"
              >
                <n-button
                  quaternary
                  circle
                  size="small"
                  :aria-label="t('common.copy')"
                  :disabled="!decodedCode"
                >
                  <template #icon>
                    <n-icon :depth="3"><CopyRegular /></n-icon>
                  </template>
                </n-button>
              </n-popselect>

              <ImageExportButton
                :disabled="!hasDecodedLookbook"
                :loading="exporting"
                @export="exportShareCard"
              />
            </div>
          </div>
        </div>
      </div>
    </n-card>

    <n-card
      v-if="errorType"
      size="small"
      class="mx-auto w-full max-w-lg rounded-xl"
      content-class="p-4 sm:p-6"
    >
      <n-result
        size="small"
        status="info"
        :title="
          errorType === 'code_not_found'
            ? t('lookbook.not_found')
            : t('common.error')
        "
        :description="t(errorDescriptions[errorType])"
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
      </n-result>
    </n-card>

    <div>
      <n-card
        v-if="isLookbookLoading"
        size="small"
        class="mx-auto w-full max-w-2xl overflow-visible! rounded-2xl"
        content-class="!overflow-visible p-0"
        aria-busy="true"
      >
        <div
          class="w-full overflow-visible rounded-2xl p-3 text-slate-900 dark:text-white"
          :style="shareCardStyle"
        >
          <div class="mb-3">
            <div class="flex min-w-0 items-start justify-between gap-4">
              <div class="min-w-0">
                <div
                  class="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5"
                >
                  <span class="truncate text-sm leading-tight font-bold">
                    {{ t('lookbook.card_title') }}
                  </span>
                  <span
                    v-if="pendingOfficialCode"
                    class="truncate text-lg leading-tight font-bold text-slate-600/90 dark:text-slate-300/90"
                  >
                    {{ pendingOfficialCode }}
                  </span>
                  <n-skeleton
                    v-else
                    height="1rem"
                    width="7rem"
                    :sharp="false"
                  />
                </div>
              </div>
              <div
                class="flex shrink-0 items-center gap-1.5 pt-0.5 text-[0.625rem] font-semibold tracking-wider whitespace-nowrap text-cyan-700/80 dark:text-cyan-200/80"
              >
                <img
                  src="/images/logo.webp"
                  alt=""
                  class="h-5 w-5 rounded-sm object-cover"
                />
                <span>gongeo.us</span>
              </div>
            </div>
          </div>

          <div class="flex flex-col gap-3">
            <section
              v-for="(count, sectionIndex) in skeletonSectionCounts"
              :key="`lookbook-skeleton-${sectionIndex}`"
              class="flex w-full flex-col"
            >
              <div class="grid grid-cols-5 gap-1.5 sm:gap-2">
                <div
                  v-for="index in count"
                  :key="`lookbook-skeleton-${sectionIndex}-${index}`"
                  class="min-w-0"
                >
                  <div class="aspect-square w-full overflow-hidden rounded-md">
                    <n-skeleton
                      height="100%"
                      width="100%"
                      :sharp="false"
                    />
                  </div>
                  <div class="mt-1 min-h-8 px-0.5">
                    <n-skeleton
                      class="mx-auto h-3 w-[88%] rounded"
                      :sharp="false"
                    />
                    <n-skeleton
                      class="mx-auto mt-1 h-2 w-[58%] rounded"
                      :sharp="false"
                    />
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </n-card>

      <ClientOnly v-else>
        <n-card
          v-if="hasDecodedLookbook"
          size="small"
          class="mx-auto w-full max-w-2xl overflow-visible! rounded-2xl"
          content-class="!overflow-visible p-0"
        >
          <div
            ref="shareCardRef"
            class="w-full overflow-visible rounded-2xl p-3 text-slate-900 dark:text-white"
            :style="shareCardStyle"
          >
            <div class="mb-3">
              <div class="flex min-w-0 items-start justify-between gap-4">
                <div class="min-w-0">
                  <div
                    class="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5"
                  >
                    <span class="truncate text-sm leading-tight font-bold">
                      {{ t('lookbook.card_title') }}
                    </span>
                    <span
                      class="truncate text-lg leading-tight font-bold text-slate-600/90 dark:text-slate-300/90"
                    >
                      {{ officialDecodedCode }}
                    </span>
                  </div>
                </div>
                <div
                  class="flex shrink-0 items-center gap-1.5 pt-0.5 text-[0.625rem] font-semibold tracking-wider whitespace-nowrap text-cyan-700/80 dark:text-cyan-200/80"
                >
                  <img
                    src="/images/logo.webp"
                    alt=""
                    class="h-5 w-5 rounded-sm object-cover"
                  />
                  <span>gongeo.us</span>
                </div>
              </div>
            </div>

            <div
              v-if="displayItems.length > 0"
              class="flex flex-col gap-3"
            >
              <section
                v-for="section in displaySections"
                :key="section.key"
                class="flex w-full flex-col"
              >
                <div class="grid grid-cols-5 gap-1.5 sm:gap-2">
                  <template
                    v-for="entry in section.items"
                    :key="entry.id"
                  >
                    <div
                      class="min-w-0"
                      :class="{
                        'animate-fade-in-up motion-reduce:animate-none':
                          !restoredLookbook,
                      }"
                      :style="
                        restoredLookbook ? undefined : putOnStyles.get(entry.id)
                      "
                    >
                      <div
                        v-if="entry.resolved"
                        class="relative"
                      >
                        <ItemCard
                          :item-id="entry.id"
                          :quality="entry.quality"
                          :type="entry.type"
                          :name="entry.name"
                          :to="getItemEntityDetailPath(entry.id)"
                          :image-mode="showPreviewImages ? 'preview' : 'icon'"
                          size="sm"
                        >
                          <template #tooltip>
                            <div
                              class="w-52 max-w-[calc(100vw-2rem)] text-left"
                            >
                              <div class="text-center">
                                <div
                                  class="line-clamp-2 text-xs leading-tight font-bold"
                                >
                                  {{ entry.name }}
                                </div>
                                <div
                                  class="mt-0.5 text-[10px] font-medium opacity-80 sm:text-xs"
                                >
                                  {{ t(`type.${entry.type}`) }}
                                </div>
                                <div
                                  v-if="wardrobeInitialized && showOwnership"
                                  class="mt-1 text-[10px] font-semibold opacity-90 sm:text-xs"
                                >
                                  {{
                                    getLookbookOwnershipMarker(
                                      getLookbookWardrobeStatus(entry)
                                    ).label
                                  }}
                                </div>
                              </div>
                              <div
                                v-if="displayDyeByItemId.has(entry.id)"
                                class="mt-1.5 grid grid-cols-4 items-center gap-x-1 border-b border-black/10 pb-1 text-center text-[0.5625rem] leading-none font-semibold opacity-60 dark:border-white/10"
                              >
                                <span>{{ t('lookbook.area_heading') }}</span>
                                <span>
                                  {{ t('common.dye_palette') }}
                                </span>
                                <span>
                                  {{ t('lookbook.color_number') }}
                                </span>
                                <span>
                                  {{ t('common.color') }}
                                </span>
                              </div>
                              <div
                                v-for="row in displayDyeByItemId.get(entry.id)
                                  ?.rows ?? []"
                                :key="row.key"
                                class="grid grid-cols-4 items-center gap-x-1 border-b border-black/5 py-0.5 text-center text-[0.625rem] leading-tight last:border-b-0 dark:border-white/5"
                              >
                                <span class="font-medium tabular-nums">
                                  {{ row.areaLabel }}
                                </span>
                                <span class="font-medium tabular-nums">
                                  {{ row.paletteLabel }}
                                </span>
                                <span class="font-medium tabular-nums">
                                  {{ row.slot ?? '—' }}
                                </span>
                                <span
                                  class="relative flex h-4 w-4 items-center justify-center justify-self-center rounded-full ring-1 ring-black/10 dark:ring-white/15"
                                  :style="{ backgroundColor: row.color }"
                                >
                                  <n-tooltip
                                    v-if="
                                      showOwnership &&
                                      wardrobeInitialized &&
                                      getLookbookWardrobeStatus(entry) ===
                                        'item-owned' &&
                                      row.available === false
                                    "
                                    ><template #trigger
                                      ><n-icon
                                        :size="8"
                                        class="text-white drop-shadow-sm"
                                        :aria-label="
                                          getDyeAvailabilityLabel(row.available)
                                        "
                                      >
                                        <Lock /> </n-icon></template
                                    >{{
                                      getDyeAvailabilityLabel(row.available)
                                    }}</n-tooltip
                                  >
                                </span>
                              </div>
                            </div>
                          </template>
                        </ItemCard>
                        <div
                          v-if="wardrobeInitialized && showOwnership"
                          class="pointer-events-none absolute right-1 bottom-1 z-10"
                          @click.stop
                        >
                          <span
                            class="relative grid h-3.5 w-3.5 place-items-center leading-none text-slate-700 before:absolute before:inset-px before:rounded-full before:bg-(--ownership-accent)"
                            :style="{
                              '--ownership-accent': `color-mix(in srgb, ${getQualityColor(entry.quality)} 25%, white)`,
                            }"
                            role="img"
                            :aria-label="
                              getLookbookOwnershipMarker(
                                getLookbookWardrobeStatus(entry)
                              ).label
                            "
                          >
                            <n-icon
                              :size="14"
                              class="relative block"
                              aria-hidden="true"
                            >
                              <component
                                :is="
                                  getLookbookOwnershipMarker(
                                    getLookbookWardrobeStatus(entry)
                                  ).icon
                                "
                              />
                            </n-icon>
                          </span>
                        </div>
                      </div>
                      <NuxtLinkLocale
                        v-else
                        to="/items"
                        class="block w-full text-inherit no-underline"
                      >
                        <div
                          class="flex items-center justify-center overflow-hidden rounded-md bg-slate-100 text-[0.625rem] font-semibold text-slate-500 ring-1 ring-white/60 dark:bg-slate-800 dark:text-slate-300 dark:ring-white/10"
                          :class="
                            showPreviewImages ? 'aspect-2/3' : 'aspect-square'
                          "
                        >
                          ?
                        </div>
                      </NuxtLinkLocale>
                      <div
                        v-if="!hideItemInfo"
                        class="mt-1 min-h-8 px-0.5 text-center"
                      >
                        <div
                          class="line-clamp-2 text-[0.625rem] leading-[0.8rem] font-semibold text-slate-800 sm:text-[0.6875rem] sm:leading-3.5 dark:text-slate-100"
                        >
                          {{ entry.resolved ? entry.name : entry.id }}
                        </div>
                        <div
                          class="mt-0.5 truncate text-[0.5rem] leading-none font-medium text-slate-500 sm:text-[0.5625rem] dark:text-slate-300"
                        >
                          {{
                            entry.resolved
                              ? t(`type.${entry.type}`)
                              : t('common.error')
                          }}
                        </div>
                      </div>
                    </div>
                  </template>
                </div>
              </section>
            </div>

            <n-empty
              v-else
              :description="t('common.no_results_found')"
              class="py-12"
            />
          </div>
        </n-card>
      </ClientOnly>
    </div>

    <n-modal
      v-model:show="showMakeup"
      transform-origin="center"
      preset="card"
      :title="t('lookbook.preview_makeup')"
      class="pointer-events-auto mx-auto w-[calc(100vw-2rem)] max-w-md"
      @after-leave="makeupPreview = undefined"
    >
      <component
        :is="makeupPreview.component"
        v-if="makeupPreview"
        v-bind="makeupPreview.props"
      />
    </n-modal>

    <n-modal
      v-model:show="showItemListDialog"
      preset="card"
      :title="t('lookbook.copy_item_list')"
      class="pointer-events-auto mx-auto w-[calc(100vw-2rem)] max-w-lg"
      :auto-focus="false"
    >
      <n-input
        :value="lookbookItemList"
        type="textarea"
        readonly
        :autosize="{ minRows: 8, maxRows: 18 }"
      />
      <template #footer>
        <div class="flex justify-end gap-2">
          <n-button @click="showItemListDialog = false">
            {{ t('common.cancel') }}
          </n-button>
          <n-button
            type="primary"
            @click="copyLookbookItemList"
          >
            {{ t('common.copy') }}
          </n-button>
        </div>
      </template>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
  import {
    CheckCircle,
    Paste,
    Cog,
    CopyRegular,
    ExclamationCircle,
    ExternalLinkAlt,
    Lock,
    Th,
    TimesCircle,
  } from '@vicons/fa'

  type LookbookDisplayItem =
    | {
        id: number
        entity: 'item' | 'makeup'
        name: string
        quality: number
        type: string
        resolved: true
      }
    | {
        id: number
        quality: 0
        type: ''
        resolved: false
      }

  type LookbookDisplaySection = {
    key: string
    items: LookbookDisplayItem[]
  }

  type LookbookDyeDisplayRow = {
    key: string
    areaLabel: string
    paletteLabel: string
    slot: number | null
    color: string
    available: boolean | null
  }

  type LookbookDyeDisplayItem = {
    itemId: number
    rows: LookbookDyeDisplayRow[]
  }

  type LookbookWardrobeStatus = 'item-owned' | 'variant-owned' | 'missing'

  definePageMeta({
    key: 'lookbook',
  })

  const LOOKBOOK_CODE_PATTERN = /^[A-Za-z0-9]{11}#$/
  const SKIN_TONE_CLOTH_TYPE = 86
  const skeletonSectionCounts = [4, 8, 5] as const

  const { locale, t } = useI18n()
  const route = useRoute()
  const router = useRouter()
  const localePath = useLocalePath()
  const message = useMessage()
  const catalogIndex = useCatalogIndex()
  const { isDark } = useTheme()
  const { getImageSrc } = imageProvider()
  const {
    initialized: wardrobeInitialized,
    init: initWardrobe,
    isItemOwned,
    isMakeupOwned,
  } = useWardrobe()

  const lookbookInput = ref('')
  const decodedCode = ref('')
  const decodedIds = ref<number[]>([])
  const showMakeup = ref(false)
  const preparingMakeup = ref(false)
  const layerUrl = useStudioLayerUrl()
  const makeupPreview = shallowRef<Awaited<ReturnType<typeof prepareMakeup>>>()
  async function prepareMakeup(ids: number[]) {
    const [{ default: component }, studioUtils] = await Promise.all([
      import('~/components/LookbookMakeupPreview.vue'),
      import('~/utils/makeupStudio'),
      catalogIndex.load(['makeupItems', 'makeupOutfits']),
    ])
    const index = catalogIndex.index.value!
    const initial = studioUtils.lookbookStudioLook(ids, index)
    if (!initial) throw new Error('No supported makeup')
    const studio = studioUtils.studioCatalog(index)
    const portrait = await studioUtils.loadStudioPortrait(
      studioUtils.studioComposition(initial, layerUrl)
    )
    return { component, props: { initial, portrait, studio, url: layerUrl } }
  }
  async function openMakeup() {
    if (preparingMakeup.value || makeupPreview.value) return
    const ids = decodedIds.value
    preparingMakeup.value = true
    try {
      const preview = await prepareMakeup(ids)
      if (ids !== decodedIds.value) return
      makeupPreview.value = preview
      showMakeup.value = true
    } catch {
      if (ids === decodedIds.value) message.error(t('studio.preview_error'))
    } finally {
      if (ids === decodedIds.value) preparingMakeup.value = false
    }
  }
  const hasMakeup = computed(() =>
    decodedIds.value.some((id) => catalogIndex.index.value?.makeupById.has(id))
  )
  const wearingClothes = computed(() =>
    decodedIds.value.filter(
      (id) => Math.floor(id / 10000) % 100 !== SKIN_TONE_CLOTH_TYPE
    )
  )
  watch(decodedIds, () => {
    preparingMakeup.value = false
    showMakeup.value = false
  })
  const dyeItems = ref<LookbookDyeItem[]>([])
  // The last decoded look, so coming back from one of its pieces needs no
  // request. Lives in memory only.
  const lastLookbook = useState<LookbookDecodeResponse | null>(
    'lookbook-last-decoded',
    () => null
  )
  const restoredLookbook = ref(false)
  const showLookbook = (response: LookbookDecodeResponse) => {
    decodedCode.value = response.code
    decodedIds.value = response.wearingClothes
    const previewItemIds = new Set(wearingClothes.value)
    dyeItems.value = response.dyeItems.flatMap((item) => {
      if (!previewItemIds.has(item.itemId)) return []
      const dyes = item.dyes.filter((dye) => 'color' in dye)
      return dyes.length ? [{ ...item, dyes }] : []
    })
    lookbookInput.value = response.code
  }
  const loading = ref(false)
  const exporting = ref(false)
  const lookbookSettings = useLocalStorage('gongeous-lookbook-settings', {
    hideItemInfo: false,
    showPreviewImages: false,
    showOwnership: false,
  })
  const { hideItemInfo, showPreviewImages, showOwnership } = toRefs(
    lookbookSettings.value
  )
  const showItemListDialog = ref(false)
  const errorDescriptions = {
    code_not_found: 'error.404',
    invalid_code: 'lookbook.invalid_code',
    rate_limited: 'lookbook.rate_limited',
    upstream_unavailable: 'lookbook.try_again_later',
  } as const
  const errorType = ref<keyof typeof errorDescriptions | null>(null)
  const shareCardRef = ref<HTMLElement | null>(null)

  const catalogLoading = computed(() => catalogIndex.status.value === 'loading')
  const hasDecodedLookbook = computed(() => Boolean(decodedCode.value))

  const normalizeLookbookInput = (value: unknown) => {
    const raw = Array.isArray(value) ? value[0] : value
    let input = typeof raw === 'string' ? raw.trim() : ''
    if (!input) return ''

    try {
      const url = new URL(input, 'https://gongeo.us')
      const code = url.searchParams.get('code')?.trim() ?? ''
      if (code) {
        input = code
      }
    } catch {
      // Fall through to raw-code handling.
    }

    if (/^[A-Za-z0-9]{11}$/.test(input)) {
      input = `${input}#`
    }

    return input
  }

  const initialRouteCode = normalizeLookbookInput(route.query.code)
  if (LOOKBOOK_CODE_PATTERN.test(initialRouteCode)) {
    lookbookInput.value = initialRouteCode
    if (lastLookbook.value?.code === initialRouteCode) {
      showLookbook(lastLookbook.value)
      restoredLookbook.value = true
      // Only fetches if the dye palettes failed to load the first time.
      void catalogIndex.loadItemDyes().catch(() => undefined)
    }
  }

  const normalizedInputCode = computed(() => {
    const code = normalizeLookbookInput(lookbookInput.value)
    return LOOKBOOK_CODE_PATTERN.test(code) ? code : ''
  })
  const routeInputCode = computed(() =>
    normalizeLookbookInput(route.query.code)
  )
  const routeCode = computed(() =>
    LOOKBOOK_CODE_PATTERN.test(routeInputCode.value) ? routeInputCode.value : ''
  )
  const hasPendingRouteDecode = computed(
    () =>
      Boolean(routeCode.value) &&
      routeCode.value !== decodedCode.value &&
      !errorType.value
  )
  const isLookbookLoading = computed(
    () =>
      loading.value ||
      hasPendingRouteDecode.value ||
      (catalogLoading.value && hasDecodedLookbook.value)
  )
  const hasInvalidLookbookInput = computed(() => {
    const code = normalizeLookbookInput(lookbookInput.value)
    return Boolean(code) && !LOOKBOOK_CODE_PATTERN.test(code)
  })
  const officialDecodedCode = computed(() => decodedCode.value)
  const pendingOfficialCode = computed(() => {
    return decodedCode.value || normalizedInputCode.value || routeCode.value
  })
  const shareCardStyle = computed(() => ({
    background: isDark.value
      ? 'linear-gradient(135deg, rgba(14, 165, 233, 0.055), rgba(148, 163, 184, 0.035), rgba(14, 165, 233, 0.025)), var(--n-color)'
      : 'linear-gradient(135deg, rgba(14, 165, 233, 0.045), rgba(148, 163, 184, 0.035), rgba(14, 165, 233, 0.02)), var(--n-color)',
  }))
  const nikkiAlbumLabel = computed(() =>
    locale.value === 'zh'
      ? '暖暖相册'
      : locale.value === 'tw'
        ? '暖暖相冊'
        : 'Nikki Albums'
  )
  const copyOptions = computed(() => [
    {
      label: t('import.actions.copy_code'),
      value: 'code',
    },
    {
      label: t('tierlist.share.copy_link'),
      value: 'link',
    },
    {
      label: t('lookbook.copy_item_list'),
      value: 'items',
    },
  ])

  const displayItems = computed<LookbookDisplayItem[]>(() =>
    wearingClothes.value.map((id) => {
      const item = catalogIndex.index.value?.itemById.get(id)
      const makeup = catalogIndex.index.value?.makeupById.get(id)
      const entry = item ?? makeup

      if (!entry) {
        return {
          id,
          quality: 0,
          type: '',
          resolved: false,
        }
      }

      return {
        id,
        entity: item ? 'item' : 'makeup',
        name: t(`item.${id}.name`),
        quality: entry.quality,
        type: entry.type || getItemType(id),
        resolved: true,
      }
    })
  )

  const getLookbookWardrobeStatus = (
    entry: Extract<LookbookDisplayItem, { resolved: true }>
  ): LookbookWardrobeStatus => {
    const isOwned =
      entry.entity === 'item' ? isItemOwned(entry.id) : isMakeupOwned(entry.id)
    if (isOwned) return 'item-owned'

    if (
      entry.entity === 'item' &&
      getCatalogGroupIds(catalogIndex.index.value, 'item', entry.id).some(
        (relatedId) => relatedId !== entry.id && isItemOwned(relatedId)
      )
    ) {
      return 'variant-owned'
    }

    return 'missing'
  }

  const getLookbookOwnershipMarker = (status: LookbookWardrobeStatus) => {
    if (status === 'item-owned') {
      return {
        icon: CheckCircle,
        label: t('wardrobe.status.owned'),
      }
    }

    if (status === 'variant-owned') {
      return {
        icon: ExclamationCircle,
        label: t('wardrobe.actions.base'),
      }
    }

    return {
      icon: TimesCircle,
      label: t('wardrobe.status.missing'),
    }
  }

  const getDyeCatalogItemId = (itemId: number) => {
    const catalog = catalogIndex.itemDyes.value
    if (catalog?.rawItems[String(itemId)]) return itemId

    const rootId =
      catalogIndex.index.value?.itemById.get(itemId)?.catalogGroupRootId
    return rootId && catalog?.rawItems[String(rootId)] ? rootId : itemId
  }

  const getDyeArea = (
    itemId: number,
    targetGroupId: number,
    featureTag: number,
    fallbackPrimaryCount: number
  ) => {
    const areas = catalogIndex.itemDyes.value?.areas
    const areaInfo =
      areas?.[String(itemId)] ?? areas?.[String(getDyeCatalogItemId(itemId))]
    if (featureTag !== 1 && featureTag !== 3) return targetGroupId

    let area =
      featureTag === 3
        ? (areaInfo?.primaryCount ?? fallbackPrimaryCount) + targetGroupId
        : targetGroupId
    if (!areaInfo) return area

    const customIndex = areaInfo.customOrder.indexOf(area)
    if (customIndex >= 0) return customIndex + 1

    area += areaInfo.customOrder.filter((value) => value > area).length
    return area
  }

  const getDyeAvailability = (
    itemId: number,
    outfitId: number | null,
    unlockGroup: number | null
  ): boolean | null => {
    if (unlockGroup === null) return null

    const familyIds = getCatalogGroupIds(
      catalogIndex.index.value,
      'item',
      itemId
    )
    const ownedTypes = new Set(
      familyIds
        .filter((id) => isItemOwned(id))
        .map((id) =>
          getItemVariantType(
            id,
            catalogIndex.index.value?.itemById.get(id)?.catalogGroupRootId
          )
        )
    )

    if (unlockGroup === 0) return ownedTypes.size > 0
    if (unlockGroup === 1) {
      if (!outfitId) return false
      const baseOutfitId = Number(getBaseOutfitId(String(outfitId)))
      const outfitItems =
        catalogIndex.index.value?.outfitItemsById.get(baseOutfitId) ?? []
      return (
        outfitItems.length > 0 && outfitItems.every((id) => isItemOwned(id))
      )
    }
    if (unlockGroup === 2) return ownedTypes.has('glowup')
    if (unlockGroup === 3) {
      return (
        ownedTypes.has('evo1') ||
        ownedTypes.has('evo2') ||
        ownedTypes.has('evo3')
      )
    }
    if (unlockGroup === 4) {
      return ownedTypes.has('evo2') || ownedTypes.has('evo3')
    }
    return ownedTypes.has('evo3')
  }

  const getDyeAvailabilityLabel = (available: boolean | null) =>
    available === true
      ? t('lookbook.dye_available')
      : available === false
        ? t('lookbook.dye_unavailable')
        : t('lookbook.dye_availability_unknown')

  const displayDyeItems = computed<LookbookDyeDisplayItem[]>(() => {
    const catalog = catalogIndex.itemDyes.value
    if (!catalog) return []

    return dyeItems.value.map((item) => {
      const catalogItemId = getDyeCatalogItemId(item.itemId)
      const rawGroups = catalog.rawItems[String(catalogItemId)]
      const paletteOrder = rawGroups?.flat() ?? []
      const primaryCount = Math.max(
        0,
        ...item.dyes
          .filter((dye) => dye.featureTag === 1)
          .map((dye) => dye.targetGroupId)
      )
      const rows = item.dyes.map((dye, index) => {
        const paletteIndex = paletteOrder.indexOf(dye.paletteId)
        const paletteNumber = paletteIndex >= 0 ? paletteIndex + 1 : null
        const unlockGroup =
          dye.paletteId < 0
            ? 5
            : (rawGroups?.findIndex((group) => group.includes(dye.paletteId)) ??
              -1)
        const normalizedUnlockGroup = unlockGroup >= 0 ? unlockGroup : null
        return {
          key: `${dye.featureTag}:${dye.targetGroupId}:${index}`,
          areaLabel: String(
            getDyeArea(
              item.itemId,
              dye.targetGroupId,
              dye.featureTag,
              primaryCount
            )
          ),
          paletteLabel:
            paletteNumber === null
              ? '—'
              : String(paletteNumber).padStart(2, '0'),
          slot: dye.slot,
          color: dye.color,
          available: getDyeAvailability(
            item.itemId,
            item.outfitId,
            normalizedUnlockGroup
          ),
        }
      })

      return {
        itemId: item.itemId,
        rows: rows.sort(
          (left, right) => Number(left.areaLabel) - Number(right.areaLabel)
        ),
      }
    })
  })

  const displayDyeByItemId = computed(
    () =>
      new Map(displayDyeItems.value.map((item) => [item.itemId, item] as const))
  )

  const sortedDisplayItems = computed(() =>
    sortItemsByCategory([...displayItems.value])
  )

  const displaySections = computed<LookbookDisplaySection[]>(() => {
    const clothesItems = sortedDisplayItems.value.filter(
      (entry) =>
        entry.resolved &&
        getItemTypeCategory(getItemType(entry.type)) === 'clothes'
    )
    const accessoryItems = sortedDisplayItems.value.filter(
      (entry) =>
        !entry.resolved ||
        getItemTypeCategory(getItemType(entry.type)) === 'accessories'
    )
    const makeupItems = sortedDisplayItems.value.filter(
      (entry) =>
        entry.resolved &&
        getItemTypeCategory(getItemType(entry.type)) === 'makeups'
    )

    return [
      {
        key: 'clothes',
        items: clothesItems,
      },
      {
        key: 'accessories',
        items: accessoryItems,
      },
      {
        key: 'makeups',
        items: makeupItems,
      },
    ].filter((section) => section.items.length > 0)
  })
  const browseIds = () =>
    displaySections.value.flatMap(({ items }) =>
      items.filter((entry) => entry.resolved).map(({ id }) => id)
    )
  useCompendiumBrowseSource({
    entity: 'item',
    pageIds: browseIds,
    labelKey: 'navigation.lookbook',
    strip: true,
  })
  // A decoded look goes on piece by piece, in about a second however many pieces it has.
  const putOnStyles = computed(() => {
    const ids = displaySections.value.flatMap(({ items }) =>
      items.map(({ id }) => id)
    )
    const gap = Math.min(80, 600 / ids.length)
    return new Map(
      ids.map((id, index) => [id, getFadeInStyle(index * gap, 420)])
    )
  })

  const shareUrl = computed(() => {
    if (!decodedCode.value || !import.meta.client) return ''

    const codeWithoutHash = decodedCode.value.endsWith('#')
      ? decodedCode.value.slice(0, -1)
      : decodedCode.value
    const url = new URL(window.location.href)
    url.pathname = localePath('/lookbook')
    url.search = ''
    url.hash = ''
    url.searchParams.set('code', codeWithoutHash)
    return `${url.toString()}#`
  })

  const syncRouteCode = async (code: string) => {
    if (route.query.code?.toString() === code) return

    await router.replace({
      path: localePath('/lookbook'),
      query: { code },
    })
  }

  const waitForCardImages = async () => {
    const images = shareCardRef.value?.querySelectorAll('img') ?? []
    await Promise.all(
      Array.from(images).map((img) => {
        if (img.complete) return Promise.resolve()
        return new Promise<void>((resolve, reject) => {
          img.onload = () => resolve()
          img.onerror = () => reject()
        })
      })
    )
  }

  const decodeLookbook = async (
    code: string,
    options: { syncRoute?: boolean } = {}
  ) => {
    if (!code || loading.value) return

    loading.value = true
    errorType.value = null

    try {
      await Promise.all([
        catalogIndex.load(['items', 'outfitItems', 'makeups']),
        catalogIndex.loadItemDyes().catch(() => undefined),
      ])
      const response = await $fetch<LookbookDecodeResponse>(
        getDataApiUrl('/lookbook'),
        { query: { code }, retry: 0 }
      )

      showLookbook(response)
      lastLookbook.value = response
      restoredLookbook.value = false

      if (options.syncRoute ?? true) {
        await syncRouteCode(decodedCode.value)
      }
    } catch (decodeError: unknown) {
      const failure =
        decodeError && typeof decodeError === 'object'
          ? (decodeError as {
              data?: { data?: { code?: string } }
              statusCode?: number
            })
          : null
      const errorCode = failure?.data?.data?.code

      if (errorCode === 'INVALID_LOOKBOOK_CODE') {
        errorType.value = 'code_not_found'
      } else if (errorCode === 'RATE_LIMITED' || failure?.statusCode === 429) {
        errorType.value = 'rate_limited'
      } else {
        console.error('Failed to decode lookbook:', decodeError)
        errorType.value = 'upstream_unavailable'
      }

      decodedCode.value = ''
      decodedIds.value = []
      dyeItems.value = []
    } finally {
      loading.value = false
    }
  }

  const decodeCurrentInput = async () => {
    const code = normalizedInputCode.value
    if (!code) {
      errorType.value = 'invalid_code'
      return
    }

    await decodeLookbook(code)
  }

  const copyShareLink = async () => {
    if (!shareUrl.value) return

    try {
      await navigator.clipboard.writeText(shareUrl.value)
      message.success(t('tierlist.share.copied'))
    } catch {
      message.error(t('tierlist.share.copy_failed'))
    }
  }

  const copyLookbookCode = async () => {
    if (!officialDecodedCode.value) return

    try {
      await navigator.clipboard.writeText(officialDecodedCode.value)
      message.success(t('import.messages.code_copied'))
    } catch {
      message.error(t('import.messages.code_copy_failed'))
    }
  }

  const lookbookItemList = computed(() => {
    const itemRows = sortedDisplayItems.value.map((entry) => {
      if (!entry.resolved) {
        return `${t('common.error')}: ${entry.id}`
      }

      const itemType = t(`type.${entry.type}`)
      return `${itemType}: ${entry.name}`
    })

    return [...itemRows, shareUrl.value].filter(Boolean).join('\n')
  })

  const copyLookbookItemList = async () => {
    if (!import.meta.client || !lookbookItemList.value) return

    try {
      await navigator.clipboard.writeText(lookbookItemList.value)
      showItemListDialog.value = false
      message.success(t('lookbook.item_list_copied'))
    } catch {
      message.error(t('lookbook.item_list_copy_failed'))
    }
  }

  const handleCopyAction = (value: unknown) => {
    if (value === 'code') {
      void copyLookbookCode()
    } else if (value === 'link') {
      void copyShareLink()
    } else if (value === 'items') {
      showItemListDialog.value = true
    }
  }

  const pasteFromClipboard = async () => {
    if (!import.meta.client) return

    try {
      const clipboardText = await navigator.clipboard.readText()
      const code = normalizeLookbookInput(clipboardText)
      if (!code || !LOOKBOOK_CODE_PATTERN.test(code)) {
        throw new Error('Clipboard did not include a valid lookbook code.')
      }

      lookbookInput.value = code
      errorType.value = null
    } catch {
      message.error(t('lookbook.paste_failed'))
    }
  }

  const exportShareCard = async () => {
    if (!shareCardRef.value || exporting.value) return

    exporting.value = true
    message.info(t('stats.share.in_progress'))
    try {
      await nextTick()
      await waitForCardImages()
      const fileName = `gongeous-lookbook-${officialDecodedCode.value}.png`
      await exportToPng(shareCardRef.value, fileName)
      message.success(t('stats.share.success'))
    } catch (exportError) {
      console.error('Lookbook export failed:', exportError)
      message.error(t('stats.share.error'))
    } finally {
      exporting.value = false
    }
  }

  useSeoMeta({
    title: () =>
      `${t('navigation.lookbook')} - ${t('meta.game_title')} - ${t('navigation.title')}`,
    description: () => t('meta.description.lookbook'),
    ogTitle: () =>
      `${t('navigation.lookbook')} - ${t('meta.game_title')} - ${t('navigation.title')}`,
    ogDescription: () => t('meta.description.lookbook'),
  })

  onMounted(() => {
    void initWardrobe()

    const code = normalizeLookbookInput(route.query.code)
    if (!code) return

    if (code === decodedCode.value) {
      void syncRouteCode(code)
    } else if (LOOKBOOK_CODE_PATTERN.test(code)) {
      lookbookInput.value = code
      void decodeLookbook(code, {
        syncRoute: route.query.code?.toString() !== code,
      })
    } else {
      lookbookInput.value = code
      errorType.value = 'invalid_code'
    }
  })

  watch(
    () => route.query.code,
    (value) => {
      const code = normalizeLookbookInput(value)
      if (!code) {
        lookbookInput.value = ''
        decodedCode.value = ''
        decodedIds.value = []
        dyeItems.value = []
        errorType.value = null
        return
      }

      if (LOOKBOOK_CODE_PATTERN.test(code)) {
        if (code === decodedCode.value) {
          if (value?.toString() !== code) void syncRouteCode(code)
          return
        }

        lookbookInput.value = code
        void decodeLookbook(code, { syncRoute: value?.toString() !== code })
      } else {
        if (code === lookbookInput.value) return

        lookbookInput.value = code
        errorType.value = 'invalid_code'
      }
    }
  )
</script>
