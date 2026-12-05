/** Gauge ticks. They are evenly spaced around the arc, but their values are not. */
export const TICKS = [0, 1, 5, 10, 20, 50, 100] as const

const SEGMENTS = TICKS.length - 1

/**
 * Maps a speed to a position along the arc, from 0 (start) to 1 (end).
 * Piecewise linear between ticks, capped at 1 for 100+ Mbps.
 */
export function speedToGaugePosition(mbps: number): number {
  if (!Number.isFinite(mbps) || mbps <= 0) return 0
  if (mbps >= TICKS[SEGMENTS]) return 1
  for (let i = 0; i < SEGMENTS; i++) {
    const low = TICKS[i]
    const high = TICKS[i + 1]
    if (mbps < high) return (i + (mbps - low) / (high - low)) / SEGMENTS
  }
  return 1
}

/** How many tiles are lit for a position. The first tile lights as soon as anything arrives. */
export function litTileCount(position: number, tileCount: number): number {
  if (position <= 0) return 0
  return Math.min(tileCount, Math.floor(position * (tileCount - 1)) + 1)
}

/** One decimal place, as the gauge shows it. */
export function formatMbps(mbps: number): string {
  return mbps.toFixed(1)
}

/** Bits per second, as the engine reports bandwidth, to megabits per second. */
export function bpsToMbps(bps: number): number {
  return bps / 1_000_000
}

/** The card starts to crack past this speed, a little beyond the end of the gauge. */
export const OVERLOAD_START = 120
/** The top of the overload scale: by this speed the card is as broken as it gets. */
export const OVERLOAD_TOP = 1000

/**
 * How overloaded the gauge is past 120 Mbps, from 0 (at 120) to 1 (at 1000
 * or more), on a log scale so each tenfold step counts the same.
 */
export function overloadLevel(mbps: number): number {
  if (!Number.isFinite(mbps) || mbps <= OVERLOAD_START) return 0
  return Math.min(1, Math.log10(mbps / OVERLOAD_START) / Math.log10(OVERLOAD_TOP / OVERLOAD_START))
}

/** How many tiles burst off the end of the arc when the gauge gives way. */
export const MAX_BROKEN = 10

/** At full overload, how long the gauge holds before it bursts. */
export const BURST_MS = 4000

/**
 * Overclocking: past 120 Mbps the gauge does not break at once. Damage
 * builds over time, faster the further past the limit, and stays when the
 * speed dips. At 1 the gauge bursts.
 */
export function nextDamage(damage: number, level: number, elapsedMs: number): number {
  if (level <= 0) return damage
  const rate = (0.25 + 0.75 * level) / BURST_MS
  return Math.min(1, damage + rate * elapsedMs)
}
