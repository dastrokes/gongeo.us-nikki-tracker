import { mkdir, writeFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { createConnection } from 'node:net'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const repoRoot = path.resolve(__dirname, '..')
const publicDir = path.join(repoRoot, 'public')
const outputPath = path.join(publicDir, 'og.jpg')
const outputPathZh = path.join(publicDir, 'og-zh.jpg')

const host = process.env.OG_HOST || '127.0.0.1'
const port = Number(process.env.OG_PORT || 3000)
const previewBasePath = '/og-preview'

const serverUrl = `http://${host}:${port}`
const viewport = { width: 1200, height: 630 }

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const canReachServer = () =>
  new Promise((resolve) => {
    const socket = createConnection({
      host,
      port,
      signal: AbortSignal.timeout(1000),
    })

    socket.once('connect', () => {
      socket.destroy()
      resolve(true)
    })
    socket.once('error', () => resolve(false))
  })

const waitForServer = async (timeoutMs = 60_000) => {
  const start = Date.now()

  while (Date.now() - start < timeoutMs) {
    if (await canReachServer()) return

    await sleep(1000)
  }

  throw new Error(`Timed out waiting for Nuxt dev server at ${serverUrl}`)
}

const launchBrowser = async () => {
  const executablePath = process.env.PLAYWRIGHT_EXECUTABLE_PATH
  if (executablePath) return chromium.launch({ executablePath })

  try {
    return await chromium.launch()
  } catch (error) {
    if (!error.message.includes("Executable doesn't exist")) throw error
  }

  const launchErrors = []
  for (const channel of ['chromium', 'chrome', 'msedge']) {
    try {
      const browser = await chromium.launch({ channel })
      console.log(
        `Using ${channel} because Playwright's headless shell is missing`
      )
      return browser
    } catch (error) {
      if (
        !/Executable doesn't exist|Chromium distribution .* is not (?:found|supported)/.test(
          error.message
        )
      ) {
        launchErrors.push(error)
      }
    }
  }

  throw new Error(
    'No Chromium browser could be launched. Run `npm exec -- playwright-core install chromium --only-shell` or set PLAYWRIGHT_EXECUTABLE_PATH to a working Chromium executable.',
    { cause: launchErrors[0] }
  )
}

const env = {
  ...process.env,
  HOST: host,
  PORT: String(port),
  NUXT_HOST: host,
  NUXT_PORT: String(port),
}

const startServer = () => {
  if (process.platform === 'win32') {
    return spawn(
      'cmd.exe',
      [
        '/d',
        '/c',
        'npm',
        'exec',
        '--',
        'nuxi',
        'dev',
        '--host',
        host,
        '--port',
        String(port),
        '--strict-port',
      ],
      {
        cwd: repoRoot,
        stdio: 'inherit',
        env,
      }
    )
  }

  return spawn(
    'npm',
    [
      'exec',
      '--',
      'nuxi',
      'dev',
      '--host',
      host,
      '--port',
      String(port),
      '--strict-port',
    ],
    {
      cwd: repoRoot,
      stdio: 'inherit',
      env,
      detached: true,
    }
  )
}

const stopServer = async (devProcess) => {
  if (!devProcess || devProcess.killed) return

  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(devProcess.pid), '/T', '/F'], {
      stdio: 'ignore',
    })
  } else {
    try {
      process.kill(-devProcess.pid, 'SIGINT')
    } catch {
      devProcess.kill('SIGINT')
    }
  }

  await sleep(800)

  if (!devProcess.killed && process.platform !== 'win32') {
    try {
      process.kill(-devProcess.pid, 'SIGTERM')
    } catch {
      devProcess.kill('SIGTERM')
    }
  }
}

const captureOg = async (page, lang) => {
  const previewUrl = `${serverUrl}${previewBasePath}?lang=${lang}`
  const response = await page.goto(previewUrl, {
    waitUntil: 'domcontentloaded',
    timeout: 30_000,
  })
  if (!response?.ok()) {
    throw new Error(`Could not load ${previewUrl} (HTTP ${response?.status()})`)
  }

  const selector = `[data-og-root="true"][lang="${lang}"]`
  const root = page.locator(selector)
  await root.waitFor({ state: 'visible', timeout: 30_000 })
  await page.waitForFunction(
    (selector) =>
      Array.from(document.querySelectorAll(`${selector} img`)).every(
        (image) => image.complete
      ),
    selector,
    { timeout: 30_000 }
  )

  const missingImages = await root
    .locator('img')
    .evaluateAll((images) =>
      images.filter((image) => !image.naturalWidth).map((image) => image.src)
    )
  if (missingImages.length) {
    throw new Error(
      `Images failed to load for ${previewUrl}:\n${missingImages.join('\n')}`
    )
  }
  const size = await root.boundingBox()
  if (size?.width !== viewport.width || size?.height !== viewport.height) {
    throw new Error(
      `Unexpected OG preview size for ${lang}: ${size?.width}×${size?.height}`
    )
  }

  return root.screenshot({
    type: 'jpeg',
    quality: 94,
    animations: 'disabled',
    timeout: 30_000,
  })
}

let browser = null
let devProcess = null
let startedServer = false

try {
  browser = await launchBrowser()

  const serverAlreadyRunning = await canReachServer()

  if (serverAlreadyRunning) {
    console.log(`Using existing server at ${serverUrl}`)
  } else {
    console.log(`Starting Nuxt dev server at ${serverUrl}`)

    devProcess = startServer()
    startedServer = true

    devProcess.on('error', (error) => {
      throw error
    })

    await waitForServer()
  }

  const page = await browser.newPage({
    viewport,
    colorScheme: 'light',
  })

  await page.route('**/*', (route) => {
    const url = route.request().url()

    if (
      url.includes('umami') ||
      url.includes('googletagmanager') ||
      url.includes('google-analytics') ||
      url.includes('doubleclick') ||
      url.includes('adsbygoogle')
    ) {
      return route.abort()
    }

    return route.continue()
  })

  const english = await captureOg(page, 'en')
  const chinese = await captureOg(page, 'zh')

  await mkdir(publicDir, { recursive: true })
  await writeFile(outputPath, english)
  await writeFile(outputPathZh, chinese)
  console.log(`Generated ${outputPath} and ${outputPathZh}`)
} finally {
  if (browser) {
    await browser.close()
  }

  if (startedServer) {
    await stopServer(devProcess)
  }
}
