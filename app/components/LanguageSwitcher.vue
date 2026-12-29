<template>
  <n-dropdown
    :options="languageOptions"
    trigger="click"
    @select="handleLanguageSelect"
  >
    <button
      v-if="drawer"
      :aria-label="
        $t('default.accessibility.language_switcher') +
        ', ' +
        localeProperties.name
      "
      type="button"
      class="flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-lg px-2 text-left hover:bg-black/3 focus-visible:ring-2 focus-visible:ring-rose-500/80 dark:hover:bg-white/8"
    >
      <n-icon :size="18">
        <SvgIcon name="language" />
      </n-icon>
      <span class="truncate text-slate-600 dark:text-slate-300">
        {{ localeProperties.name }}
      </span>
      <n-icon :size="12"><CaretDown /></n-icon>
    </button>
    <n-button
      v-else
      :aria-label="$t('default.accessibility.language_switcher')"
      text
      size="tiny"
      class="flex h-7 w-7 items-center justify-center rounded-full bg-black/3 text-slate-600 transition-colors duration-200 hover:bg-black/5 hover:text-slate-800 focus-visible:ring-2 focus-visible:ring-rose-500/80 focus-visible:outline-hidden motion-reduce:transition-none dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/8 dark:hover:text-slate-100"
    >
      <n-icon :size="18">
        <SvgIcon name="language" />
      </n-icon>
    </n-button>
  </n-dropdown>
</template>

<script setup lang="ts">
  import { CaretDown } from '@vicons/fa'
  import type { SupportedLocaleCode } from '~/locales/locales'

  defineProps<{ drawer?: boolean }>()

  const { locales, localeProperties, setLocale, t } = useI18n()

  const languageOptions = computed(() => {
    const localeOptions = (
      locales.value as { code: string; name: string }[]
    ).map((l) => ({
      label: l.name,
      key: l.code,
    }))

    return [
      ...localeOptions,
      {
        type: 'divider',
        key: 'divider',
      },
      {
        label: t('default.language_switcher.help_translate'),
        key: 'crowdin',
        props: {
          onClick: () => {
            window.open('https://crowdin.com/project/gongeous', '_blank')
          },
        },
      },
    ]
  })

  const handleLanguageSelect = async (key: string) => {
    if (key === 'crowdin') return
    await setLocale(key as SupportedLocaleCode)
  }
</script>
