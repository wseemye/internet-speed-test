// The app's small sounds (odometer ticks, the face landing), made with Web
// Audio. No sound files to load.

let context: AudioContext | null = null
let noise: AudioBuffer | null = null
// Every sound goes through here: 1.5x louder, with a limiter so many tiles
// landing at once never distort.
let output: AudioNode | null = null
const LOUDNESS = 1.5

/**
 * Browsers only allow sound after a user gesture, so call this from a click
 * (Start, Try again). Later sounds can then play without one.
 */
export function unlockAudio(): void {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return
  if (!context) {
    context = new AudioContext()
    noise = context.createBuffer(1, Math.round(context.sampleRate * 0.25), context.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const limiter = context.createDynamicsCompressor()
    limiter.threshold.value = -10
    limiter.knee.value = 6
    limiter.ratio.value = 12
    limiter.attack.value = 0.002
    limiter.release.value = 0.1
    limiter.connect(context.destination)
    bus = limiter
    newOutput()
    document.addEventListener('visibilitychange', onVisibility)
  }
  if (context.state === 'suspended' && !document.hidden) void context.resume()
}

// The limiter everything ends in. `output` feeds it and is swapped out when
// the page is hidden, which silences every sound already scheduled.
let bus: AudioNode | null = null

function newOutput(): void {
  if (!context || !bus) return
  output?.disconnect()
  const volume = context.createGain()
  volume.gain.value = LOUDNESS
  volume.connect(bus)
  output = volume
}

/**
 * No sound while the page is out of sight: another app or tab in front, or
 * the screen off. Sounds already queued are cut off, and the audio is
 * paused until the page is back.
 */
function onVisibility(): void {
  if (!context) return
  if (document.hidden) {
    newOutput()
    void context.suspend()
  } else {
    void context.resume()
  }
}

/** Whether a sound may play now: audio is unlocked, running, and the page is in view. */
function canPlay(): boolean {
  return !!context && !!noise && !!output && context.state === 'running' && !document.hidden
}

// Ticks still waiting to play, so a new roll can cut off the old one.
let pendingTicks: AudioScheduledSourceNode[] = []

/** A tiny mechanical tick, like one notch of a counter wheel. */
function tick(at: number, level: number): AudioScheduledSourceNode | null {
  if (!context || !noise) return null
  const source = context.createBufferSource()
  source.buffer = noise
  const band = context.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = 1700
  band.Q.value = 3
  const gain = context.createGain()
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(level, at + 0.0008)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.012)
  source.connect(band).connect(gain).connect(output!)
  source.start(at, Math.random() * 0.2, 0.02)
  return source
}

/**
 * Ticks for an odometer roll: `count` notches spread over `durationMs`,
 * close together at first and further apart as the wheels slow down (the
 * roll eases out). Any ticks left from an earlier roll are cancelled.
 */
export function playOdometerTicks(count: number, durationMs: number): void {
  if (!canPlay() || !context) return
  const now = context.currentTime
  for (const source of pendingTicks) {
    try {
      source.stop()
    } catch {
      // Already played.
    }
  }
  pendingTicks = []
  for (let k = 0; k < count; k++) {
    // The roll covers most of its distance early, so notch k passes at the
    // time the eased progress reaches k / count.
    const t = 1 - Math.pow(1 - k / count, 0.25)
    const level = 0.035 * (1 - (k / count) * 0.6)
    const source = tick(now + (t * durationMs) / 1000, level)
    if (source) pendingTicks.push(source)
  }
}

/** Whether the verdict is good news, bad news or neither: it colours the landing chime. */
export type Mood = 'up' | 'down' | 'level'

/**
 * The face landing in its ring, `delayMs` from now: a soft, low thump, a
 * light tap as it rocks back, and a quiet two-note chime whose direction
 * follows the verdict.
 */
