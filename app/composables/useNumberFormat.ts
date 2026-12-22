import { intlLocaleMap } from '~/locales/locales'

export const useNumberFormat = () => {
  const { locale } = useI18n()
  const intlLocale = computed(() => intlLocaleMap[locale.value] ?? 'en-US')
  const formatNumber = (value: number | null | undefined) =>
    new Intl.NumberFormat(intlLocale.value).format(value ?? 0)

  return { intlLocale, formatNumber }
}
