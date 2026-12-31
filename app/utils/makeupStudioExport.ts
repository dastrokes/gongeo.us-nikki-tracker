import { h, render, type Component } from 'vue'
import type { StudioSlot } from '~~/shared/utils/makeupStudioAssets'

type Scene = ReturnType<typeof studioComposition>
type Triple = [number, number, number]
export type StudioExportDetail = {
  slot: StudioSlot
  label: string
  name: string
  /** Nothing equipped: drawn as an empty strip. */
  natural: boolean
}
export type StudioExportSource = Omit<StudioExportDetail, 'natural'> & {
  source: string
  version: string
  /** The outfit's picture; without one, the icon takes its place. */
  image?: string
  icon: Component
}

// Left iris in the original 1200 × 1562 portrait: center X, center Y, radius.
const iris = [385, 828, 68] as const
const maxSamples = 5000

const toLinear = (value: number) => {
  const v = value / 255
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}
const toGamma = (v: number) =>
  Math.round(
    255 *
      Math.min(
        1,
        Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)
      )
  )
function toOklab(red: number, green: number, blue: number): Triple {
  const r = toLinear(red)
  const g = toLinear(green)
  const b = toLinear(blue)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}
function toCss([lightness, a, b]: Triple) {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map(toGamma)
  return 'rgb(' + rgb.join(',') + ')'
}
const distance = (a: Triple, b: Triple) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const chroma = (color: Triple) => Math.hypot(color[1], color[2])

function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas is unavailable')
  return { canvas, ctx }
}

function pixels(image: HTMLImageElement, width: number, height: number) {
  const { ctx } = createCanvas(width, height)
  ctx.drawImage(image, 0, 0, width, height)
  return ctx.getImageData(0, 0, width, height).data
}

// Weighted k-means over the pixels a piece visibly changes on the bare face.
function samplePalette(
  slot: StudioSlot,
  layer: Uint8ClampedArray,
  [left, top, width, height]: Scene['layers'][number]['rect'],
  base: Uint8ClampedArray,
  baseWidth: number
) {
  let samples: { weight: number; color: Triple }[] = []
  const lenses = slot === 'contactLenses'
  const brows = slot === 'eyebrows'
  const step = slot === 'baseMakeup' ? 4 : 2
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const p = (y * width + x) * 4
      const alpha = layer[p + 3]! / 255
      if (alpha < (brows ? 0.12 : 0.5)) continue
      const baseX = x + left
      const baseY = y + top
      if (lenses && Math.hypot(baseX - iris[0], baseY - iris[1]) > iris[2])
        continue
      const q = (baseY * baseWidth + baseX) * 4
      const blend = (i: number) =>
        layer[p + i]! * alpha + base[q + i]! * (1 - alpha)
      const color = toOklab(blend(0), blend(1), blend(2))
      const skin = toOklab(base[q]!, base[q + 1]!, base[q + 2]!)
      // Bangs are far more saturated than any skin tone and tint the brows.
      if (brows && chroma(skin) > 0.06) continue
      const change = distance(color, skin)
      if (!lenses && change < 0.05) continue
      const c = chroma(color)
      // Lenses favor their vivid iris colors, brows their most solid strokes.
      const weight = lenses
        ? alpha * c * c
        : brows
          ? change * change
          : alpha * change * (0.03 + c)
      if (weight > 0) samples.push({ weight, color })
    }
  }
  if (!samples.length) return []
  if (samples.length > maxSamples) {
    const every = Math.ceil(samples.length / maxSamples)
    samples = samples.filter((_, i) => i % every === 0)
  }

  // Start from the strongest sample, then the ones furthest from those chosen.
  let centers: Triple[] = [
    samples.reduce((a, b) => (b.weight > a.weight ? b : a)).color,
  ]
  const count = Math.min(lenses ? 6 : 4, samples.length)
  while (centers.length < count) {
    let best = -1
    let next = centers[0]!
    for (const { weight, color } of samples) {
      const score =
        Math.sqrt(weight) * Math.min(...centers.map((c) => distance(c, color)))
      if (score > best) {
        best = score
        next = color
      }
    }
    centers.push(next)
  }
  let weights: number[] = []
  for (let round = 0; round < 12; round++) {
    const sums = centers.map(() => [0, 0, 0, 0])
    for (const { weight, color } of samples) {
      let nearest = 0
      centers.forEach((center, i) => {
        if (distance(center, color) < distance(centers[nearest]!, color))
          nearest = i
      })
      const sum = sums[nearest]!
      sum[0]! += weight
      color.forEach((value, i) => (sum[i + 1]! += weight * value))
    }
    centers = sums.map((sum, i) =>
      sum[0]
        ? [sum[1]! / sum[0], sum[2]! / sum[0], sum[3]! / sum[0]]
        : centers[i]!
    )
    weights = sums.map((sum) => sum[0]!)
  }
  const total = weights.reduce((a, b) => a + b, 0)
  return centers
    .map((color, i) => ({ color, weight: weights[i]! }))
    .filter(({ weight }) => weight / total > 0.06)
    .sort(({ color: a }, { color: b }) =>
      lenses ? Math.atan2(a[2], a[1]) - Math.atan2(b[2], b[1]) : b[0] - a[0]
    )
}

