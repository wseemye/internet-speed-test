// A short stone "tock", made with Web Audio: a click of bright noise plus a
// quick high knock. No sound files to load.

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
  high.type = 'highpass'
  high.frequency.value = 1800 + vary(1) * 1200
  const click = context.createGain()
  click.gain.setValueAtTime(0, at)
  click.gain.linearRampToValueAtTime(level * 0.9, at + 0.001)
  click.gain.exponentialRampToValueAtTime(0.0001, at + 0.018)
  source.connect(high).connect(click).connect(context.destination)
  source.start(at, vary(2) * 0.1, 0.03)

  // Knock: two out-of-tune partials, which make stone sound hard rather than
  // like a drum. Short, with a slight drop in pitch.
  const pitch = (1250 + vary(3) * 500) * (1 - 0.2 * weight)
  const partials = [
    { ratio: 1, share: 1, decay: 0.06 },
    { ratio: 2.37, share: 0.45, decay: 0.035 },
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
    tone.connect(gain).connect(context.destination)
    tone.start(at)
    tone.stop(at + decay + 0.03)
  }
}
