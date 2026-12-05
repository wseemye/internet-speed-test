import { useEffect, useRef } from 'react'
import { playCrack } from '../audio/brick'
import { BOX_HEIGHT, BOX_WIDTH, TILE_COUNT, gaugeCentre } from '../design/tiles'

/** One crack line, drawn once the overload passes `from`. */
type Crack = { d: string; from: number; width: number }

// The same cracks every time: a small seeded random.
function seeded(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/**
 * A jagged line from (x, y) heading roughly `heading` degrees (0 = right,
 * 90 = down) for `length` px, with shorter branches splitting off it.
 */
function grow(out: Crack[], random: () => number, x: number, y: number, heading: number, length: number, from: number, width: number) {
  const points = [`M${x.toFixed(1)} ${y.toFixed(1)}`]
  let angle = heading
  let travelled = 0
  while (travelled < length) {
    const step = 6 + random() * 10
    // Wander, but keep being pulled back toward the main direction.
    angle += (random() - 0.5) * 55 + (heading - angle) * 0.35
    x += Math.cos((angle * Math.PI) / 180) * step
    y += Math.sin((angle * Math.PI) / 180) * step
    travelled += step
    points.push(`L${x.toFixed(1)} ${y.toFixed(1)}`)
    if (width > 0.8 && random() < 0.12) {
      const side = random() < 0.5 ? -1 : 1
      grow(out, random, x, y, angle + side * (30 + random() * 30), (length - travelled) * 0.45, from + 0.12, width * 0.6)
    }
  }
  out.push({ d: points.join(''), from, width })
}

/** Where the cracks start: the 100+ tile, the one that gives first. */
const ORIGIN = gaugeCentre(TILE_COUNT - 1)

// Main cracks: heading (degrees, 0 = right, 90 = down), length, and the overload at which each starts.
// The downward ones run far enough to reach past the buttons, even on a tall phone.
const MAIN: [number, number, number][] = [
  [-60, 170, 0],
  [95, 520, 0.08],
  [25, 140, 0.18],
  [-125, 230, 0.3],
  [130, 480, 0.42],
  [165, 260, 0.55],
  [70, 500, 0.66],
  [-15, 120, 0.76],
  [-90, 300, 0.86],
]

const CRACKS: Crack[] = (() => {
  const random = seeded(7)
  const out: Crack[] = []
  for (const [heading, length, from] of MAIN) grow(out, random, ORIGIN.x, ORIGIN.y, heading, length, from, 1.3)
  return out
})()

/** How far each crack has grown at an overload level, from 0 to 1. */
function reach(level: number, from: number): number {
  if (level <= 0) return 0
  // A little of each crack shows the moment it starts, then it creeps out.
  return Math.min(1, Math.max(0, (level - from) / 0.3 + (level > from ? 0.08 : 0)))
}

/**
 * Cracks running across the card from the end of the gauge once the speed
 * goes past 120. `level` is the overclock damage, from 0 to 1.
 */
export function Cracks({ level }: { level: number }) {
  // A crack sound each time a new main crack starts. Nothing when they clear.
  const started = level > 0 ? MAIN.filter(([, , from]) => level > from).length : 0
  const heard = useRef(0)
  useEffect(() => {
    if (started > heard.current) playCrack(started)
    heard.current = started
  }, [started])

  return (
    <svg
      className={`cracks ${level > 0 ? 'cracks--on' : ''}`}
      viewBox={`0 0 ${BOX_WIDTH} ${BOX_HEIGHT}`}
      aria-hidden="true"
    >
      {CRACKS.map((crack, i) => (
        <path
          key={i}
          d={crack.d}
          pathLength={1}
          strokeWidth={crack.width}
          style={{ strokeDashoffset: 1 - reach(level, crack.from) }}
        />
      ))}
    </svg>
  )
}