const palettes = new Map<string, Promise<string[]>>()
let basePixels: { src: string; data: Promise<Uint8ClampedArray> } | undefined

/** Colors an equipped piece shows on the bare face, as on the share card. */
export function studioPalette(scene: Scene, slot: StudioSlot) {
  const base = scene.layers[0]!
  const layer = scene.layers.find((layer) => layer.slot === slot)
  if (!layer) return Promise.resolve([])
  const key = base.src + '|' + layer.src
  const cached = palettes.get(key)
  if (cached) return cached
  if (basePixels?.src !== base.src)
    basePixels = {
      src: base.src,
      data: loadImage(base.src).then((image) =>
        pixels(image, scene.width, scene.height)
      ),
    }
  const [, , width, height] = layer.rect
  const { data } = basePixels
  const sample = async (src: string) =>
    samplePalette(
      slot,
      pixels(await loadImage(src), width, height),
      layer.rect,
      await data,
      scene.width
    )
  // A lens that changes color shows one color per phase, in order: the strongest,
  // with light ones ahead of the dark parts all phases share. Like the preview,
  // it keeps to the first phase when another is missing.
  const strength = ({ color, weight }: { color: Triple; weight: number }) =>
    weight * color[0]
  const others = slot === 'contactLenses' ? scene.lens.colors : []
  const palette = Promise.all([
    sample(layer.src),
    Promise.all(others.map(sample)).catch(() => []),
  ]).then(([first, phases]) =>
    (phases.length
      ? [first, ...phases].map((colors) =>
          colors.reduce((a, b) => (strength(b) > strength(a) ? b : a))
        )
      : first
    ).map(({ color }) => toCss(color))
  )
  palettes.set(key, palette)
  palette.catch(() => {
    palettes.delete(key)
    basePixels = undefined
  })
  return palette
}

// Both slides share these, so they read as one set.
const exportWidth = 1080
const exportHeight = 1440
const exportPadding = 44
const paper = '#fffafb'
const ink = '#261e31'
const mutedInk = '#695869'
const site = 'gongeo.us'

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  width: number,
  locale: string
) {
  const lines = ['']
  // Word segments also give Chinese and Japanese names places to wrap.
  const words = new Intl.Segmenter(locale, { granularity: 'word' }).segment(
    text
  )
  for (const { segment } of words) {
    const line = lines.at(-1)! + segment
    if (lines.at(-1) && ctx.measureText(line.trimEnd()).width > width)
      lines.push(segment.trimStart())
    else lines[lines.length - 1] = line
  }
  return lines.map((line) => line.trim())
}

async function loadImage(src: string) {
  const image = new Image()
  image.crossOrigin = 'anonymous'
  image.src = src
  await image.decode()
  return image
}

// Composite before scaling so eye layers can't round to different pixels.
async function composePlate(scene: Scene) {
  const [images, hair] = await Promise.all([
    Promise.all(scene.layers.map(({ src }) => loadImage(src))),
    scene.hairColor && loadImage(scene.hairColor.src),
  ])
  const plate = createCanvas(scene.width, scene.height)
  drawStudioLayers(
    plate.ctx,
    scene,
    images,
    prepareStudioHairColor(scene, images, hair)
  )
  return plate
}

async function loadLogoAndFonts(text: string) {
  const [logo] = await Promise.all([
    loadImage('/images/logo.webp'),
    // Only Outfit: loading a fallback that isn't installed rejects.
    Promise.all(
      [400, 500, 600].map((weight) =>
        document.fonts.load(weight + ' 25px Outfit', text + site)
      )
    ).catch(() => undefined),
  ])
  return logo
}

