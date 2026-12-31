<template>
  <n-layout position="absolute">
    <!-- First tab stop: jumps keyboard users past the header navigation. -->
    <a
      href="#main-content"
      class="sr-only rounded-lg bg-white px-4 py-2 text-sm font-semibold text-rose-600 shadow-lg focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-60 focus:outline-2 focus:outline-rose-400 dark:bg-slate-900 dark:text-rose-300"
      @click.prevent="skipToContent"
    >
      {{ $t('navigation.skip_to_content') }}
    </a>

    <n-layout-header
      class="fixed inset-x-0 top-0 z-50 h-14 border-b border-white/20 bg-transparent bg-[linear-gradient(to_right,rgba(232,221,249,0.78),rgba(252,228,236,0.76),rgba(253,237,220,0.74))] backdrop-blur-xl backdrop-saturate-50 dark:border-white/5 dark:bg-[linear-gradient(to_right,rgba(30,27,75,0.82),rgba(88,28,100,0.78),rgba(120,40,70,0.76))]"
    >
      <div
        class="mx-auto flex h-full max-w-7xl items-center gap-2 px-2 sm:gap-5 sm:px-5"
      >
        <div class="flex min-w-0 items-center gap-1 sm:gap-2">
          <n-button
            text
            class="h-12 w-12 shrink-0 transition-transform duration-300 hover:scale-105 lg:hidden"
            :aria-label="$t('default.accessibility.toggle_menu')"
            @click="openMobileDrawer"
          >
            <n-icon :size="20">
              <Bars />
            </n-icon>
          </n-button>

          <NuxtLinkLocale
            no-prefetch
            to="/"
            class="flex min-w-0 items-center gap-2 pl-1 text-inherit no-underline sm:gap-2.5"
            @click="
              () => {
                closeAllMenus()
                handleHomeLinkClick()
              }
            "
          >
            <div
              class="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-white/60 p-1 shadow-xs ring-1 ring-black/5 backdrop-blur-xs dark:bg-slate-800/40 dark:ring-white/5"
            >
              <NuxtImg
                src="images/logo.webp"
                preset="iconSm"
                sizes="30px"
                fit="cover"
                loading="lazy"
                :alt="$t('navigation.title')"
                class="h-full w-full"
              />
            </div>

            <span
              class="truncate text-xl font-bold text-slate-900 hover:opacity-80 hover:drop-shadow-xs dark:text-white"
            >
              {{ $t('navigation.title') }}
            </span>
          </NuxtLinkLocale>
        </div>

        <nav
          ref="desktopNavRef"
          class="relative hidden flex-1 items-center justify-center lg:flex"
          @focusout="handleDesktopFocusOut"
        >
          <div
            v-for="group in navigationGroups"
            :key="group.key"
            data-desktop-nav-trigger
            class="relative flex px-0.75 xl:px-1.5"
            @pointerenter="handleDesktopTriggerEnter(group.key, $event)"
            @pointerleave="handleDesktopPointerLeave"
          >
            <button
              type="button"
              class="flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-sm/[1.6] font-semibold transition-colors duration-200 hover:bg-black/3 focus-visible:ring-2 focus-visible:ring-rose-500/80 focus-visible:outline-hidden motion-reduce:transition-none dark:hover:bg-white/8"
              :class="
                isNavGroupActive(group.key) || openDesktopGroup === group.key
                  ? 'bg-black/3 text-rose-500 dark:bg-white/8 dark:text-rose-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-50'
              "
              :data-desktop-nav-key="group.key"
              :aria-expanded="openDesktopGroup === group.key"
              aria-controls="desktop-nav-menu"
              @click="handleDesktopTriggerClick(group.key, $event)"
              @keydown="handleDesktopTriggerKeyDown(group.key, $event)"
            >
              {{ group.label }}
              <n-icon
                size="10"
                class="mt-px shrink-0 transition-transform duration-200"
                :class="{ 'rotate-180': openDesktopGroup === group.key }"
              >
                <CaretDown />
              </n-icon>
            </button>
          </div>

          <!-- Always present so the triggers' aria-controls resolves. -->
          <div id="desktop-nav-menu">
            <div
              v-if="desktopMenuCenter !== null"
              data-desktop-nav-popup
              class="absolute top-full z-50 -translate-x-1/2 pt-2 transition-[left] duration-300 ease-in-out"
              :class="{
                'pointer-events-auto': openDesktopGroup !== null,
                'pointer-events-none': openDesktopGroup === null,
              }"
              :style="{ left: `${desktopMenuCenter}px` }"
              @pointerleave="handleDesktopPointerLeave"
              @keydown="handleDesktopMenuKeyDown"
            >
              <n-collapse-transition
                appear
                :show="openDesktopGroup !== null"
                class="-mx-4 -mb-4 w-auto! px-4 pb-4"
              >
                <div
                  data-desktop-nav-panel
                  class="overflow-hidden rounded-xl border border-black/6 bg-white shadow-lg ring-1 ring-black/5 transition-[height,width] duration-300 ease-in-out dark:border-white/2 dark:bg-slate-900 dark:ring-white/5"
                  :style="{
                    height: desktopMenuHeight,
                    width: desktopMenuWidth,
                  }"
                >
                  <div class="flex gap-1 p-1.5">
                    <ul
                      v-for="(column, columnIndex) in desktopMenuColumns"
                      :key="columnIndex"
                      class="m-0 min-w-50 list-none p-0"
                    >
                      <li
                        v-for="item in column"
                        :key="item.key"
                      >
                        <NuxtLinkLocale
                          no-prefetch
                          :to="getNavItemPath(item)"
                          class="group flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-3 text-left text-sm whitespace-nowrap no-underline hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-rose-500/80 focus-visible:outline-hidden focus-visible:ring-inset dark:hover:bg-slate-800/80"
                          :class="
                            isNavItemActive(item.key)
                              ? 'text-rose-500 dark:text-rose-400'
                              : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                          "
                          :aria-current="
                            isNavItemActive(item.key) ? 'page' : undefined
                          "
                          @click="handleDesktopLinkClick"
                        >
                          <n-icon
                            size="16"
                            class="shrink-0"
                            :class="
                              isNavItemActive(item.key)
                                ? 'text-rose-500 dark:text-rose-400'
                                : 'text-slate-500 dark:text-slate-400'
                            "
                          >
                            <SvgIcon
                              v-if="item.svgIcon"
                              :name="item.svgIcon"
                            />
                            <component
                              :is="item.icon"
                              v-else
                            />
                          </n-icon>
                          <span>{{ item.label }}</span>
                        </NuxtLinkLocale>
                      </li>
                    </ul>
                  </div>
                </div>
              </n-collapse-transition>
            </div>
          </div>
        </nav>

        <div class="ml-auto flex shrink-0 items-center gap-1 lg:gap-3">
          <SearchBar />

          <div
            class="hidden items-center gap-3 border-l border-slate-400/80 pl-3 lg:flex dark:border-white/25"
          >
            <LanguageSwitcher />
            <ThemeSwitcher />
          </div>
          <UserProfile />
        </div>
      </div>
    </n-layout-header>

    <n-layout-content
      ref="scrollbarRef"
      position="absolute"
      class="top-14 bg-[#F8FAFC] bg-[radial-gradient(ellipse_at_50%_0%,rgba(232,221,249,0.56)_0%,transparent_68%)] dark:bg-[#101014] dark:bg-[radial-gradient(ellipse_at_50%_0%,rgba(88,28,100,0.36)_0%,transparent_68%)]"
      :native-scrollbar="true"
      content-class="app-layout-native-scrollbar"
      @scroll="onScroll"
    >
      <div class="flex min-h-[calc(100vh-3.5rem)] flex-col pt-2 sm:pt-4">
        <main
          id="main-content"
          tabindex="-1"
          class="flex-1 outline-none sm:px-4"
        >
          <slot />
        </main>

        <AdSenseSlot />

        <n-layout-footer
          class="mt-4 border-t border-gray-400/30 bg-linear-to-r from-[#f5f0fa]/80 via-[#fff0f5]/80 to-[#fffacd]/50 backdrop-blur-xs sm:mt-6 dark:border-white/12 dark:from-[#1a1b2e]/80 dark:via-[#2d1b36]/80 dark:to-[#3d1b2e]/50"
        >
          <div class="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-7">
            <div
              class="mb-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:items-center"
            >
              <div class="flex flex-col items-center gap-4 lg:items-start">
                <div class="flex items-center gap-3">
                  <div
                    class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/60 p-2 shadow-xs ring-1 ring-black/5 backdrop-blur-xs sm:h-12 sm:w-12 dark:bg-slate-800/40 dark:ring-white/5"
                  >
                    <NuxtImg
                      src="images/logo.webp"
                      preset="iconSm"
                      sizes="30px"
                      fit="cover"
                      loading="lazy"
                      :alt="$t('navigation.title')"
                      class="h-full w-full"
                    />
                  </div>
                  <div class="text-left">
                    <p
                      class="text-xs font-semibold tracking-widest text-rose-500/80 uppercase dark:text-rose-300/80"
                    >
                      {{ $t('meta.game_title') }}
                    </p>
                    <p
                      class="text-xl leading-tight font-semibold text-slate-900 dark:text-white"
                    >
                      {{ $t('navigation.title') }}
                    </p>
                  </div>
                </div>

                <div>
                  <SocialLinks />
                </div>
              </div>

              <div class="flex flex-wrap items-center justify-center gap-2.5">
                <n-tooltip
                  trigger="hover"
                  placement="top"
                >
                  <template #trigger>
                    <a
                      href="https://discord.gg/qymsW3j4Zw"
                      target="_blank"
                      rel="noopener noreferrer"
                      :aria-label="$t('default.social.discord')"
                      class="group relative inline-flex aspect-square w-14 items-center justify-center sm:w-16"
                    >
                      <div
                        class="flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-rose-200/50 shadow-[0_8px_18px_rgba(244,114,182,0.10)] dark:border-black/20 dark:shadow-[0_6px_14px_rgba(2,6,23,0.10)]"
                      >
                        <NuxtImg
                          :src="getImageSrc('emote', 'hi')"
                          loading="lazy"
                          preset="iconSm"
                          sizes="60px"
                          class="relative h-[80%] w-[80%] rotate-[-5deg] object-contain transition-transform duration-300 group-hover:-rotate-10"
                          alt=""
                          aria-hidden="true"
                        />
                      </div>
                    </a>
                  </template>
                  {{ $t('default.social.discord') }}
                </n-tooltip>

                <n-tooltip
                  trigger="hover"
                  placement="top"
                >
                  <template #trigger>
                    <a
                      href="https://ko-fi.com/gongeous"
                      target="_blank"
                      rel="noopener noreferrer"
                      :aria-label="$t('default.social.kofi')"
                      class="group relative inline-flex aspect-square w-14 items-center justify-center sm:w-16"
                    >
                      <div
                        class="flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-pink-200/50 shadow-[0_8px_18px_rgba(244,114,182,0.10)] dark:border-black/20 dark:shadow-[0_6px_14px_rgba(2,6,23,0.10)]"
                      >
                        <NuxtImg
                          :src="getImageSrc('emote', 'love')"
                          loading="lazy"
                          preset="iconSm"
                          sizes="60px"
                          class="relative h-[93%] w-[93%] object-contain transition-transform duration-300 group-hover:-translate-y-0.5"
                          alt=""
                          aria-hidden="true"
                        />
                      </div>
                    </a>
                  </template>
                  {{ $t('default.social.kofi') }}
                </n-tooltip>

                <n-tooltip
                  trigger="hover"
                  placement="top"
                >
                  <template #trigger>
                    <a
                      href="https://x.com/gongeo_us"
                      target="_blank"
                      rel="noopener noreferrer"
                      :aria-label="$t('default.social.twitter')"
                      class="group relative inline-flex aspect-square w-14 items-center justify-center sm:w-16"
                    >
                      <div
                        class="flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-sky-200/50 shadow-[0_8px_18px_rgba(56,189,248,0.10)] dark:border-black/20 dark:shadow-[0_6px_14px_rgba(2,6,23,0.10)]"
                      >
                        <NuxtImg
                          :src="getImageSrc('emote', 'news')"
                          loading="lazy"
                          preset="iconSm"
                          sizes="60px"
                          class="relative h-[80%] w-[80%] object-contain transition-transform duration-300 group-hover:-translate-x-0.5"
                          alt=""
                          aria-hidden="true"
                        />
                      </div>
                    </a>
                  </template>
                  {{ $t('default.social.twitter') }}
                </n-tooltip>
              </div>

              <div
                class="flex flex-col flex-wrap justify-center gap-x-12 gap-y-4 pt-1 text-sm sm:flex-row lg:justify-end"
              >
                <div
                  v-for="(group, index) in footerLinkGroups"
                  :key="index"
                  class="flex flex-col items-center gap-2.5 sm:items-start"
                >
                  <template
                    v-for="link in group.items"
                    :key="link.key"
                  >
                    <NuxtLinkLocale
                      v-if="!link.to"
                      no-prefetch
                      :to="`/${link.key}`"
                      class="font-medium text-gray-600 no-underline hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                    >
                      {{ link.rawLabel ?? $t(link.label ?? '') }}
                    </NuxtLinkLocale>
                    <a
                      v-else
                      :href="link.to"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="font-medium text-gray-600 no-underline hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                    >
                      {{ link.rawLabel ?? $t(link.label ?? '') }}
                    </a>
                  </template>
                </div>
              </div>
            </div>

            <n-divider class="my-2" />
            <div class="my-4 flex items-center justify-center gap-4">
              <a
                href="https://www.netlify.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Deploys by Netlify"
                class="opacity-80 transition-opacity duration-200 hover:opacity-100"
              >
                <img
                  src="/images/badges/netlify-dark.svg"
                  alt="Deploys by Netlify"
                  width="114"
                  height="50"
                  class="h-9 w-auto dark:hidden"
                  loading="lazy"
                />
                <img
                  src="/images/badges/netlify-light.svg"
                  alt="Deploys by Netlify"
                  width="114"
                  height="50"
                  class="hidden h-9 w-auto dark:block"
                  loading="lazy"
                />
              </a>
              <a
                href="https://crowdin.com/?utm_term=click-badge-add-on"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Localized with Crowdin"
                class="opacity-80 transition-opacity duration-200 hover:opacity-100"
              >
                <img
                  src="/images/badges/crowdin-on-light.png"
                  srcset="
                    /images/badges/crowdin-on-light.png    1x,
                    /images/badges/crowdin-on-light@2x.png 2x
                  "
                  alt="Crowdin | Agile localization for tech companies"
                  width="140"
                  height="40"
                  class="h-9 w-auto dark:hidden"
                  loading="lazy"
                />
                <img
                  src="/images/badges/crowdin-on-dark.png"
                  srcset="
                    /images/badges/crowdin-on-dark.png    1x,
                    /images/badges/crowdin-on-dark@2x.png 2x
                  "
                  alt="Crowdin | Agile localization for tech companies"
                  width="140"
                  height="40"
                  class="hidden h-9 w-auto dark:block"
                  loading="lazy"
                />
              </a>
            </div>
            <div
              class="space-y-1 text-center text-xs text-gray-500 dark:text-gray-400"
            >
              <n-popover
                trigger="hover"
                placement="top"
              >
                <template #trigger>
                  <p
                    class="cursor-help hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    {{ $t('default.copyright') }}
                  </p>
                </template>
                <div
                  class="max-w-[min(20rem,calc(100vw-5rem))] text-left text-xs"
                >
                  <p>{{ $t('default.disclaimer.content') }}</p>
                  <p class="mt-1">{{ $t('default.disclaimer.rights') }}</p>
                </div>
              </n-popover>
              <p class="flex items-center justify-center gap-1 p-2">
                <span>{{ $t('default.built_with') }}</span>
                <a
                  href="https://www.netlify.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="font-medium text-teal-600 no-underline hover:text-teal-500"
                >
                  Netlify
                </a>
                <span>·</span>
                <a
                  href="https://nuxt.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="font-medium text-green-600 no-underline hover:text-green-500"
                >
                  Nuxt
                </a>
              </p>
            </div>
          </div>
        </n-layout-footer>
      </div>
    </n-layout-content>

    <n-button
      ghost
      circle
      size="small"
      class="fixed right-4 bottom-4 z-20 h-8! w-8! bg-white shadow-[0_0_10px_rgba(244,63,94,0.25),0_0_20px_rgba(168,85,247,0.15)] transition-all duration-300 ease-in-out hover:bg-slate-100 hover:opacity-100 hover:shadow-[0_0_14px_rgba(244,63,94,0.4),0_0_28px_rgba(168,85,247,0.25)] max-lg:size-10! sm:right-8 sm:bottom-8 dark:bg-slate-800 dark:hover:bg-slate-700"
      :class="{
        'visible translate-y-0 opacity-80': showScrollTop,
        'invisible translate-y-4 opacity-0': !showScrollTop,
      }"
      :aria-label="t('default.accessibility.scroll_to_top')"
      @click="scrollToTop"
    >
      <n-icon>
        <ArrowUp />
      </n-icon>
    </n-button>

    <n-drawer
      v-model:show="mobileDrawerOpen"
      placement="left"
      width="min(320px, 100vw)"
    >
      <n-drawer-content
        :closable="false"
        body-content-class="p-0"
      >
        <div class="flex h-full flex-col bg-white dark:bg-slate-900">
          <div
            class="flex h-14 items-center justify-between gap-3 border-b border-white/20 bg-[linear-gradient(to_right,rgb(232,221,249),rgb(252,228,236),rgb(253,237,220))] px-3 backdrop-blur-md dark:border-white/5 dark:bg-[linear-gradient(to_right,rgb(30,27,75),rgb(88,28,100),rgb(120,40,70))]"
          >
            <div class="flex min-w-0 items-center gap-1 sm:gap-2">
              <n-button
                text
                class="h-12 w-12 shrink-0 transition-transform duration-300 hover:scale-105"
                :aria-label="$t('common.close')"
                @click="mobileDrawerOpen = false"
              >
                <n-icon :size="20">
                  <Times />
                </n-icon>
              </n-button>

              <NuxtLinkLocale
                no-prefetch
                to="/"
                class="flex min-w-0 items-center gap-2 pl-1 text-inherit no-underline sm:gap-2.5"
                @click="
                  () => {
                    mobileDrawerOpen = false
                    handleHomeLinkClick()
                  }
                "
              >
                <div
                  class="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-white/60 p-1 shadow-xs ring-1 ring-black/5 backdrop-blur-xs dark:bg-slate-800/40 dark:ring-white/5"
                >
                  <NuxtImg
                    src="images/logo.webp"
                    preset="iconSm"
                    sizes="30px"
                    fit="cover"
                    loading="lazy"
                    :alt="$t('navigation.title')"
                    class="h-full w-full"
                  />
                </div>

                <span
                  class="truncate text-xl font-bold text-slate-900 hover:opacity-80 hover:drop-shadow-xs dark:text-white"
                >
                  {{ $t('navigation.title') }}
                </span>
              </NuxtLinkLocale>
            </div>
          </div>

          <n-scrollbar class="min-h-0 flex-1 px-3 pt-2 pb-4">
            <nav class="space-y-1">
              <div
                v-for="group in navigationGroups"
                :key="group.key"
                class="pb-1"
              >
                <button
                  type="button"
                  class="flex min-h-11 w-full cursor-pointer items-center justify-between gap-1.5 px-4 py-2 text-left text-sm/[1.6] font-semibold"
                  :class="
                    isNavGroupActive(group.key) ||
                    expandedMobileGroup === group.key
                      ? 'text-rose-500 dark:text-rose-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-50'
                  "
                  :aria-expanded="expandedMobileGroup === group.key"
                  :aria-controls="`mobile-nav-${group.key}`"
                  @click="toggleMobileGroup(group.key)"
                >
                  <span>{{ group.label }}</span>
                  <n-icon
                    class="transition-transform duration-200"
                    size="14"
                    :class="{ 'rotate-180': expandedMobileGroup === group.key }"
                  >
                    <CaretDown />
                  </n-icon>
                </button>

                <div :id="`mobile-nav-${group.key}`">
                  <n-collapse-transition
                    appear
                    :show="expandedMobileGroup === group.key"
                  >
                    <ul class="m-0 list-none space-y-0.5 px-1 pt-0 pb-2">
                      <li
                        v-for="item in group.items"
                        :key="item.key"
                      >
                        <NuxtLinkLocale
                          no-prefetch
                          :to="getNavItemPath(item)"
                          class="group flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-3 text-left text-sm no-underline hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-rose-500/80 focus-visible:outline-hidden focus-visible:ring-inset dark:hover:bg-slate-800/80"
                          :class="
                            isNavItemActive(item.key)
                              ? 'text-rose-500 dark:text-rose-400'
                              : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                          "
                          :aria-current="
                            isNavItemActive(item.key) ? 'page' : undefined
                          "
                          @click="handleDrawerLinkClick"
                        >
                          <n-icon
                            size="18"
                            class="shrink-0"
                            :class="
                              isNavItemActive(item.key)
                                ? 'text-rose-500 dark:text-rose-400'
                                : 'text-slate-500 dark:text-slate-400'
                            "
                          >
                            <SvgIcon
                              v-if="item.svgIcon"
                              :name="item.svgIcon"
                            />
                            <component
                              :is="item.icon"
                              v-else
                            />
                          </n-icon>
                          <span>{{ item.label }}</span>
                        </NuxtLinkLocale>
                      </li>
                    </ul>
                  </n-collapse-transition>
                </div>
              </div>
            </nav>
          </n-scrollbar>

          <div
            class="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 px-5 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))] text-sm font-medium lg:hidden dark:border-white/10"
          >
            <LanguageSwitcher drawer />
            <label class="flex min-h-11 cursor-pointer items-center px-2">
              <ThemeSwitcher />
            </label>
          </div>
        </div>
      </n-drawer-content>
    </n-drawer>

    <NuxtLoadingIndicator
      color="#F43F5E"
      error-color="#EF4444"
      :height="3"
      :estimated-progress="estimateLoadingProgress"
      class="motion-reduce:transition-none!"
      aria-hidden="true"
    />
  </n-layout>
