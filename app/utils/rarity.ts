export const RARITY_COLORS = {
  8: '#8b5cf6', // violet-500 (Star Crown)
  6: '#a21caf', // fuchsia-700
  5: '#f59e0b', // amber-500
  4: '#0ea5e9', // sky-500
  3: '#14b8a6', // teal-500
  2: '#64748b', // slate-500
} as const

// Text on light surfaces; same shades as the light --quality-text-*
const LIGHT_TEXT_COLORS = {
  8: '#8b5cf6',
  6: '#a21caf',
  5: '#ea8a06',
  4: '#0b96d8',
  3: '#0d9488',
  2: '#64748b',
} as const

const BG_COLORS = {
  8: '#F5F3FF', // bg-violet-50
  6: '#FDF4FF', // bg-fuchsia-50
  5: '#FFFBEB', // bg-amber-50
  4: '#EFF8FF', // bg-sky-50
  3: '#F0FDFA', // bg-teal-50
  2: '#F9FAFB', // bg-slate-50
} as const

export const getQualityColor = (quality: number) => {
  return (
    RARITY_COLORS[quality as keyof typeof RARITY_COLORS] || RARITY_COLORS[2]
  )
}

/**
 * Readable rarity text for DOM styles. A CSS variable, so it follows the theme
 * without JS; use getQualityColor for charts, canvas, fills, and icons.
 */
export const getQualityTextColor = (quality: number) =>
  `var(--quality-text-${quality in RARITY_COLORS ? quality : 2})`

export const getQualityBackgroundColor = (quality: number) =>
  BG_COLORS[quality as keyof typeof BG_COLORS] ?? BG_COLORS[2]

export const getQualityTextTheme = (quality: number) => {
  const color = getQualityColor(quality)

  // Low opacity background with the readable text shade
  return {
    color: `${color}25`, // ~15% opacity background
    textColor: getQualityTextColor(quality),
    borderColor: `${color}40`, // ~25% opacity border
  }
}

/**
 * Returns a Naive UI Tag color object for tags over artwork. The pale fill is
 * the same in both themes, so the text is always the light-surface shade.
 */
export const getQualityTagTheme = (quality: number) => {
  const color = RARITY_COLORS[quality as keyof typeof RARITY_COLORS]
  return {
    color: `${BG_COLORS[quality as keyof typeof BG_COLORS]}99`, // 60%, so dark art cannot swallow the label
    textColor: LIGHT_TEXT_COLORS[quality as keyof typeof LIGHT_TEXT_COLORS],
    borderColor: `${color}80`,
  }
}

/**
 * Returns a Naive UI Button color properties
 */
export const getQualityButtonTheme = (quality: number, active: boolean) => {
  const color = getQualityColor(quality)

  if (active) {
    return {
      color: color,
      textColor: '#FFFFFF',
    }
  }

  return {
    color: `${color}1A`,
    textColor: getQualityTextColor(quality),
  }
}

/**
 * Returns a style object for a subtle quality-colored overlay
 */
export const getQualityOverlayStyle = (quality?: number | null) => {
  const color = getQualityColor(quality ?? 2)
  // ~10% opacity for a very subtle tint
  return {
    backgroundColor: `${color}1A`,
  }
}

export const getQualityRingStyle = (quality: number) => {
  const color = getQualityColor(quality)
  return {
    outline: `2px outset ${color}66`,
  }
}

export const getQualityGradient = (quality: number) => {
  switch (quality) {
    case 8:
      return 'bg-linear-to-br from-violet-50 to-violet-200 ring-violet-200/20 hover:ring-violet-200/80 dark:from-violet-900 dark:to-violet-950 dark:ring-violet-900/20 dark:hover:ring-violet-900/80'
    case 6:
      return 'bg-linear-to-br from-fuchsia-50 to-fuchsia-200 ring-fuchsia-200/20 hover:ring-fuchsia-200/80 dark:from-fuchsia-900 dark:to-fuchsia-950 dark:ring-fuchsia-900/20 dark:hover:ring-fuchsia-900/80'
    case 5:
      return 'bg-linear-to-br from-amber-50 to-amber-200 ring-amber-200/20 hover:ring-amber-200/80 dark:from-amber-900 dark:to-amber-950 dark:ring-amber-900/20 dark:hover:ring-amber-900/80'
    case 4:
      return 'bg-linear-to-br from-sky-50 to-sky-200 ring-sky-200/20 hover:ring-sky-200/80 dark:from-sky-900 dark:to-sky-950 dark:ring-sky-900/20 dark:hover:ring-sky-900/80'
    case 3:
      return 'bg-linear-to-br from-teal-50 to-teal-200 ring-teal-200/20 hover:ring-teal-200/80 dark:from-teal-900 dark:to-teal-950 dark:ring-teal-900/20 dark:hover:ring-teal-900/80'
    case 2:
      return 'bg-linear-to-br from-slate-50 to-slate-200 ring-slate-200/20 hover:ring-slate-200/80 dark:from-slate-800 dark:to-slate-900 dark:ring-slate-800/20 dark:hover:ring-slate-800/80'
    default:
      return 'bg-linear-to-br from-slate-50 to-slate-200 ring-slate-200/20 hover:ring-slate-200/80 dark:from-slate-800 dark:to-slate-900 dark:ring-slate-800/20 dark:hover:ring-slate-800/80'
  }
}

export const getCardImageSeparationStyle = (isDark: boolean) => {
  return {
    filter: isDark
      ? 'drop-shadow(0 4px 8px rgba(2,6,23,0.16))'
      : 'drop-shadow(0 3px 6px rgba(15,23,42,0.08))',
  }
}

/**
 * Text label for a quality value: the in-game Star Crown name for quality 8
 * (generated into misc.json), otherwise "N★".
 */
export const formatQualityLabel = (
  quality: number,
  t: (key: string) => string
) => (isStarCrownQuality(quality) ? t('quality.8') : `${quality}★`)