/** Wraps all texts at the largest size that keeps each to `maxLines`. */
function fitTexts(
  texts: string[],
  {
    font,
    weight,
    width,
    locale,
    size,
    minSize,
    maxLines,
  }: {
    font: string
    weight: number
    width: number
    locale: string
    size: number
    minSize: number
    maxLines: number
  }
) {
  const { ctx } = createCanvas(1, 1)
  for (; ; size--) {
    ctx.font = weight + ' ' + size + 'px ' + font
    const lines = texts.map((text) =>
      text ? wrapText(ctx, text, width, locale) : []
    )
    const fits = lines.every(
      (text) =>
        text.length <= maxLines &&
        text.every((line) => ctx.measureText(line).width <= width)
    )
    if (fits || size <= minSize) return { size, lines, font: ctx.font }
  }
}

const barHeight = 22
function drawStrip(
  ctx: CanvasRenderingContext2D,
  colors: string[],
  x: number,
  y: number,
  width: number
) {
  ctx.fillStyle = paletteGradient(ctx, colors, [x, 0, x + width, 0])
  ctx.beginPath()
  ctx.roundRect(x, y, width, barHeight, barHeight / 2)
  ctx.fill()
}

function paletteGradient(
  ctx: CanvasRenderingContext2D,
  colors: string[],
  line: [number, number, number, number]
) {
  const gradient = ctx.createLinearGradient(...line)
  colors.forEach((color, i) =>
    gradient.addColorStop(i / Math.max(1, colors.length - 1), color)
  )
  return gradient
}

const logoHeight = 26
function drawSite(
  ctx: CanvasRenderingContext2D,
  logo: HTMLImageElement,
  font: string,
  right: number,
  top: number
) {
  ctx.fillStyle = mutedInk
  ctx.font = '600 18px ' + font
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  ctx.fillText(site, right, top + logoHeight / 2 + 1)
  const width = (logoHeight * logo.naturalWidth) / logo.naturalHeight
  ctx.drawImage(
    logo,
    right - ctx.measureText(site).width - 8 - width,
    top,
    width,
    logoHeight
  )
}

export async function renderStudioExport(
  scene: Scene,
  details: StudioExportDetail[] | null,
  locale: string
) {
  const plate = await composePlate(scene)
  const { left, top, viewWidth, viewHeight } = scene
  if (!details) {
    const { canvas, ctx } = createCanvas(viewWidth, viewHeight)
    ctx.drawImage(plate.canvas, -left, -top)
    return toPng(canvas)
  }

  const width = exportWidth
  const padding = exportPadding
  const gap = 24
  const font = getComputedStyle(document.body).fontFamily
  const logo = await loadLogoAndFonts(
    details.map(({ label, name }) => label + name).join('')
  )
  const colorStrips = await Promise.all(
    details.map(({ slot }) => studioPalette(scene, slot))
  )

  const column =
    (width - 2 * padding - gap * (details.length - 1)) / details.length
  const names = fitTexts(
    details.map(({ name }) => name),
    {
      font,
      weight: 600,
      width: column,
      locale,
      size: 25,
      minSize: 16,
      maxLines: 2,
    }
  )
  const lineHeight = Math.round(names.size * 1.14)
  const nameLines = Math.max(0, ...names.lines.map((lines) => lines.length))

  const nameTop = 28 + barHeight + 14 + 26
  const logoTop = details.length ? nameTop + nameLines * lineHeight + 14 : 22
  const panelHeight = logoTop + logoHeight + 22
  const scale = width / viewWidth
  const portraitHeight = Math.min(
    exportHeight - panelHeight,
    Math.floor(viewHeight * scale)
  )
  const { canvas, ctx } = createCanvas(width, portraitHeight + panelHeight)
  ctx.imageSmoothingQuality = 'high'
  // The close-up needs a lower crop to keep the lips above the panel.
  const cropTop =
    top +
    (viewHeight - portraitHeight / scale) *
      (scene.frame === 'eyes' ? 0.75 : 0.5)
  ctx.drawImage(
    plate.canvas,
    left,
    cropTop,
    viewWidth,
    portraitHeight / scale,
    0,
    0,
    width,
    portraitHeight
  )

  ctx.translate(0, portraitHeight)
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, width, panelHeight)
  ctx.textBaseline = 'top'
  details.forEach(({ label, natural }, i) => {
    ctx.globalAlpha = 1
    const x = padding + i * (column + gap)
    const colors = colorStrips[i]!
    if (colors.length) drawStrip(ctx, colors, x, 28, column)
    else if (natural) {
      ctx.strokeStyle = 'rgb(148 163 184 / 0.7)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.roundRect(x + 1, 29, column - 2, barHeight - 2, barHeight / 2)
      ctx.stroke()
    }
    ctx.globalAlpha = natural ? 0.7 : 1
    ctx.fillStyle = mutedInk
    ctx.font = '500 18px ' + font
    ctx.fillText(label, x, 28 + barHeight + 14, column)
    if (!natural) ctx.fillStyle = ink
    ctx.font = names.font
    names.lines[i]!.forEach((line, j) =>
      ctx.fillText(line, x, nameTop + j * lineHeight, column)
    )
  })
  ctx.globalAlpha = 1
  drawSite(ctx, logo, font, width - padding, logoTop)
  return toPng(canvas)
}

