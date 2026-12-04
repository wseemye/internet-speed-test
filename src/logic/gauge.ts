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
