<template>
  <div
    class="landing-page mx-auto max-w-7xl space-y-10 pb-6 sm:space-y-14 sm:pb-8"
  >
    <!-- ═══ Hero Section ═══ -->
    <section
      class="relative grid items-center gap-7 overflow-x-clip px-4 py-6 text-center sm:py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-x-4 lg:gap-y-0 lg:overflow-visible lg:px-0 lg:text-left"
    >
      <!-- The selected look's banner art lights the hero -->
      <div
        aria-hidden="true"
        class="hero-light pointer-events-none absolute inset-0 opacity-45 dark:opacity-55"
      >
        <div
          v-for="bannerId in litBannerIds"
          :key="bannerId"
          class="absolute inset-0 transition-opacity duration-1000 motion-reduce:transition-none"
          :class="bannerId === activeBannerId ? 'opacity-100' : 'opacity-0'"
        >
          <NuxtImg
            :src="getImageSrc('bannerThumb', bannerId)"
            preset="bannerThumb"
            sizes="200px"
            fit="cover"
            alt=""
            class="hero-light-image"
          />
        </div>
      </div>

      <div class="hero-copy relative lg:self-end">
        <div
          class="mb-5 flex items-center justify-center gap-3 lg:justify-start"
        >
          <button
            type="button"
            :aria-label="$t('navigation.title')"
            class="group h-12 w-12 shrink-0 cursor-help rounded-2xl focus-visible:ring-2 focus-visible:ring-purple-500/70 focus-visible:outline-hidden"
            @click="handleHeroLogoClick"
          >
            <span
              class="flex h-full w-full items-center justify-center rounded-2xl bg-white/75 p-2 shadow-[0_10px_26px_rgba(109,40,217,0.14)] ring-1 ring-purple-200/50 backdrop-blur-xs transition-all duration-300 group-active:scale-95 dark:bg-slate-900/60 dark:shadow-[0_8px_22px_rgba(0,0,0,0.3)] dark:ring-purple-800/20"
            >
              <NuxtImg
                src="images/logo.webp"
                preset="iconSm"
                sizes="60px"
                fit="cover"
                loading="eager"
                alt=""
                class="h-full w-full transition-[scale] duration-300 ease-out will-change-transform motion-safe:group-hover:scale-105"
                :style="heroLogoStyle"
              />
            </span>
          </button>
          <p class="text-2xl leading-tight font-bold">
            {{ $t('navigation.title') }}
          </p>
        </div>
        <h1
          class="hero-title bg-linear-to-r from-[#d946ef] via-[#f472b6] to-[#fb7185] bg-clip-text pb-3 font-bold whitespace-pre text-transparent dark:from-[#f0abfc] dark:via-[#f9a8d4] dark:to-[#fb7185]"
          :style="{ '--title-em': heroTitle.em }"
        >
          {{ heroTitle.text }}
        </h1>
        <p
          class="mx-auto mb-7 max-w-lg text-base text-pretty text-slate-600 sm:text-lg/relaxed lg:mx-0 dark:text-slate-200"
        >
          {{ $t('meta.description.default') }}
        </p>
        <div
          class="flex flex-wrap items-center justify-center gap-4 lg:justify-start"
        >
          <NuxtLinkLocale
            no-prefetch
            to="/tracker"
            class="group inline-block h-11 min-w-40 rounded-full focus-visible:ring-2 focus-visible:ring-rose-500/80 focus-visible:ring-offset-2 focus-visible:outline-hidden dark:focus-visible:ring-offset-slate-950"
          >
            <span
              class="after:animate-button-shimmer relative flex h-full w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-rose-500 px-5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(244,63,94,0.20)] transition-all duration-300 group-hover:bg-rose-400 group-hover:shadow-[0_12px_26px_rgba(244,63,94,0.25)] group-active:bg-rose-600 after:absolute after:inset-y-0 after:-left-full after:w-[60%] after:bg-linear-to-r after:from-transparent after:via-white/18 after:to-transparent after:content-[''] motion-reduce:after:animate-none"
            >
              <n-icon><Book /></n-icon>
              <span>{{ $t('default.your_data') }}</span>
            </span>
          </NuxtLinkLocale>
          <NuxtLinkLocale
            no-prefetch
            to="/global"
            class="group inline-block h-11 min-w-40 rounded-full focus-visible:ring-2 focus-visible:ring-rose-500/80 focus-visible:ring-offset-2 focus-visible:outline-hidden dark:focus-visible:ring-offset-slate-950"
          >
            <span
              class="flex h-full w-full items-center justify-center gap-2 rounded-full border border-rose-300/50 bg-rose-50 px-5 text-sm font-semibold text-rose-600 shadow-[0_6px_16px_rgba(244,63,94,0.12)] transition-all duration-300 group-hover:bg-rose-100 group-hover:shadow-[0_10px_22px_rgba(244,63,94,0.18)] group-active:bg-rose-200 dark:border-rose-300/15 dark:bg-rose-950/40 dark:text-rose-300 dark:group-hover:bg-rose-950/65"
            >
              <n-icon><Globe /></n-icon>
              <span>{{ $t('navigation.global') }}</span>
            </span>
          </NuxtLinkLocale>
        </div>

        <!-- Kept out of the grid: its placeholder would add an empty row -->
        <n-modal
          :show="showGongeousEasterEgg"
          class="pointer-events-auto mx-auto w-full max-w-sm"
          :mask-closable="true"
          :auto-focus="false"
          @update:show="handleGongeousModalShow"
        >
          <GongeousCard />
        </n-modal>
      </div>

      <LandingOutfitStage
        v-model:active-index="activeLookIndex"
        class="lg:col-start-2 lg:row-span-2 lg:row-start-1"
        :looks="looks"
      />

      <div
        class="relative mx-auto grid w-full max-w-md grid-cols-2 gap-2 sm:flex sm:max-w-full sm:flex-wrap sm:justify-center lg:col-start-1 lg:row-start-2 lg:mx-0 lg:mt-6 lg:justify-start lg:self-start"
      >
        <NuxtLinkLocale
          v-for="quickLink in quickLinks"
          :key="quickLink.path"
          no-prefetch
          :to="quickLink.path"
          class="inline-flex min-w-0 items-center justify-center gap-2 rounded-full border border-slate-200/80 bg-white/75 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs backdrop-blur-md transition-colors duration-300 ease-out hover:border-rose-200 hover:bg-white hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-rose-500/70 focus-visible:outline-hidden sm:px-4 dark:border-white/10 dark:bg-slate-950/40 dark:text-slate-100 dark:hover:border-rose-300/25 dark:hover:bg-slate-900/60"
        >
          <n-icon>
            <component
              :is="quickLink.icon"
              v-if="quickLink.icon"
            />
            <SvgIcon
              v-else
              name="wardrobe"
            />
          </n-icon>
          {{ $t(quickLink.label) }}
        </NuxtLinkLocale>
      </div>
    </section>

    <!-- ═══ Current Banners ═══ -->
    <section
      ref="bannersSectionRef"
      class="scroll-mt-16 px-4 sm:px-0"
    >
      <div
        class="mb-3 flex flex-wrap items-center justify-between gap-x-4 sm:mb-4"
      >
        <h2 class="text-2xl font-semibold text-slate-900 dark:text-slate-50">
          {{ $t('default.current_banners') }}
        </h2>
        <NuxtLinkLocale
          no-prefetch
          to="/banners"
          class="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-rose-600 transition-colors duration-300 ease-out hover:text-rose-500 focus-visible:ring-2 focus-visible:ring-rose-500/70 focus-visible:outline-hidden dark:text-rose-300 dark:hover:text-rose-200"
        >
          {{ $t('navigation.banner') }}
          <n-icon size="12"><ChevronRight /></n-icon>
        </NuxtLinkLocale>
      </div>
      <div
        v-if="displayedBannerGroups.length > 0"
        class="flex flex-col gap-4 sm:flex-row lg:gap-6"
      >
        <div
          v-for="group in displayedBannerGroups"
          :key="group.key"
          class="aspect-2/1 w-full sm:w-1/2"
          :class="displayedBannerGroups.length === 1 ? 'sm:mx-auto' : ''"
        >
          <BannerCarousel
            :banners="group.banners"
            :target-time="group.targetTime"
            :priority="group.key === primaryBannerGroupKey"
          />
        </div>
      </div>
    </section>

    <!-- ═══ Compendium and Explore More ═══ -->
    <section
      ref="compendiumSectionRef"
      class="grid scroll-mt-16 gap-10 px-4 sm:gap-14 sm:px-0 lg:grid-cols-2 lg:gap-6"
    >
      <div class="flex min-w-0 flex-col">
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
                :class="
                  column.key === 'outfits' ? 'origin-top scale-[1.12]' : ''
                "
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
            <!-- Below the art: on it, the label reads as that piece's name -->
            <span
              class="relative flex min-w-0 shrink-0 justify-center bg-linear-to-b px-1 pt-4.5 pb-2 text-xs font-semibold text-slate-700 sm:text-[13px] dark:text-slate-200"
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

      <div class="flex min-w-0 flex-col">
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

                <NuxtImg
                  v-else
                  :src="getImageSrc('outfit', featuredOutfitId)"
                  preset="tallSm"
                  sizes="100px"
                  fit="cover"
                  loading="lazy"
                  alt=""
                  class="tile-silhouette h-24 w-auto [--glow:rgb(139_92_246/0.4)] dark:[--glow:rgb(255_255_255/0.3)]"
                />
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

    <!-- ═══ Community Stats ═══ -->
    <section
      ref="statsSectionRef"
      class="scroll-mt-16 px-4 sm:px-0"
    >
      <LazyLandingCommunityStats
        v-if="shouldRenderStatsSection"
        :current-banners="currentBanners"
      />
      <div v-else>
        <div
          class="mb-3 flex flex-wrap items-center justify-between gap-x-4 sm:mb-4"
        >
          <h2 class="text-2xl font-semibold text-slate-900 dark:text-slate-50">
            {{ $t('default.community_stats') }}
          </h2>
          <NuxtLinkLocale
            no-prefetch
            to="/global"
            class="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-rose-600 transition-colors duration-300 ease-out hover:text-rose-500 focus-visible:ring-2 focus-visible:ring-rose-500/70 focus-visible:outline-hidden dark:text-rose-300 dark:hover:text-rose-200"
          >
            {{ $t('default.view_all_stats') }}
            <n-icon size="12"><ChevronRight /></n-icon>
          </NuxtLinkLocale>
        </div>
        <div
          class="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,240px)_minmax(0,1fr)] lg:items-stretch"
        >
          <div class="flex flex-col gap-3">
            <div
              class="grid grid-cols-2 gap-3 text-center lg:flex lg:flex-1 lg:flex-col"
            >
              <div
                class="flex min-h-24 flex-col justify-center rounded-2xl border border-[#DDD2E8] bg-[#F5F0FA] p-4 lg:flex-1 dark:border-[#3A3858] dark:bg-[#1E2035]"
              >
                <div
                  class="mb-1 flex items-center justify-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300"
                >
                  <n-icon
                    size="14"
                    class="text-rose-500 dark:text-rose-300"
                  >
                    <Star />
                  </n-icon>
                  {{ $t('common.stats.total_pulls') }}
                </div>
                <div
                  class="min-h-7 text-xl font-bold text-slate-900 tabular-nums sm:min-h-8 sm:text-2xl dark:text-white"
                >
                  <n-skeleton
                    text
                    round
                    class="mx-auto w-24 sm:w-32"
                  />
                </div>
              </div>
              <div
                class="flex min-h-24 flex-col justify-center rounded-2xl border border-[#DDD2E8] bg-[#F5F0FA] p-4 lg:flex-1 dark:border-[#3A3858] dark:bg-[#1E2035]"
              >
                <div
                  class="mb-1 flex items-center justify-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300"
                >
                  <n-icon
                    size="14"
                    class="text-rose-500 dark:text-rose-300"
                  >
                    <Users />
                  </n-icon>
                  {{ $t('global.stats.unique_users') }}
                </div>
                <div
                  class="min-h-7 text-xl font-bold text-slate-900 tabular-nums sm:min-h-8 sm:text-2xl dark:text-white"
                >
                  <n-skeleton
                    text
                    round
                    class="mx-auto w-16 sm:w-20"
                  />
                </div>
              </div>
            </div>
          </div>
          <div
            class="rounded-2xl border border-[#DDD2E8] bg-[#F5F0FA] p-2 lg:p-3 dark:border-[#3A3858] dark:bg-[#1E2035]"
          >
            <div class="@container mb-3 px-1">
              <div
                class="grid grid-cols-1 items-center gap-2 @lg:grid-cols-[auto_minmax(0,1fr)] @3xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
              >
                <h3
                  class="col-span-full min-w-0 text-center text-base leading-6 font-semibold text-slate-900 @3xl:col-span-1 @3xl:col-start-2 dark:text-slate-100"
                >
                  {{ $t('global.charts.first_item_distribution') }}
                </h3>
                <div
                  class="flex min-h-11 items-center justify-self-center px-2 sm:min-h-8 @lg:justify-self-start @3xl:col-start-1 @3xl:row-start-1"
                >
                  <n-skeleton
                    height="20px"
                    width="104px"
                  />
                </div>
                <n-skeleton
                  height="28px"
                  class="rounded-md @lg:w-56! @lg:justify-self-end @3xl:col-start-3"
                />
              </div>
            </div>
            <div
              class="flex flex-col justify-end sm:hidden"
              :style="{ height: communityStatsSkeletonMobileHeight }"
            >
              <div class="flex flex-1 flex-col justify-around gap-5 py-2">
                <div
                  v-for="(width, index) in communityStatsSkeletonHeights"
                  :key="`community-stats-mobile-placeholder-${index}`"
                  class="flex h-7 min-w-0 items-center"
                >
                  <n-skeleton
                    class="h-full rounded-md"
                    :style="{ width: `${width}%` }"
                  />
                </div>
              </div>
            </div>
            <div class="hidden h-60 flex-col justify-end sm:flex">
              <div class="grid flex-1 grid-cols-10 items-end gap-4 lg:gap-8">
                <div
                  v-for="(height, index) in communityStatsSkeletonHeights"
                  :key="`community-stats-placeholder-${index}`"
                  class="flex min-w-0 items-end"
                  :style="{ height: `${height}%` }"
                >
                  <n-skeleton class="h-full w-full rounded-md" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
  import { BANNER_DATA } from '~~/data/banners'
  import { CURRENT_BANNER_GROUPS } from '~~/data/config'
  import type { OutfitKey } from '~~/data/outfits'
  import type { LandingLook } from '~/components/LandingOutfitStage.vue'
  import {
    Book,
    Box,
    Globe,
    CalendarAlt,
    Tshirt,
    ListAlt,
    PaintBrush,
    Paw,
    Search,
    ChevronRight,
    Star,
    Users,
  } from '@vicons/fa'

  const { t } = useI18n()
  const { getImageSrc } = imageProvider()
  const { isOpen: isSearchOpen, openSearch } = useGlobalSearch()
  const bannersSectionRef = ref<HTMLElement | null>(null)
  const compendiumSectionRef = ref<HTMLElement | null>(null)
  const featureRowRef = ref<HTMLElement | null>(null)
  const statsSectionRef = ref<HTMLElement | null>(null)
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
  const { shouldRender: shouldRenderStatsSection } = useDeferredSectionRender(
    statsSectionRef,
    {
      rootMargin: '500px',
    }
  )
  // The title is always two rows, broken next to the game's name. A linking word
  // before the name ("de", "d'") moves to the second row with it.
  const heroTitle = computed(() => {
    const title = t('navigation.subtitle').replace(/\s+/g, ' ').trim()
    const gameTitle = t('meta.game_title')
    const nameStart = title.indexOf(gameTitle)
    const breakAt =
      nameStart > 0
        ? title.lastIndexOf(' ', nameStart - 2)
        : title.indexOf(' ', nameStart === 0 ? gameTitle.length : 0)
    const rows =
      breakAt > 0
        ? [title.slice(0, breakAt), title.slice(breakAt + 1)]
        : [title]

    // Rough width of the longest row in em: CJK glyphs are 1em, the rest ~0.54.
    const em = Math.max(
      ...rows.map((row) =>
        [...row].reduce(
          (width, char) =>
            width + (/[\u3000-\u9fff\uac00-\ud7af]/.test(char) ? 1 : 0.54),
          0
        )
      )
    )

    return { text: rows.join('\n'), em: em.toFixed(2) }
  })

  const quickLinks = [
    { path: '/wardrobe', icon: null, label: 'navigation.wardrobe' },
    { path: '/banners', icon: CalendarAlt, label: 'navigation.banner' },
    { path: '/items', icon: ListAlt, label: 'navigation.compendium' },
    { path: '/search', icon: Search, label: 'search_page.title' },
  ] as const

  const heroLogoColorStep = ref(0)
  const heroLogoClickStreak = ref(0)
  const showGongeousEasterEgg = ref(false)

  const creationPreviewCardClasses = [
    'bg-white/85 text-rose-400 dark:bg-white/8 dark:text-rose-300',
    'bg-white/85 text-indigo-400 dark:bg-white/8 dark:text-indigo-300',
    'bg-white/85 text-amber-500 dark:bg-white/8 dark:text-amber-300',
  ] as const

  const heroLogoHueSteps = [0, 90, 180, 270] as const

  const heroLogoStyle = computed(() => {
    const hue = heroLogoHueSteps[heroLogoColorStep.value]

    return {
      filter: `hue-rotate(${hue}deg) saturate(${hue === 0 ? 1 : 1.45})`,
    }
  })

  const showGongeous = () => {
    showGongeousEasterEgg.value = true
  }

  const handleGongeousModalShow = (value: boolean) => {
    showGongeousEasterEgg.value = value
  }

  const handleHeroLogoClick = () => {
    const nextClickStreak = (heroLogoClickStreak.value + 1) % 5
    const nextColorStep =
      nextClickStreak === 0
        ? 0
        : (heroLogoColorStep.value + 1) % heroLogoHueSteps.length

    heroLogoColorStep.value = nextColorStep
    heroLogoClickStreak.value = nextClickStreak

    if (nextClickStreak === 0) {
      showGongeous()
    }
  }

  // ── Compendium items ───────────────────────────
  const compendiumItems = [
    {
      key: 'outfits',
      path: '/outfits',
      icon: Tshirt,
      label: 'common.outfits',
      stripClass:
        'from-rose-100 to-rose-50 dark:from-rose-950 dark:to-[#1E2035]',
      badgeClass:
        'text-rose-500 ring-rose-200 dark:text-rose-300 dark:ring-rose-300/30',
    },
    {
      key: 'items',
      path: '/items',
      icon: ListAlt,
      label: 'common.items',
      stripClass: 'from-sky-100 to-sky-50 dark:from-sky-950 dark:to-[#1E2035]',
      badgeClass:
        'text-sky-500 ring-sky-200 dark:text-sky-300 dark:ring-sky-300/30',
    },
    {
      key: 'makeups',
      path: '/makeups',
      icon: PaintBrush,
      label: 'common.makeups',
      stripClass:
        'from-fuchsia-100 to-fuchsia-50 dark:from-fuchsia-950 dark:to-[#1E2035]',
      badgeClass:
        'text-fuchsia-500 ring-fuchsia-200 dark:text-fuchsia-300 dark:ring-fuchsia-300/30',
    },
    {
      key: 'momo',
      path: '/momo',
      icon: Paw,
      label: 'default.momo',
      stripClass:
        'from-violet-100 to-violet-50 dark:from-violet-950 dark:to-[#1E2035]',
      badgeClass:
        'text-violet-500 ring-violet-200 dark:text-violet-300 dark:ring-violet-300/30',
    },
    {
      key: 'props',
      path: '/props',
      icon: Box,
      label: 'common.props',
      stripClass:
        'from-amber-100 to-amber-50 dark:from-amber-950 dark:to-[#1E2035]',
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

  // ── Current banners ────────────────────────────
  interface BannerGroup {
    key: string
    banners: Banner[]
    targetTime: Date
  }

  const createBannerGroup = (
    key: string,
    bannerIds: number[],
    targetTime: string
  ): BannerGroup => ({
    key,
    banners: bannerIds
      .map((bannerId) => BANNER_DATA[bannerId])
      .filter((banner): banner is Banner => Boolean(banner)),
    targetTime: new Date(targetTime),
  })

  const bannerGroups: BannerGroup[] = CURRENT_BANNER_GROUPS.map((group) =>
    createBannerGroup(group.key, group.bannerIds, group.targetTime)
  ).filter((group) => group.banners.length > 0)

  const currentBanners = bannerGroups.flatMap((group) => group.banners)
  const shouldSplitDoubleFiveStarGroup =
    currentBanners.length === 2 &&
    currentBanners.every((banner) => banner.bannerType === 2)
  const displayedBannerGroups = shouldSplitDoubleFiveStarGroup
    ? bannerGroups.flatMap((group) =>
        group.banners.map((banner) => ({
          key: `${group.key}-${banner.bannerId}`,
          banners: [banner],
          targetTime: group.targetTime,
        }))
      )
    : bannerGroups
  const primaryBannerGroupKey = displayedBannerGroups[0]?.key ?? null

  const newCurrentBanners = currentBanners.filter(
    (banner) => banner.runs.length === 1
  )
  const featuredCurrentBanners =
    newCurrentBanners.length > 0 ? newCurrentBanners : currentBanners

  // ── Hero looks ─────────────────────────────────
  // The headline outfit of each current banner, first runs and reruns alike.
  // Below five, the banners that debuted most recently fill in; their reruns do
  // not count.
  const MIN_LOOKS = 5

  const getPreviousBanners = () => {
    const today = new Date().toISOString().slice(0, 10)
    const currentBannerIds = new Set(
      currentBanners.map((banner) => banner.bannerId)
    )

    const getDebut = (banner: Banner) => banner.runs[0]?.start ?? ''

    return Object.values(BANNER_DATA)
      .filter(
        (banner) =>
          // Type 1 is the permanent banner.
          banner.bannerType !== 1 &&
          !currentBannerIds.has(banner.bannerId) &&
          getDebut(banner) <= today
      )
      .sort(
        (left, right) =>
          getDebut(right).localeCompare(getDebut(left)) ||
          left.bannerType - right.bannerType ||
          left.bannerId - right.bannerId
      )
  }

  const lookBanners =
    currentBanners.length < MIN_LOOKS
      ? [
          ...currentBanners,
          ...getPreviousBanners().slice(0, MIN_LOOKS - currentBanners.length),
        ]
      : currentBanners

  const looks: LandingLook[] = lookBanners.flatMap((banner) => {
    const outfitId = banner.outfit5StarId[0] ?? banner.outfit4StarId[0]
    if (!outfitId) return []

    return {
      outfitId,
      bannerId: banner.bannerId,
      quality: isStarCrownOutfit(outfitId)
        ? STAR_CROWN_QUALITY
        : banner.outfit5StarId.length > 0
          ? 5
          : 4,
    }
  })

  const activeLookIndex = ref(0)
  const activeBannerId = ref(looks[0]?.bannerId)
  const litBannerIds = ref(activeBannerId.value ? [activeBannerId.value] : [])

  watch(activeLookIndex, (index) => {
    const bannerId = looks[index]?.bannerId
    if (!bannerId) return

    activeBannerId.value = bannerId
    if (!litBannerIds.value.includes(bannerId)) {
      litBannerIds.value = [...litBannerIds.value, bannerId]
    }
  })

  // ── Compendium previews and outfit silhouette ──
  const outfitKeys = featuredCurrentBanners.flatMap((banner) => [
    ...banner.outfit5StarId,
    ...banner.outfit4StarId,
  ]) as OutfitKey[]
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
      const index = Math.floor(Math.random() * outfitKeys.length)
      return outfitKeys[index] as OutfitKey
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

  // ── Community stats (from the Cloudflare data API) ─────────
  const communityStatsSkeletonHeights = [
    80, 80, 80, 80, 60, 60, 60, 60, 40, 40,
  ] as const
  const communityStatsSkeletonMobileHeight = `${Math.max(
    280,
    communityStatsSkeletonHeights.length * 48 + 16
  )}px`

  // ── SEO ────────────────────────────────────────
  useSeoMeta({
    title: () => t('meta.title'),
    description: () => t('meta.description.default'),
    ogTitle: () => t('meta.title'),
    ogDescription: () => t('meta.description.default'),
    twitterTitle: () => t('meta.title'),
    twitterDescription: () => t('meta.description.default'),
  })
</script>

<style scoped>
  .hero-copy {
    container-type: inline-size;
  }

  /* Shrinks only when the longest row would not fit its column. */
  .hero-title {
    --title-size: 2.25rem;

    font-size: min(var(--title-size), 100cqw / var(--title-em));
    line-height: 1.25;
  }

  @media (min-width: 1024px) {
    .hero-title {
      --title-size: 3rem;
    }
  }

  .hero-light {
    --light-x: 50%;
    --light-y: 62%;

    mask-image: radial-gradient(
      ellipse closest-side at var(--light-x) var(--light-y),
      #000 0%,
      rgb(0 0 0 / 0.7) 35%,
      rgb(0 0 0 / 0.22) 70%,
      transparent 100%
    );
  }

  @media (min-width: 1024px) {
    .hero-light {
      --light-x: 58%;
      --light-y: 50%;
    }
  }

  /* Blurred at a quarter of the size, then scaled up: same look, cheap paint. */
  .hero-light-image {
    width: 25%;
    height: 25%;
    object-fit: cover;
    filter: blur(20px) saturate(1.7) brightness(1.7);
    transform: scale(4);
    transform-origin: 0 0;
  }

  :global(.dark .hero-light-image) {
    filter: blur(20px) saturate(2.4) brightness(0.55);
  }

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

  /* The art is cut off at the bottom, so fade it out. */
  .tile-silhouette {
    mask-image: linear-gradient(
      to bottom,
      transparent,
      #000 4%,
      #000 60%,
      transparent
    );
    filter: brightness(0) drop-shadow(0 0 8px var(--glow));
    transition: filter 500ms ease;
  }

  @media (hover: hover) {
    .feature-tile:hover .tile-silhouette {
      filter: brightness(1) drop-shadow(0 0 8px var(--glow));
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .compendium-card,
    .tile-silhouette {
      transition: none;
    }
  }
</style>
