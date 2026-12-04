// A short stone "tock", made with Web Audio: a click of bright noise plus a
// quick high knock. No sound files to load.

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
    const volume = context.createGain()
    volume.gain.value = LOUDNESS
    volume.connect(limiter).connect(context.destination)
    output = volume
  }
  if (context.state === 'suspended') void context.resume()
}

/**
 * Plays one stone "tock" `delayMs` from now: a sharp click plus a short,
 * high knock that dies out fast, like a rock landing on rock. `weight` from
 * 0 to 1 makes it louder and a touch lower, so long falls land harder.
 */
export function playTock(delayMs: number, weight: number, seed: number): void {
  if (!context || !noise || context.state !== 'running') return
  const at = context.currentTime + delayMs / 1000
  const vary = (salt: number) => {
    const v = Math.sin(seed * 12.9898 + salt * 78.233) * 43758.5453
    return v - Math.floor(v)
  }
  const level = 0.05 + 0.11 * weight

  // Click: a few milliseconds of bright noise, the moment of contact.
  const source = context.createBufferSource()
  source.buffer = noise
  const high = context.createBiquadFilter()
  high.type = 'bandpass'
  high.frequency.value = 900 + vary(1) * 500
  high.Q.value = 1.5
  const click = context.createGain()
  click.gain.setValueAtTime(0, at)
  click.gain.linearRampToValueAtTime(level * 0.9, at + 0.001)
  click.gain.exponentialRampToValueAtTime(0.0001, at + 0.018)
  source.connect(high).connect(click).connect(output!)
  source.start(at, vary(2) * 0.1, 0.03)

  // Knock: two out-of-tune partials, which make stone sound hard rather than
  // like a drum. Short, with a slight drop in pitch.
  const pitch = (520 + vary(3) * 240) * (1 - 0.2 * weight)
  const partials = [
    { ratio: 1, share: 1, decay: 0.07 },
    { ratio: 2.37, share: 0.3, decay: 0.03 },
  ]
  for (const { ratio, share, decay } of partials) {
    const tone = context.createOscillator()
    tone.type = 'sine'
    tone.frequency.setValueAtTime(pitch * ratio, at)
    tone.frequency.exponentialRampToValueAtTime(pitch * ratio * 0.96, at + decay)
    const gain = context.createGain()
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(level * share, at + 0.0015)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + decay + vary(4) * 0.02)
    tone.connect(gain).connect(output!)
    tone.start(at)
    tone.stop(at + decay + 0.03)
  }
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
  if (!context || context.state !== 'running') return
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
  if (!context || !noise || context.state !== 'running') return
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
