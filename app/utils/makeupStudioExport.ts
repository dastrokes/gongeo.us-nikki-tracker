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

const labelStyle = '500 18px '
const nameStyle = (size: number) => '600 ' + size + 'px '
const maxNameLines = 2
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

export async function renderStudioExport(
  scene: Scene,
  details: StudioExportDetail[] | null,
  locale: string
) {
  const images = await Promise.all(
    scene.layers.map(({ src }) => loadImage(src))
  )
  // Composite before scaling so eye layers can't round to different pixels.
  const plate = createCanvas(scene.width, scene.height)
  scene.layers.forEach((layer, i) =>
    plate.ctx.drawImage(images[i]!, ...layer.rect)
  )
  const { left, top, viewWidth, viewHeight } = scene
  if (!details) {
    const { canvas, ctx } = createCanvas(viewWidth, viewHeight)
    ctx.drawImage(plate.canvas, -left, -top)
    return toPng(canvas)
  }

  const width = 1080
  const padding = 44
  const gap = 24
  const barHeight = 22
  const font = getComputedStyle(document.body).fontFamily
  const text = details.map(({ label, name }) => label + name).join('')
  const [logo] = await Promise.all([
    loadImage('/images/logo.webp'),
    // Only Outfit: loading a fallback that isn't installed rejects.
    Promise.all([
      document.fonts.load(labelStyle + 'Outfit', text),
      document.fonts.load(nameStyle(25) + 'Outfit', text + site),
    ]).catch(() => undefined),
  ])

  const colorStrips = await Promise.all(
    details.map(({ slot }) => studioPalette(scene, slot))
  )

  // One name size per card: the largest that keeps every name to two lines.
  const column =
    (width - 2 * padding - gap * (details.length - 1)) / details.length
  const measure = createCanvas(1, 1).ctx
  let nameSize = 26
  let names: string[][]
  do {
    nameSize--
    measure.font = nameStyle(nameSize) + font
    names = details.map(({ name }) => wrapText(measure, name, column, locale))
  } while (
    nameSize > 16 &&
    names.some(
      (lines) =>
        lines.length > maxNameLines ||
        lines.some((line) => measure.measureText(line).width > column)
    )
  )
  const lineHeight = Math.round(nameSize * 1.14)
  const nameLines = Math.max(0, ...names.map((lines) => lines.length))

  const logoHeight = 26
  const nameTop = 28 + barHeight + 14 + 26
  const logoTop = details.length ? nameTop + nameLines * lineHeight + 14 : 22
  const panelHeight = logoTop + logoHeight + 22
  const scale = width / viewWidth
  const portraitHeight = Math.min(
    1440 - panelHeight,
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
  ctx.fillStyle = '#fffafb'
  ctx.fillRect(0, 0, width, panelHeight)
  ctx.textBaseline = 'top'
  ctx.lineCap = 'round'
  ctx.lineWidth = barHeight
  details.forEach(({ label, natural }, i) => {
    ctx.globalAlpha = 1
    const x = padding + i * (column + gap)
    const colors = colorStrips[i]!
    if (colors.length) {
      const gradient = ctx.createLinearGradient(x, 0, x + column, 0)
      colors.forEach((color, j) =>
        gradient.addColorStop(j / Math.max(1, colors.length - 1), color)
      )
      ctx.strokeStyle = gradient
      ctx.beginPath()
      ctx.moveTo(x + barHeight / 2, 28 + barHeight / 2)
      ctx.lineTo(x + column - barHeight / 2, 28 + barHeight / 2)
      ctx.stroke()
    } else if (natural) {
      ctx.save()
      ctx.strokeStyle = 'rgb(148 163 184 / 0.7)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.roundRect(x + 1, 29, column - 2, barHeight - 2, barHeight / 2)
      ctx.stroke()
      ctx.restore()
    }
    ctx.globalAlpha = natural ? 0.7 : 1
    ctx.fillStyle = '#695869'
    ctx.font = labelStyle + font
    ctx.fillText(label, x, 28 + barHeight + 14, column)
    if (!natural) ctx.fillStyle = '#261e31'
    ctx.font = nameStyle(nameSize) + font
    names[i]!.forEach((line, j) =>
      ctx.fillText(line, x, nameTop + j * lineHeight, column)
    )
  })
  ctx.globalAlpha = 1

  ctx.fillStyle = '#695869'
  ctx.font = '600 18px ' + font
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  ctx.fillText(site, width - padding, logoTop + logoHeight / 2 + 1)
  const logoWidth = (logoHeight * logo.naturalWidth) / logo.naturalHeight
  ctx.drawImage(
    logo,
    width - padding - ctx.measureText(site).width - 8 - logoWidth,
    logoTop,
    logoWidth,
    logoHeight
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