</template>

<script setup lang="ts">
  import { NIcon } from 'naive-ui'
  import {
    FileImport,
    Book,
    Bars,
    Times,
    Globe,
    PuzzlePiece,
    CalendarAlt,
    ArrowUp,
    AlignRight,
    Th,
    Tshirt,
    ListAlt,
    SortAmountDown,
    VoteYea,
    ChartBar,
    ChartLine,
    CaretDown,
    Search,
    CommentDots,
    Envelope,
    Gift,
    PaintBrush,
    Palette,
    Shapes,
    Paw,
    Box,
  } from '@vicons/fa'
  import { LATEST_FIVE_STAR_BANNER_ID } from '~~/data/config'

  type NavigationItem = {
    key: string
    label: string
    icon?: Component
    svgIcon?: 'sparkles' | 'wardrobe'
    to?: string
  }

  type NavigationGroup = {
    key: string
    label: string
    items: NavigationItem[]
  }

  const { t, locale, locales } = useI18n()
  const localePath = useLocalePath()
  const route = useRoute()
  const { getImageSrc } = imageProvider()
  const nuxtApp = useNuxtApp()
  const loading = useState<boolean>('loading', () => false)
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const latestBannerStatsPath = computed(
    () => `/global/${getBannerSlug(LATEST_FIVE_STAR_BANNER_ID)}`
  )

  nuxtApp.hook('page:start', () => {
    loading.value = true
  })

  nuxtApp.hook('page:finish', () => {
    requestAnimationFrame(() => {
      loading.value = false
    })
  })

  nuxtApp.hook('app:error', () => {
    loading.value = false
  })

  // Same easing as Nuxt's default. With reduced motion the bar is shown at full
  // width and does not move.
  const estimateLoadingProgress = (duration: number, elapsed: number) =>
    prefersReducedMotion.value
      ? 100
      : (200 / Math.PI) * Math.atan(((elapsed / duration) * 100) / 50)

  const navigationGroups = computed<NavigationGroup[]>(() => [
    {
      key: 'data',
      label: t('navigation.groups.data'),
      items: [
        { key: 'tracker', label: t('navigation.tracker'), icon: Book },
        {
          key: 'wardrobe',
          label: t('navigation.wardrobe'),
          svgIcon: 'wardrobe',
        },
        {
          key: 'eurekas',
          label: t('navigation.eurekas'),
          svgIcon: 'sparkles',
        },
        { key: 'stats', label: t('navigation.stats'), icon: ChartBar },
        { key: 'global', label: t('navigation.global'), icon: Globe },
        { key: 'import', label: t('navigation.import'), icon: FileImport },
      ],
    },
    {
      key: 'banner',
      label: t('navigation.groups.banner'),
      items: [
        { key: 'banners', label: t('navigation.banner'), icon: CalendarAlt },
        { key: 'timeline', label: t('navigation.timeline'), icon: AlignRight },
        {
          key: 'banner-stats',
          label: t('global.banner_stats.title'),
          icon: ChartLine,
          to: latestBannerStatsPath.value,
        },
      ],
    },
    {
      key: 'compendium',
      label: t('navigation.groups.compendium'),
      items: [
        { key: 'outfits', label: t('navigation.outfit'), icon: Tshirt },
        { key: 'items', label: t('navigation.item'), icon: ListAlt },
        {
          key: 'makeups',
          label: t('navigation.makeup'),
          icon: PaintBrush,
        },
        { key: 'props', label: t('navigation.props'), icon: Box },

        { key: 'search', label: t('search_page.title'), icon: Search },
        {
          key: 'random',
          label: t('search_page.lucky_machine_title'),
          icon: Gift,
        },
        {
          key: 'momo',
          label: t('common.momo'),
          icon: Paw,
        },
      ],
    },
    {
      key: 'community',
      label: t('navigation.groups.community'),
      items: [
        {
          key: 'tierlist',
          label: t('navigation.tierlist'),
          icon: SortAmountDown,
        },
        {
          key: 'create',
          label: t('navigation.creation_hub'),
          icon: Shapes,
        },
        { key: 'vanity', label: t('studio.title'), icon: Palette },
        { key: 'lookbook', label: t('navigation.lookbook'), icon: Th },
        {
          key: 'vote',
          label: t('vote.navigation'),
          icon: VoteYea,
        },
        { key: 'quiz', label: t('quiz.title'), icon: PuzzlePiece },
        {
          key: 'feedback',
          label: t('feedback.queue_title'),
          icon: CommentDots,
        },
        {
          key: 'contact',
          label: t('navigation.contact'),
          icon: Envelope,
        },
      ],
    },
  ])

  const footerLinkGroups = computed<
    {
      items: { key: string; label?: string; rawLabel?: string; to?: string }[]
    }[]
  >(() => [
    {
      items: [
        { key: 'faq', label: 'navigation.faq' },
        { key: 'about', label: 'navigation.about' },
        { key: 'contact', label: 'navigation.contact' },
        {
          key: 'crowdin',
          label: 'default.language_switcher.help_translate',
          to: 'https://crowdin.com/project/gongeous',
        },
      ],
    },
    {
      items: [
        {
          key: 'official',
          label: 'navigation.official_website',
          to:
            locale.value === 'zh'
              ? 'https://infinitynikki.nuanpaper.com'
              : 'https://infinitynikki.infoldgames.com',
        },
        {
          key: 'nuan5',
          rawLabel:
            locale.value === 'zh'
              ? '无暖助手'
              : locale.value === 'tw'
                ? '無暖助手'
                : 'Nuan5.Pro',
          to: 'https://nuan5.pro',
        },
        {
          key: 'nikki-albums',
          rawLabel:
            locale.value === 'zh'
              ? '暖暖相册'
              : locale.value === 'tw'
                ? '暖暖相冊'
                : 'Nikki Albums',
          to: 'https://nikki.ranaxro.com/',
        },
      ],
    },
  ])

  const routeLocaleCodes = computed(() =>
    (locales.value as { code: string }[]).map((entry) => entry.code)
  )

  const activeRouteSegment = computed(() => {
    const pathSegments = route.path.split('/').filter(Boolean)
    const firstSegment = pathSegments[0] || ''
    const isLocalePrefix = routeLocaleCodes.value.includes(firstSegment)
    const mainSegment = isLocalePrefix ? pathSegments[1] : pathSegments[0]

    return mainSegment || ''
  })
  const activeRouteSubSegment = computed(() => {
    const pathSegments = route.path.split('/').filter(Boolean)
    const firstSegment = pathSegments[0] || ''
    const isLocalePrefix = routeLocaleCodes.value.includes(firstSegment)

    return isLocalePrefix ? pathSegments[2] : pathSegments[1]
  })
  const isBannerStatsRoute = computed(
    () =>
      activeRouteSegment.value === 'global' &&
      Boolean(activeRouteSubSegment.value)
  )

  const navItemGroupMap = computed<Record<string, string>>(() => {
    const map = Object.fromEntries(
      navigationGroups.value.flatMap((group) =>
        group.items.map((item) => [item.key, group.key] as const)
      )
    )

    return {
      ...map,
      global: isBannerStatsRoute.value ? 'banner' : 'data',
      ranking: 'community',
    }
  })

  const activeNavGroupKey = computed(
    () => navItemGroupMap.value[activeRouteSegment.value] ?? null
  )
  const trackerMenuColumnKeys = new Set(['tracker', 'wardrobe', 'eurekas'])
  const trackerMenuSecondaryColumnKeys = ['stats', 'global', 'import']
  const compendiumMenuColumnKeys = new Set([
    'outfits',
    'items',
    'makeups',
    'props',
  ])
  const compendiumMenuSecondaryColumnKeys = ['search', 'random', 'momo']

  const openDesktopGroup = ref<string | null>(null)
  const mobileDrawerOpen = ref(false)
  const expandedMobileGroup = ref<string | null>(null)
  const showScrollTop = ref(false)
  const scrollbarRef = ref<HTMLElement | null>(null)
  const desktopMenuCenter = ref<number | null>(null)
  const desktopNavRef = ref<HTMLElement | null>(null)
  // A menu opened by hover is pinned, not closed, by the first mouse click.
  const openedByHover = ref(false)

  const openDesktopMenuGroup = computed<NavigationGroup | null>(() => {
    return (
      navigationGroups.value.find(
        (group) => group.key === openDesktopGroup.value
      ) ?? null
    )
  })

  const desktopMenuColumns = computed<NavigationItem[][]>(() => {
    const items = openDesktopMenuGroup.value?.items ?? []

    if (items.length === 0) return []

    if (openDesktopGroup.value === 'data') {
      return [
        items.filter((item) => trackerMenuColumnKeys.has(item.key)),
        trackerMenuSecondaryColumnKeys
          .map((key) => items.find((item) => item.key === key))
          .filter((item): item is NavigationItem => Boolean(item)),
      ].filter((column) => column.length > 0)
    }

    if (openDesktopGroup.value === 'community') {
      const firstColumnSize = Math.ceil(items.length / 2)
      return [items.slice(0, firstColumnSize), items.slice(firstColumnSize)]
    }

    if (openDesktopGroup.value !== 'compendium') return [items]

    return [
      items.filter((item) => compendiumMenuColumnKeys.has(item.key)),
      compendiumMenuSecondaryColumnKeys
        .map((key) => items.find((item) => item.key === key))
        .filter((item): item is NavigationItem => Boolean(item)),
    ].filter((column) => column.length > 0)
  })

  const desktopMenuHeight = computed(() => {
    const itemsCount = Math.max(
      0,
      ...desktopMenuColumns.value.map((column) => column.length)
    )
    return itemsCount > 0 ? `${itemsCount * 44 + 14}px` : undefined
  })

  const desktopMenuWidth = computed(() => {
    const columnsCount = desktopMenuColumns.value.length
    return columnsCount > 0
      ? `${columnsCount * 200 + Math.max(0, columnsCount - 1) * 4 + 12}px`
      : undefined
  })

  const isNavItemActive = (key: string) =>
    key === 'banner-stats'
      ? isBannerStatsRoute.value
      : activeRouteSegment.value === key &&
        !(key === 'global' && isBannerStatsRoute.value)
  const isNavGroupActive = (groupKey: string) =>
    activeNavGroupKey.value === groupKey

  const resetDesktopMenu = () => {
    openDesktopGroup.value = null
  }

  const closeAllMenus = () => {
    resetDesktopMenu()
    mobileDrawerOpen.value = false
  }

  const openMobileDrawer = () => {
    resetDesktopMenu()
    expandedMobileGroup.value =
      activeNavGroupKey.value ?? navigationGroups.value[0]?.key ?? null
    mobileDrawerOpen.value = true
  }

  const toggleMobileGroup = (groupKey: string) => {
    expandedMobileGroup.value =
      expandedMobileGroup.value === groupKey ? null : groupKey
  }

  const openDesktopMenu = (groupKey: string, button: HTMLElement) => {
    const trigger = button.closest<HTMLElement>('[data-desktop-nav-trigger]')
    if (!trigger) return
    desktopMenuCenter.value = trigger.offsetLeft + trigger.offsetWidth / 2

    openDesktopGroup.value = groupKey
  }

  const getDesktopTrigger = (groupKey: string) =>
    desktopNavRef.value?.querySelector<HTMLElement>(
      `[data-desktop-nav-key="${groupKey}"]`
    )

  const getDesktopMenuLinks = () =>
    Array.from(
      desktopNavRef.value?.querySelectorAll<HTMLElement>(
        '[data-desktop-nav-popup] a'
      ) ?? []
    )

  const focusFirstDesktopMenuLink = () => {
    // The panel is still expanding, so focusing must not scroll it.
    getDesktopMenuLinks()[0]?.focus({ preventScroll: true })
  }

  // Hover is for mice only: a tap would otherwise open the menu through
  // emulated mouse events and then close it again with its click.
  const handleDesktopTriggerEnter = (groupKey: string, event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || openDesktopGroup.value === groupKey) {
      return
    }

    openedByHover.value = true
    openDesktopMenu(
      groupKey,
      (event.currentTarget as HTMLElement).firstElementChild as HTMLElement
    )
  }

  const handleDesktopTriggerClick = (groupKey: string, event: MouseEvent) => {
    // `detail` is 0 when Enter or Space activates the button.
    const pinsHoverMenu = openedByHover.value && event.detail > 0
    openedByHover.value = false

    if (openDesktopGroup.value !== groupKey) {
      openDesktopMenu(groupKey, event.currentTarget as HTMLElement)
    } else if (!pinsHoverMenu) {
      resetDesktopMenu()
    }
  }

  // The panel sits after all the triggers in the DOM, so Tab is redirected to
  // keep each group's links right after its trigger.
  const handleDesktopTriggerKeyDown = async (
    groupKey: string,
    event: KeyboardEvent
  ) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      openedByHover.value = false
      openDesktopMenu(groupKey, event.currentTarget as HTMLElement)
      await nextTick()
      focusFirstDesktopMenuLink()
    } else if (
      event.key === 'Tab' &&
      !event.shiftKey &&
      openDesktopGroup.value === groupKey
    ) {
      event.preventDefault()
      focusFirstDesktopMenuLink()
    }
  }

  const handleDesktopMenuKeyDown = (event: KeyboardEvent) => {
    const groupKey = openDesktopGroup.value
    if (event.key !== 'Tab' || !groupKey) return

    const links = getDesktopMenuLinks()

    if (event.shiftKey) {
      if (event.target !== links[0]) return
      event.preventDefault()
      getDesktopTrigger(groupKey)?.focus()
      return
    }

    if (event.target !== links.at(-1)) return

    // After the last group, the browser's own order already leaves the nav.
    const groups = navigationGroups.value
    const nextGroup =
      groups[groups.findIndex((group) => group.key === groupKey) + 1]
    if (!nextGroup) return

    event.preventDefault()
    getDesktopTrigger(nextGroup.key)?.focus()
  }

  const handleDesktopFocusOut = (event: FocusEvent) => {
    const nextTarget = event.relatedTarget as HTMLElement | null
    const groupKey = openDesktopGroup.value
    // No target means a click on something unfocusable; pointerdown handles it.
    if (!nextTarget || !groupKey) return

    if (
      nextTarget === getDesktopTrigger(groupKey) ||
      nextTarget.closest('[data-desktop-nav-popup]')
    ) {
      return
    }

    resetDesktopMenu()
  }

  const shouldKeepDesktopMenuOpen = (event: PointerEvent) => {
    const nextTarget = event.relatedTarget as HTMLElement | null

    return Boolean(
      nextTarget?.closest(
        '[data-desktop-nav-trigger], [data-desktop-nav-popup]'
      )
    )
  }

  const handleDesktopPointerLeave = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || shouldKeepDesktopMenuOpen(event)) {
      return
    }
    resetDesktopMenu()
  }

  useEventListener('pointerdown', (event: PointerEvent) => {
    const target = event.target as Element | null
    if (
      openDesktopGroup.value &&
      !target?.closest('[data-desktop-nav-trigger], [data-desktop-nav-panel]')
    ) {
      resetDesktopMenu()
    }
  })

  const getNavItemPath = (item: NavigationItem) => item.to ?? `/${item.key}`

  // Modified clicks open a new tab, so the menu stays for the next pick.
  const isModifiedClick = (event: MouseEvent) =>
    event.metaKey || event.ctrlKey || event.shiftKey || event.altKey

  const handleDesktopLinkClick = (event: MouseEvent) => {
    if (isModifiedClick(event)) return

    // Keyboard users keep their place once the focused link is removed.
    if (event.detail === 0 && openDesktopGroup.value) {
      getDesktopTrigger(openDesktopGroup.value)?.focus()
    }
    resetDesktopMenu()
  }

  const handleDrawerLinkClick = (event: MouseEvent) => {
    if (!isModifiedClick(event)) closeAllMenus()
  }

  // Pages that render a window of a long list (banner history) listen for
  // this to render everything above first, so the scroll reaches the top.
  const scrollToTop = async () => {
    window.dispatchEvent(new Event('app:scroll-to-top'))
    await nextTick()
    scrollbarRef.value?.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  const stripTrailingSlash = (path: string) => path.replace(/\/+$/, '') || '/'

  // The header logo links to the landing page; when already there, the link
  // is a no-op, so scroll the content back to the top instead.
  const handleHomeLinkClick = () => {
    if (
      stripTrailingSlash(route.path) === stripTrailingSlash(localePath('/'))
    ) {
      void scrollToTop()
    }
  }

  const skipToContent = () => {
    document.getElementById('main-content')?.focus()
  }

  const onScroll = (event: Event) => {
    const target = event.target as HTMLElement
    showScrollTop.value = target.scrollTop > 1000
  }

  const { direction } = useSwipe(() => (import.meta.client ? window : null), {
    threshold: 50,
    onSwipe() {
      if (direction.value === 'left' && mobileDrawerOpen.value) {
        mobileDrawerOpen.value = false
      }
    },
  })

  const handleGlobalKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return

    if (
      openDesktopGroup.value &&
      desktopNavRef.value?.contains(document.activeElement)
    ) {
      getDesktopTrigger(openDesktopGroup.value)?.focus()
    }
    closeAllMenus()
  }

  watch(
    () => route.fullPath,
    () => {
      resetDesktopMenu()
      mobileDrawerOpen.value = false
      expandedMobileGroup.value = activeNavGroupKey.value

      // i18n's preserveScrollOnLocaleSwitch marks locale switches with
      // scrollToTop: false; keep the content scroll position for those.
      if (route.meta.scrollToTop === false) return

      if (scrollbarRef.value) {
        scrollbarRef.value.scrollTo({
          top: 0,
          behavior: 'instant',
        })
      }
    }
  )

  watch(isDesktop, (value) => {
    if (value) {
      mobileDrawerOpen.value = false
    }
  })

  onMounted(() => {
    expandedMobileGroup.value =
      activeNavGroupKey.value ?? navigationGroups.value[0]?.key ?? null
    window.addEventListener('keydown', handleGlobalKeyDown)
  })

  onUnmounted(() => {
    window.removeEventListener('keydown', handleGlobalKeyDown)
  })
</script>
