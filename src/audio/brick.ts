// A short brick thud, made with Web Audio: a burst of filtered noise for the
// clack, plus a quick low sine drop for the weight. No sound files to load.

let context: AudioContext | null = null
let noise: AudioBuffer | null = null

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
  }
  if (context.state === 'suspended') void context.resume()
}

/**
 * Plays one thud `delayMs` from now. `weight` from 0 to 1 scales loudness
 * and depth, so long falls land harder.
 */
export function playBrickThud(delayMs: number, weight: number, seed: number): void {
  if (!context || !noise || context.state !== 'running') return
  const at = context.currentTime + delayMs / 1000
  const vary = (salt: number) => {
    const v = Math.sin(seed * 12.9898 + salt * 78.233) * 43758.5453
    return v - Math.floor(v)
  }
  const level = 0.06 + 0.12 * weight

  // Clack: noise through a band-pass, with a fast decay.
  const source = context.createBufferSource()
  source.buffer = noise
  const band = context.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = 700 + vary(1) * 900
  band.Q.value = 1.2
  const clack = context.createGain()
  clack.gain.setValueAtTime(0, at)
  clack.gain.linearRampToValueAtTime(level, at + 0.003)
  clack.gain.exponentialRampToValueAtTime(0.0001, at + 0.09 + vary(2) * 0.04)
  source.connect(band).connect(clack).connect(context.destination)
  source.start(at, vary(3) * 0.1, 0.15)

  // Weight: a low tone that drops in pitch.
  const tone = context.createOscillator()
  tone.type = 'sine'
  tone.frequency.setValueAtTime(140 + vary(4) * 60, at)
  tone.frequency.exponentialRampToValueAtTime(55, at + 0.08)
  const body = context.createGain()
  body.gain.setValueAtTime(0, at)
  body.gain.linearRampToValueAtTime(level * 1.4, at + 0.004)
  body.gain.exponentialRampToValueAtTime(0.0001, at + 0.11)
  tone.connect(body).connect(context.destination)
  tone.start(at)
  tone.stop(at + 0.12)
}