export function playFaceLanding(mood: Mood, delayMs: number, reboundMs: number): void {
  if (!canPlay() || !context) return
  const at = context.currentTime + delayMs / 1000

  // Thump: low-passed noise and a short low tone. Soft, not a drum hit.
  const source = context.createBufferSource()
  source.buffer = noise
  const low = context.createBiquadFilter()
  low.type = 'lowpass'
  low.frequency.value = 600
  const thud = context.createGain()
  thud.gain.setValueAtTime(0, at)
  thud.gain.linearRampToValueAtTime(0.12, at + 0.004)
  thud.gain.exponentialRampToValueAtTime(0.0001, at + 0.08)
  source.connect(low).connect(thud).connect(output!)
  source.start(at, 0, 0.1)

  const body = context.createOscillator()
  body.type = 'sine'
  body.frequency.setValueAtTime(190, at)
  body.frequency.exponentialRampToValueAtTime(120, at + 0.07)
  const bodyGain = context.createGain()
  bodyGain.gain.setValueAtTime(0, at)
  bodyGain.gain.linearRampToValueAtTime(0.1, at + 0.005)
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.09)
  body.connect(bodyGain).connect(output!)
  body.start(at)
  body.stop(at + 0.1)

  // Rebound: a much lighter tap as it rocks back into place.
  tick(at + reboundMs / 1000, 0.025)

  // Chime: two soft bell notes. Rising for good news, falling for bad.
  const root = 660
  const notes = mood === 'up' ? [root, root * 1.26] : mood === 'down' ? [root, root / 1.19] : [root]
  notes.forEach((frequency, i) => {
    const start = at + 0.05 + i * 0.11
    const tone = context!.createOscillator()
    tone.type = 'triangle'
    tone.frequency.value = frequency
    const gain = context!.createGain()
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(0.035, start + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.5)
    tone.connect(gain).connect(output!)
    tone.start(start)
    tone.stop(start + 0.55)
  })
}

/**
 * A crack running through glass: a few tiny, sharp crackles in quick
 * succession and a faint high glassy ring. Kept short and quiet so it reads
 * as a crack, not a smash.
 */
export function playCrack(seed: number): void {
  if (!canPlay() || !context) return
  const now = context.currentTime
  const vary = (salt: number) => {
    const v = Math.sin(seed * 12.9898 + salt * 78.233) * 43758.5453
    return v - Math.floor(v)
  }

  // Crackles: 4 to 6 tiny high clicks over about 60 ms, getting quieter.
  const crackles = 4 + Math.floor(vary(1) * 3)
  let at = now
  for (let k = 0; k < crackles; k++) {
    const source = context.createBufferSource()
    source.buffer = noise
    const band = context.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 3200 + vary(k + 2) * 2500
    band.Q.value = 2
    const gain = context.createGain()
    const level = 0.06 * (1 - k / (crackles + 1))
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(level, at + 0.0005)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.008)
    source.connect(band).connect(gain).connect(output!)
    source.start(at, vary(k + 9) * 0.2, 0.012)
    at += 0.006 + vary(k + 20) * 0.016
  }

  // Ring: a faint, high, glassy tone that fades out quickly.
  const tone = context.createOscillator()
  tone.type = 'sine'
  tone.frequency.value = 2900 + vary(30) * 900
  const ring = context.createGain()
  ring.gain.setValueAtTime(0, now)
  ring.gain.linearRampToValueAtTime(0.012, now + 0.003)
  ring.gain.exponentialRampToValueAtTime(0.0001, now + 0.25)
  tone.connect(ring).connect(output!)
  tone.start(now)
  tone.stop(now + 0.27)
}

/** A tile snapping off the gauge: one small, dry snap. */
export function playSnap(seed: number): void {
  if (!canPlay() || !context) return
  const at = context.currentTime
  const source = context.createBufferSource()
  source.buffer = noise
  const band = context.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = 1800 + (seed % 5) * 150
  band.Q.value = 1.2
  const gain = context.createGain()
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(0.05, at + 0.0008)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.02)
  source.connect(band).connect(gain).connect(output!)
  source.start(at, (seed % 7) * 0.02, 0.025)
}
