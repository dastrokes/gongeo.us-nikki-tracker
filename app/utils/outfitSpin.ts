// <outfit-spin>: drag-to-rotate outfit turntable that fits its container.
// Based on gongeo.us-outfit-render data/turntable-prototype/outfit-spin.js, plus momentum and state events.
// <outfit-spin srcset="spin-720.mp4 720w" frames="120" fps="30" turn="4"></outfit-spin>
// It fills the container's width at 3:4. The video is fetched when visible or on first touch/drag,
// at the smallest width that covers width x devicePixelRatio (capped by max-dpr), and upgraded when the element
// grows. A swap keeps the current angle and never shows a blank frame: the new video is seeked off-screen, then shown.
// Events: `spinloading` (first video requested), `rendition` (a video is on screen),
// `spinplayback` (automatic rotation state),
// `spinprogress` (fraction of the current revolution completed),
// `spinplaybackerror` (could not start playback) and `spinerror` (video unavailable).

export interface OutfitSpinElement extends HTMLElement {
  rotateBy(frames: number): void
  resetView(): void
  togglePlayback(): void
  stopPlayback(): void
}

interface SpinSource {
  url: string
  w: number
}

interface SpinPlayback {
  startTime: number
  lastTime: number
  passedFront: boolean
  raf: number
}

// Momentum: velocity decays with this time constant (ms), like native scroll flings.
const GLIDE_TAU_MS = 100
// Below this speed (frames/ms) a release does not glide, and a glide stops.
const GLIDE_MIN_SPEED = 0.01
const GLIDE_STOP_SPEED = 0.004
// Cap so a wild flick cannot spin for ages: 0.4 frames/ms = 400 frames/s.
const GLIDE_MAX_SPEED = 0.4
// Velocity is measured over the last part of the drag; a finger held still before release does not glide.
const VELOCITY_WINDOW_MS = 100
const RELEASE_STALE_MS = 60

const PLAYBACK_TURN_SECONDS = 5