// Square close-ups on the 1200 × 1562 portrait: left, top, size.
const closeUps: Record<StudioSlot, [number, number, number]> = {
  baseMakeup: [305, 480, 600],
  eyebrows: [303, 590, 215],
  eyelashes: [274, 735, 148],
  contactLenses: [315, 758, 141],
  lips: [475, 1070, 200],
}

async function loadIcon(icon: Component, color: string) {
  const host = document.createElement('div')
  render(h(icon), host)
  const svg = host.querySelector('svg')!
  svg.style.color = color
  // Firefox does not draw an SVG without its own size.
  const { width, height } = svg.viewBox.baseVal
  svg.setAttribute('width', String(width))
  svg.setAttribute('height', String(height))
  const source = new XMLSerializer().serializeToString(svg)
  render(null, host)
  return loadImage('data:image/svg+xml,' + encodeURIComponent(source))
}

/** The slide after the portrait: each equipped piece and where it is from. */
export async function renderStudioSources(
  scene: Scene,
  pieces: StudioExportSource[],
  locale: string
) {
  const font = getComputedStyle(document.body).fontFamily
  const [plate, logo, palettes, pictures] = await Promise.all([
    composePlate(scene),
    loadLogoAndFonts(
      pieces
        .map(({ label, name, source, version }) =>
          [label, name, source, version].join('')
        )
        .join('')
    ),
    Promise.all(pieces.map(({ slot }) => studioPalette(scene, slot))),
    Promise.all(
      pieces.map(async ({ image, icon }) => {
        const outfit = image && (await loadImage(image).catch(() => undefined))
        return outfit ? { outfit } : { icon: await loadIcon(icon, '#b77b93') }
      })
    ),
  ])
  const { canvas, ctx } = createCanvas(exportWidth, exportHeight)
  ctx.imageSmoothingQuality = 'high'
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, exportWidth, exportHeight)

  const row = 236
  const gap = 26
  const nameLeft = exportPadding + row + gap
  const panelWidth = 424
  const panelLeft = exportWidth - exportPadding - panelWidth
  const nameWidth = panelLeft - gap - nameLeft
  const pictureWidth = 161
  const sourceLeft = panelLeft + pictureWidth + 18
  const sourceWidth = panelWidth - pictureWidth - 18 - 14
  const fit = (
    texts: string[],
    weight: number,
    width: number,
    size: number,
    minSize: number
  ) =>
    fitTexts(texts, {
      font,
      weight,
      width,
      locale,
      size,
      minSize,
      maxLines: 3,
    })
  const names = fit(
    pieces.map(({ name }) => name),
    600,
    nameWidth,
    37,
    22
  )
  const sources = fit(
    pieces.map(({ source }) => source),
    600,
    sourceWidth,
    28,
    20
  )
  const versions = fit(
    pieces.map(({ version }) => version),
    400,
    sourceWidth,
    23,
    18
  )
  const drawText = (
    { size, lines, font }: typeof names,
    i: number,
    x: number,
    y: number
  ) => {
    const lineHeight = Math.round(size * 1.16)
    ctx.font = font
    lines[i]!.forEach((line, j) =>
      ctx.fillText(line, x, y + (j + 0.5) * lineHeight)
    )
    return y + lines[i]!.length * lineHeight
  }
  const heightOf = ({ size, lines }: typeof names, i: number) =>
    lines[i]!.length * Math.round(size * 1.16)

  // A look with fewer pieces keeps its rows in the middle of the slide.
  const used = 5 * row + 4 * gap
  const top =
    exportPadding + (used - pieces.length * row - (pieces.length - 1) * gap) / 2
  pieces.forEach(({ slot, label }, i) => {
    const y = top + i * (row + gap)
    const colors = palettes[i]!
    ctx.textBaseline = 'middle'

    const [cropLeft, cropTop, cropSize] = closeUps[slot]
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(exportPadding, y, row, row, 24)
    ctx.clip()
    ctx.drawImage(
      plate.canvas,
      cropLeft,
      cropTop,
      cropSize,
      cropSize,
      exportPadding,
      y,
      row,
      row
    )
    ctx.restore()

    const labelHeight = 33
    let textTop =
      y + (row - barHeight - 12 - labelHeight - heightOf(names, i)) / 2
    if (colors.length) drawStrip(ctx, colors, nameLeft, textTop, 179)
    textTop += barHeight + 12
    ctx.fillStyle = mutedInk
    ctx.font = '500 26px ' + font
    ctx.fillText(label, nameLeft, textTop + labelHeight / 2, nameWidth)
    ctx.fillStyle = ink
    drawText(names, i, nameLeft, textTop + labelHeight)

    ctx.save()
    ctx.beginPath()
    ctx.roundRect(panelLeft, y, panelWidth, row, 24)
    ctx.fillStyle = '#fff'
    ctx.shadowColor = 'rgb(120 40 90 / 0.08)'
    ctx.shadowBlur = 18
    ctx.shadowOffsetY = 6
    ctx.fill()
    ctx.shadowColor = 'transparent'
    ctx.strokeStyle = '#f3e3e9'
    ctx.lineWidth = 4
    ctx.stroke()
    ctx.clip()
    ctx.fillStyle = '#fff'
    ctx.fillRect(panelLeft, y, panelWidth, row)
    ctx.fillStyle = '#ffe9f0'
    ctx.fillRect(panelLeft, y, pictureWidth, row)
    if (colors.length) {
      // A hint of the makeup's own colors ties the row together.
      ctx.globalAlpha = 0.17
      ctx.fillStyle = paletteGradient(ctx, colors, [
        panelLeft + 40,
        y,
        panelLeft + pictureWidth - 40,
        y + row,
      ])
      ctx.fillRect(panelLeft, y, pictureWidth, row)
      ctx.globalAlpha = 1
    }
    const { outfit, icon } = pictures[i]!
    const place = (image: HTMLImageElement, width: number, height: number) => {
      const scale = Math.min(
        width / image.naturalWidth,
        height / image.naturalHeight
      )
      return [image.naturalWidth * scale, image.naturalHeight * scale] as const
    }
    const centerX = panelLeft + pictureWidth / 2
    if (outfit) {
      const [width, height] = place(outfit, pictureWidth, row)
      ctx.drawImage(
        outfit,
        centerX - width / 2,
        y + row - height,
        width,
        height
      )
    } else if (icon) {
      ctx.beginPath()
      ctx.arc(centerX, y + row / 2, 52, 0, Math.PI * 2)
      ctx.fillStyle = 'rgb(255 255 255 / 0.92)'
      ctx.fill()
      const [width, height] = place(icon, 46, 46)
      ctx.drawImage(
        icon,
        centerX - width / 2,
        y + (row - height) / 2,
        width,
        height
      )
    }
    ctx.restore()

    const sourceTop =
      y + (row - heightOf(sources, i) - 4 - heightOf(versions, i)) / 2
    ctx.fillStyle = ink
    const versionTop = drawText(sources, i, sourceLeft, sourceTop) + 4
    ctx.fillStyle = mutedInk
    drawText(versions, i, sourceLeft, versionTop)
  })
  drawSite(
    ctx,
    logo,
    font,
    exportWidth - exportPadding,
    exportHeight - 22 - logoHeight
  )
  return toPng(canvas)
}

async function toPng(canvas: HTMLCanvasElement) {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/png')
  )
  if (!blob) throw new Error('PNG export failed')
  return blob
}
