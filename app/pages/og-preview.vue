<script setup lang="ts">
  import {
    Book,
    CalendarAlt,
    CaretDown,
    ChartBar,
    ChevronDown,
    Filter,
    Globe,
    Lock,
    Moon,
    Search,
    ShareAlt,
    Star,
    Tshirt,
    User,
  } from '@vicons/fa'

  definePageMeta({
    layout: false,
  })

  if (!import.meta.dev) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Page Not Found',
    })
  }

  const og = computed(() => createOgImageProps())
  const featureIcons = [Book, ChartBar, CalendarAlt, Search, Tshirt, ShareAlt]

  useHead({
    title: 'OG Preview',
    meta: [{ name: 'robots', content: 'noindex, nofollow' }],
  })
</script>

<template>
  <div
    data-og-root="true"
    :lang="og.locale"
    class="og-canvas grid h-[630px] w-[1200px] grid-cols-[252px_minmax(0,1fr)] gap-6 overflow-hidden py-3 pr-4 pl-9 text-slate-950"
  >
    <div class="grid grid-rows-[auto_1fr_auto] justify-items-center py-8">
      <div
        class="flex items-center gap-3 text-[34px] leading-none font-bold tracking-tight"
      >
        <img
          :src="og.logoImage"
          alt=""
          class="size-12 rounded-2xl bg-white/75 object-contain p-1 shadow-[0_8px_24px_rgba(109,40,217,0.12)] ring-1 ring-purple-200/50"
          width="48"
          height="48"
        />
        {{ og.siteName }}
      </div>

      <div class="grid min-h-72 w-full content-between self-center">
        <h1
          class="text-center font-bold tracking-tight"
          :class="og.locale === 'zh' && 'space-y-8'"
        >
          <span
            class="block font-semibold text-slate-700"
            :class="
              og.locale === 'zh'
                ? 'text-[32px] leading-10'
                : 'text-[23px] leading-8'
            "
          >
            {{ og.gameTitle }}
          </span>
          <span
            class="og-accent mx-auto block w-fit text-[40px] leading-[1.05]"
          >
            {{ og.headline }}
          </span>
        </h1>
        <div
          class="mx-auto mt-3 flex w-54 items-center gap-2 text-rose-400"
          aria-hidden="true"
        >
          <span class="h-px flex-1 bg-rose-200" />
          <n-icon size="11"><Star /></n-icon>
          <span class="h-px flex-1 bg-rose-200" />
        </div>
        <ul
          class="mx-auto mt-4 grid w-fit grid-cols-2 gap-y-4 leading-6 font-medium text-slate-700"
          :class="
            og.locale === 'zh' ? 'gap-x-6 text-[17px]' : 'gap-x-3 text-[15px]'
          "
        >
          <li
            v-for="(feature, index) in og.features"
            :key="feature"
            class="flex items-center gap-2 whitespace-nowrap"
          >
            <n-icon
              size="13"
              class="shrink-0 text-indigo-600"
              aria-hidden="true"
            >
              <component :is="featureIcons[index]" />
            </n-icon>
            {{ feature }}
          </li>
        </ul>
      </div>

      <img
        :src="og.mascotImage"
        alt=""
        class="size-32 object-contain drop-shadow-[0_6px_12px_rgba(109,40,217,0.13)]"
        width="128"
        height="128"
      />
    </div>

    <div
      class="og-window grid min-h-0 grid-rows-[36px_48px_minmax(0,1fr)] overflow-hidden rounded-[28px] bg-white shadow-[0_22px_56px_rgba(88,28,100,0.18)]"
    >
      <div
        class="grid grid-cols-[1fr_auto_1fr] items-center border-b border-slate-200/80 bg-white px-4"
      >
        <div
          class="flex items-center gap-1.5"
          aria-hidden="true"
        >
          <span class="size-2.5 rounded-full bg-rose-300" />
          <span class="size-2.5 rounded-full bg-amber-300" />
          <span class="size-2.5 rounded-full bg-emerald-300" />
        </div>
        <div
          class="flex h-5 w-49 items-center justify-center gap-1.5 rounded-full bg-slate-100 text-[10px] font-medium text-slate-600"
        >
          <n-icon
            size="8"
            aria-hidden="true"
            ><Lock
          /></n-icon>
          {{ og.siteName }}
        </div>
      </div>

      <div
        class="og-site-header flex items-center gap-3 border-b border-white/75 px-4"
      >
        <div class="flex shrink-0 items-center gap-1.5 text-[14px] font-bold">
          <img
            :src="og.logoImage"
            alt=""
            class="size-6 rounded-lg bg-white/65 object-contain p-0.5 ring-1 ring-black/5"
            width="24"
            height="24"
          />
          {{ og.siteName }}
        </div>
        <div class="flex flex-1 items-center justify-center gap-1">
          <div
            v-for="label in og.navLabels"
            :key="label"
            class="flex items-center gap-1 px-3 py-1.5 text-[13px] font-semibold whitespace-nowrap text-slate-600"
          >
            {{ label }}
            <n-icon
              size="8"
              aria-hidden="true"
              ><CaretDown
            /></n-icon>
          </div>
        </div>
        <div
          class="flex shrink-0 items-center gap-2.5 text-slate-600"
          aria-hidden="true"
        >
          <n-icon size="12"><Search /></n-icon>
          <div
            class="flex items-center gap-2.5 border-l border-slate-400/50 pl-2.5"
          >
            <n-icon size="12"><Globe /></n-icon>
            <n-icon size="12"><Moon /></n-icon>
          </div>
          <span
            class="grid size-6 place-items-center rounded-full bg-white/65 ring-1 ring-black/5"
          >
            <n-icon size="12"><User /></n-icon>
          </span>
        </div>
      </div>

      <div
        class="og-site-body grid min-h-0 grid-cols-[minmax(0,1fr)_292px] gap-3 p-4"
      >
        <div class="grid min-h-0 grid-rows-2 gap-3">
          <img
            v-for="banner in og.bannerImages"
            :key="banner"
            :src="banner"
            alt=""
            class="h-full min-h-0 w-full rounded-xl bg-violet-50 object-cover shadow-sm"
          />
        </div>

        <div class="grid min-h-0 grid-rows-[158px_110px_minmax(0,1fr)] gap-3">
          <div class="rounded-2xl border border-[#ddd2e8]/75 bg-white/95 p-3">
            <div
              class="flex items-center gap-1.5 text-[14px] leading-5 font-bold text-slate-900"
            >
              <n-icon
                size="12"
                class="text-rose-600"
                aria-hidden="true"
                ><Book
              /></n-icon>
              {{ og.trackerTitle }}
            </div>
            <div class="mt-2 grid grid-cols-3 gap-2">
              <div
                v-for="card in og.statCards"
                :key="card.label"
              >
                <div class="text-[11px] leading-4 text-slate-600">
                  {{ card.label }}
                </div>
                <div class="text-[18px] leading-6 font-bold tabular-nums">
                  {{ card.value }}
                </div>
              </div>
            </div>
            <div class="mt-2 grid grid-cols-5 gap-1.5">
              <div
                v-for="item in og.itemCards"
                :key="item.image"
                class="relative aspect-square rounded-lg bg-amber-100"
              >
                <img
                  :src="item.image"
                  alt=""
                  class="size-full object-contain"
                />
                <div
                  class="absolute right-0 bottom-0 rounded-full bg-rose-600 px-1 text-[10px] leading-[14px] font-semibold text-white tabular-nums"
                >
                  {{ item.pullsToObtain }}
                </div>
              </div>
            </div>
          </div>

          <div class="rounded-2xl border border-[#ddd2e8]/75 bg-white/95 p-3">
            <div
              class="flex items-center gap-1.5 text-[14px] leading-5 font-bold text-slate-900"
            >
              <n-icon
                size="12"
                class="text-rose-600"
                aria-hidden="true"
                ><Search
              /></n-icon>
              {{ og.whimSearchTitle }}
            </div>
            <div
              class="mt-1.5 flex h-7 items-center gap-2 rounded-full border border-violet-100 bg-slate-50 py-0.5 pr-0.5 pl-2.5 text-slate-500"
            >
              <n-icon size="12">
                <Search />
              </n-icon>
              <n-icon
                size="10"
                class="ml-auto"
              >
                <Filter />
              </n-icon>
              <span
                class="rounded-full bg-rose-600 px-2.5 text-[10px] leading-5 font-semibold text-white"
              >
                {{ og.searchLabel }}
              </span>
            </div>
            <div class="mt-1.5 grid grid-cols-3 gap-1.5">
              <div
                v-for="label in og.filterLabels"
                :key="label"
                class="flex items-center justify-between gap-1 rounded-full border border-violet-100 px-2 text-[10px] leading-[18px] text-slate-600"
              >
                {{ label }}
                <n-icon
                  size="8"
                  class="text-slate-500"
                >
                  <ChevronDown />
                </n-icon>
              </div>
            </div>
          </div>

          <div
            class="flex min-h-0 flex-col rounded-2xl border border-[#ddd2e8]/75 bg-white/95 p-3"
          >
            <div
              class="flex items-center gap-1.5 text-[14px] leading-5 font-bold text-slate-900"
            >
              <n-icon
                size="12"
                class="text-rose-600"
                aria-hidden="true"
                ><Tshirt
              /></n-icon>
              {{ og.compendiumTitle }}
            </div>
            <div class="mt-2 grid min-h-0 flex-1 grid-cols-4 gap-1.5">
              <img
                v-for="outfit in og.outfitImages"
                :key="outfit"
                :src="outfit"
                alt=""
                class="h-full min-h-0 w-full rounded-lg bg-linear-to-b from-violet-50 to-rose-50 object-cover object-top"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
  .og-canvas {
    color-scheme: light;
    font-family:
      'Outfit', 'Microsoft YaHei', 'PingFang SC', 'Noto Sans CJK SC',
      ui-sans-serif, system-ui, sans-serif;
    background:
      radial-gradient(
        ellipse at 65% 0%,
        rgb(232 221 249 / 0.85),
        transparent 64%
      ),
      radial-gradient(
        ellipse at 13% 54%,
        rgb(252 231 243 / 0.85),
        transparent 55%
      ),
      linear-gradient(135deg, #f8fafc 48%, #fdf1e9 100%);
  }

  .og-accent {
    color: #c084fc;
    background-image: linear-gradient(
      to right in oklab,
      #c084fc,
      #f472b6,
      #fb923c
    );
    background-size: 117% 100%;
    background-clip: text;
    -webkit-text-fill-color: transparent;
  }

  .og-window {
    transform: rotate(-0.45deg);
  }

  .og-site-header {
    background: linear-gradient(
      to right,
      rgb(232 221 249 / 0.78),
      rgb(252 228 236 / 0.76),
      rgb(253 237 220 / 0.74)
    );
  }

  .og-site-body {
    background:
      radial-gradient(
        ellipse at 50% 0%,
        rgb(232 221 249 / 0.56),
        transparent 68%
      ),
      #f8fafc;
  }
</style>