const defineOutfitSpinElement = () => {
  class OutfitSpin extends HTMLElement implements OutfitSpinElement {
    static observedAttributes = ['srcset']

    vids: HTMLVideoElement[]
    front = 0
    cur: SpinSource | null = null
    pos = 0
    seeking = false
    requested: number | null = null
    started = false
    ready = false
    drag: { x: number; p: number } | null = null
    samples: { t: number; p: number }[] = []
    raf = 0
    token: object | null = null
    playback: SpinPlayback | null = null
    ro?: ResizeObserver
    io?: IntersectionObserver

    constructor() {
      super()
      const r = this.attachShadow({ mode: 'open' })
      r.innerHTML = `<style>
      :host{display:block;position:relative;aspect-ratio:3/4;overflow:hidden;touch-action:pan-y pinch-zoom;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;cursor:grab}
      :host([dragging]){cursor:grabbing}
      video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;opacity:0}
      video.on{opacity:1}</style><video aria-hidden="true" muted playsinline preload="auto"></video><video aria-hidden="true" muted playsinline preload="auto"></video>`
      this.vids = [...r.querySelectorAll('video')]
    }

    get N() {
      return +(this.getAttribute('frames') ?? 120)
    }

    get FPS() {
      return +(this.getAttribute('fps') ?? 30)
    }

    sources(): SpinSource[] {
      return (this.getAttribute('srcset') ?? '')
        .split(',')
        .map((s) => s.trim().split(/\s+/))
        .filter((p) => p[0])
        .map(([url, w]) => ({ url: url!, w: parseInt(w ?? '') || 0 }))
        .sort((a, b) => a.w - b.w)
    }

    pick() {
      const S = this.sources()
      if (!S.length) return null
      const connection = (
        navigator as Navigator & { connection?: { saveData?: boolean } }
      ).connection
      if (connection?.saveData) return S[0]!
      const dpr = Math.min(
        devicePixelRatio || 1,
        +(this.getAttribute('max-dpr') ?? 3)
      )
      const need = this.clientWidth * dpr * 0.9 // 10% slack: a 1050 px need takes 1080, not the next size up
      return S.find((s) => s.w >= need) ?? S.at(-1)!
    }

    frame() {
      const N = this.N
      return ((Math.round(this.pos) % N) + N) % N
    }

    attributeChangedCallback() {
      if (this.started) {
        this.cur = null
        this.load()
      }
    }

    connectedCallback() {
      const start = () => {
        if (this.isConnected && !this.started) {
          this.started = true
          this.io?.disconnect()
          this.load()
        }
      }
      this.ro = new ResizeObserver(() => this.started && this.load())
      this.ro.observe(this)
      this.io = new IntersectionObserver(
        (entries) => entries.some((entry) => entry.isIntersecting) && start()
      )
      this.io.observe(this)
      // Drag speed: one full turn per `turn` widths of horizontal drag (default 3).
      // On release the turntable keeps the finger's speed and slows down, like a fling.
      this.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return
        start()
        this.beginManualRotation()
        this.drag = { x: e.clientX, p: this.pos }
        this.samples = [{ t: e.timeStamp, p: this.pos }]
        this.setPointerCapture(e.pointerId)
        this.setAttribute('dragging', '')
      })
      this.addEventListener('pointermove', (e) => {
        if (!this.drag) return
        const turn = +(this.getAttribute('turn') ?? 3)
        this.pos =
          this.drag.p +
          (e.clientX - this.drag.x) / ((this.clientWidth * turn) / this.N)
        this.samples.push({ t: e.timeStamp, p: this.pos })
        while (
          this.samples.length > 2 &&
          e.timeStamp - this.samples[0]!.t > VELOCITY_WINDOW_MS
        )
          this.samples.shift()
        this.seek()
      })
      const end = (e: PointerEvent, glide: boolean) => {
        if (!this.drag) return
        this.drag = null
        this.removeAttribute('dragging')
        const first = this.samples[0]
        const last = this.samples.at(-1)
        this.samples = []
        if (
          !glide ||
          !first ||
          !last ||
          last.t === first.t ||
          e.timeStamp - last.t > RELEASE_STALE_MS
        )
          return
        this.startGlide((last.p - first.p) / (last.t - first.t))
      }
      this.addEventListener('pointerup', (e) => end(e, true))
      // The browser took over (e.g. a vertical scroll): stop without gliding.
      this.addEventListener('pointercancel', (e) => end(e, false))
      for (const v of this.vids) {
        v.addEventListener('seeked', () => {
          if (v !== this.vids[this.front]) return
          this.seeking = false
          this.seek()
        })
        v.addEventListener('pause', () => {
          if (v === this.vids[this.front] && v.paused && !v.ended)
            this.stopPlayback()
        })
        v.addEventListener('ended', () => {
          const playback = this.playback
          if (v === this.vids[this.front] && playback)
            this.finishPlayback(v, playback)
        })
        v.addEventListener('timeupdate', () => {
          // Keep the end condition checked even when animation frames are throttled.
          if (v === this.vids[this.front]) this.updatePlayback(v)
        })
        v.addEventListener('error', () => {
          if (v !== this.vids[this.front] || !this.ready) return
          this.stopPlayback()
          v.classList.remove('on')
          this.dispatchEvent(new CustomEvent('spinerror'))
        })
      }
    }

    disconnectedCallback() {
      this.ro?.disconnect()
      this.io?.disconnect()
      this.stopPlayback()
      this.stopMotion()
    }

    beginManualRotation() {
      this.stopPlayback()
      this.stopMotion()
    }

    rotateBy(frames: number) {
      this.beginManualRotation()
      this.pos += frames
      this.seek()
    }

    resetView() {
      this.beginManualRotation()
      this.pos = 0
      this.seek()
    }

    togglePlayback() {
      if (this.playback) this.stopPlayback()
      else this.startPlayback()
    }

    startPlayback() {
      const video = this.vids[this.front]!
      if (!video.classList.contains('on')) return
      this.stopMotion()
      const startTime = video.currentTime
      const playback = (this.playback = {
        startTime,
        lastTime: startTime,
        passedFront: false,
        raf: 0,
      })
      this.dispatchEvent(new CustomEvent('spinplayback', { detail: true }))
      this.playVideo(video, playback)
      const tick = () => {
        this.updatePlayback(this.vids[this.front]!)
        if (this.playback === playback)
          playback.raf = requestAnimationFrame(tick)
      }
      playback.raf = requestAnimationFrame(tick)
    }

    playVideo(video: HTMLVideoElement, playback: SpinPlayback) {
      // From a side angle, let the browser wrap the clip without pausing at the front.
      video.loop = !playback.passedFront && playback.startTime >= 1 / this.FPS
      video.muted = true
      video.playbackRate = video.duration / PLAYBACK_TURN_SECONDS
      void video.play().catch(() => {
        if (this.playback !== playback || video !== this.vids[this.front])
          return
        this.stopPlayback()
        this.dispatchEvent(new CustomEvent('spinplaybackerror'))
      })
    }

    updatePlayback(video: HTMLVideoElement) {
      const playback = this.playback
      if (!playback || video.seeking) return
      const time = video.currentTime
      if (video.loop && time + 1 / this.FPS < playback.lastTime) {
        playback.passedFront = true
        video.loop = false
      }
      playback.lastTime = time
      if (playback.passedFront && time >= playback.startTime) {
        this.finishPlayback(video, playback)
        return
      }
      const elapsed =
        time - playback.startTime + (playback.passedFront ? video.duration : 0)
      this.dispatchEvent(
        new CustomEvent('spinprogress', {
          detail: Math.max(0, Math.min(1, elapsed / video.duration)),
        })
      )
    }

    finishPlayback(video: HTMLVideoElement, playback: SpinPlayback) {
      video.currentTime = playback.startTime
      this.stopPlayback()
    }

    stopPlayback() {
      if (!this.playback) return
      cancelAnimationFrame(this.playback.raf)
      this.playback = null
      const video = this.vids[this.front]!
      video.pause()
      video.loop = false
      // Continue manual rotation from the displayed video frame.
      this.pos = Math.min(this.N - 1, Math.floor(video.currentTime * this.FPS))
      this.requested = this.pos
      this.seeking = video.seeking
      this.dispatchEvent(new CustomEvent('spinplayback', { detail: false }))
    }

    stopMotion() {
      if (this.raf) cancelAnimationFrame(this.raf)
      this.raf = 0
    }

    startGlide(speed: number) {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
      let v = Math.max(-GLIDE_MAX_SPEED, Math.min(GLIDE_MAX_SPEED, speed))
      if (Math.abs(v) < GLIDE_MIN_SPEED) return
      let last = performance.now()
      const step = (now: number) => {
        const dt = Math.min(now - last, 50)
        last = now
        this.pos += v * dt
        v *= Math.exp(-dt / GLIDE_TAU_MS)
        this.seek()
        this.raf =
          Math.abs(v) > GLIDE_STOP_SPEED ? requestAnimationFrame(step) : 0
      }
      this.raf = requestAnimationFrame(step)
    }

    // Load (or upgrade to) the rendition this size needs; the old one stays on screen until the new one shows the same angle.
    load() {
      const s = this.pick()
      if (!s || (this.cur && s.w <= this.cur.w)) return
      this.cur = s
      if (!this.ready) this.dispatchEvent(new CustomEvent('spinloading'))
      const back = this.vids[1 - this.front]!
      const token = (this.token = {})
      back.addEventListener(
        'error',
        () => {
          if (this.token === token && !this.ready)
            this.dispatchEvent(new CustomEvent('spinerror'))
        },
        { once: true }
      )
      back.addEventListener(
        'loadeddata',
        () => {
          if (this.token !== token) return
          const f = this.frame()
          back.currentTime = (f + 0.5) / this.FPS
          back.addEventListener(
            'seeked',
            () => {
              if (this.token !== token) return
              const old = this.vids[this.front]!
              const playback = this.playback
              const time = old.currentTime
              back.classList.add('on')
              old.classList.remove('on')
              this.front = 1 - this.front
              old.removeAttribute('src')
              old.load()
              this.requested = f
              this.seeking = false
              if (playback) {
                back.currentTime = time
                this.playVideo(back, playback)
              } else this.seek()
              this.ready = true
              this.dispatchEvent(new CustomEvent('rendition', { detail: s }))
            },
            { once: true }
          )
        },
        { once: true }
      )
      back.src = s.url
    }

    // Show the current angle. Only one seek runs at a time and a frame already on screen is not sought again,
    // so fast drags never queue up stale seeks.
    seek() {
      const v = this.vids[this.front]!
      if (this.playback || this.seeking || !v.classList.contains('on')) return
      const f = this.frame()
      if (f === this.requested) return
      this.requested = f
      this.seeking = true
      v.currentTime = (f + 0.5) / this.FPS
    }
  }

  customElements.define('outfit-spin', OutfitSpin)
}

/** Registers <outfit-spin> once, in the browser only. */
export const ensureOutfitSpinElement = () => {
  if (import.meta.server || customElements.get('outfit-spin')) return
  defineOutfitSpinElement()
}
