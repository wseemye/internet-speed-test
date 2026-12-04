export type Face = 'sad' | 'flat' | 'smile' | 'sunglasses' | 'woozy'

/** Jitter above this many milliseconds counts as unsteady. Tune against real runs. */
export const JITTER_BAD_MS = 30

/**
 * Chooses the verdict face. Woozy wins over every speed face when jitter is bad.
 * A value equal to a boundary belongs to the higher face (exactly 5 Mbps is flat).
 * Returns null when the speed itself is unusable.
 */
export function pickFace(input: { downloadMbps: number; jitterMs?: number | null }): Face | null {
  const { downloadMbps, jitterMs } = input
  if (!Number.isFinite(downloadMbps) || downloadMbps < 0) return null
  if (jitterMs != null && Number.isFinite(jitterMs) && jitterMs > JITTER_BAD_MS) return 'woozy'
  if (downloadMbps >= 100) return 'sunglasses'
  if (downloadMbps >= 20) return 'smile'
  if (downloadMbps >= 5) return 'flat'
  return 'sad'
}

/** The verdict in words, for sighted and screen reader users alike. */
export const VERDICTS: Record<Face, { title: string; detail: string; label: string }> = {
  sad: {
    title: 'Your connection is slow.',
    detail: 'Pages will crawl and video will buffer.',
    label: 'Slow',
  },
  flat: {
    title: 'Your connection is okay.',
    detail: 'Fine for one person browsing or streaming.',
    label: 'Okay',
  },
  smile: {
    title: 'Your connection is fast.',
    detail: 'Enough for a household streaming at the same time.',
    label: 'Fast',
  },
  sunglasses: {
    title: 'Your connection is very fast.',
    detail: 'The gauge is maxed out. Plenty for every device at once.',
    label: 'Very fast',
  },
  woozy: {
    title: 'Fast on paper, unsteady in practice.',
    detail: 'Your latency jumps around, so calls and games may stutter.',
    label: 'Unsteady',
  },
}
