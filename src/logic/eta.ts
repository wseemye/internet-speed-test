// Estimates how long the rest of the test will take, from the planned
// download steps, the requests already done and the current speed.

/** The engine stops the download phase after a step whose requests all took longer than this. */
export const FINISH_REQUEST_MS = 1000

export type DownloadStep = { bytes: number; count: number; bypassMinDuration?: boolean }
export type DonePoint = { bytes: number; duration: number }

/**
 * Milliseconds left, or null without a speed to go on.
 * Each remaining request takes its transfer time plus its usual overhead.
 */
export function estimateRemainingMs(
  steps: DownloadStep[],
  done: DonePoint[],
  bps: number | null,
  latencyMs: number | null,
): number | null {
  if (!bps || bps <= 0) return null
  // Each request's overhead beyond pure transfer: measured from the requests
  // done so far when there are any, otherwise one round trip.
  const overheads = done
    .map((p) => p.duration - (p.bytes * 8 * 1000) / bps)
    .filter((ms) => Number.isFinite(ms) && ms > 0)
    .sort((a, b) => a - b)
  const roundTrip = overheads.length > 0 ? overheads[Math.floor(overheads.length / 2)] : (latencyMs ?? 50)

  // Hand the finished requests to the steps in order. Two steps can share a
  // size, so a step takes only as many points as it has requests.
  const pool = [...done]
  let remaining = 0
  for (const step of steps) {
    const mine: DonePoint[] = []
    for (let i = 0; i < pool.length && mine.length < step.count; ) {
      if (pool[i].bytes === step.bytes) mine.push(...pool.splice(i, 1))
      else i++
    }
    const left = step.count - mine.length
    const requestMs = (step.bytes * 8 * 1000) / bps + roundTrip
    remaining += left * requestMs

    // Like the engine: a slow step ends the download phase.
    const slowest = left > 0 ? requestMs : Math.min(...mine.map((p) => p.duration))
    if (!step.bypassMinDuration && slowest > FINISH_REQUEST_MS) break
  }
  return remaining
}

/** "About 12 sec left", rounded so it does not flicker. */
export function formatRemaining(ms: number): string {
  if (ms < 1500) return 'Almost done'
  const seconds = Math.ceil(ms / 1000)
  if (seconds < 60) return `About ${seconds} sec left`
  return `About ${Math.round(seconds / 60)} min left`
}
