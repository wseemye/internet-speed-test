import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { playBrickThud } from '../audio/brick'
import {
  FALLS,
  BOX_HEIGHT,
  BOX_WIDTH,
  OVERFLOW_BUMP,
  OVERFLOW_SCALE,
  TILE_COLORS_DARK,
  TILE_COLORS_LIGHT,
  TILE_COUNT,
  TILE_RADIUS,
  TILE_SIZE,
  gaugeCentre,
  gaugeShape,
  pileShape,
  ringShape,
  type TilePlacement,
} from '../design/tiles'

export type TileShape = 'gauge' | 'ring' | 'pile'

type Props = {
  shape: TileShape
  /** How many gauge tiles are lit, from the start of the arc. */
  lit: number
  /** Past 100 Mbps: the last tile bumps out and a shimmer runs back. */
  overflow: boolean
}

const shapes: Record<TileShape, TilePlacement[]> = {
  gauge: gaugeShape,
  ring: ringShape,
  pile: pileShape,
}

// Every shape uses the same list of transform functions, so the browser
// interpolates each part (centre, angle, radius) and tiles travel along the circle.
function toTransform({ cx, cy, angle, r, scale }: TilePlacement): string {
  return `translate(${cx}px, ${cy}px) rotate(${angle}deg) translate(0px, ${-r}px) scale(${scale})`
}

const SHIMMER = [
  { index: TILE_COUNT - 2, opacity: 0.6 },
  { index: TILE_COUNT - 3, opacity: 0.35 },
  { index: TILE_COUNT - 4, opacity: 0.15 },
]

function at(x: number, y: number, tilt: number): string {
  return `translate(${x}px, ${y}px) rotate(${tilt}deg) translate(0px, 0px) scale(1)`
}

/** Keyframes for one tile: straight down under gravity, then a tumble off the pile. */
function fallKeyframes(index: number): { keyframes: Keyframe[]; duration: number } {
  const fall = FALLS[index]
  const start = gaugeCentre(index)
  const duration = fall.fallMs + fall.slideMs
  const gravity = 'cubic-bezier(0.55, 0.085, 0.68, 0.53)'
  const keyframes: Keyframe[] = [{ offset: 0, transform: at(start.x, start.y, fall.startTilt), easing: gravity }]
  if (fall.slideMs > 0) {
    keyframes.push({
      offset: fall.fallMs / duration,
      transform: at(fall.impact.x, fall.impact.y, fall.end.tilt / 2),
      easing: 'ease-out',
    })
  }
  keyframes.push({ offset: 1, transform: at(fall.end.x, fall.end.y, fall.end.tilt) })
  return { keyframes, duration }
}

function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

export function Tiles({ shape, lit, overflow }: Props) {
  const placements = shapes[shape]
  const isGauge = shape === 'gauge'

  const rects = useRef<(SVGRectElement | null)[]>([])
  const running = useRef<Animation[]>([])
  const previous = useRef(shape)

  // Remember which shape the tiles came from. Moves to or from the rubble are
  // animated in script, so the CSS morph stays off for them.
  const [shown, setShown] = useState(shape)
  const [cameFrom, setCameFrom] = useState(shape)
  if (shape !== shown) {
    setCameFrom(shown)
    setShown(shape)
  }
  const cssMorph = cameFrom !== 'pile' && shape !== 'pile'

  useLayoutEffect(() => {
    const from = previous.current
    previous.current = shape
    const falling = from === 'gauge' && shape === 'pile'
    const rising = from === 'pile' && shape === 'gauge'
    if (!falling && !rising) return
    running.current.forEach((animation) => animation.cancel())
    running.current = []
    if (prefersReducedMotion()) return

    const plans = FALLS.map((fall, i) => ({ fall, ...fallKeyframes(i) }))
    const lastLanding = Math.max(...plans.map((p) => p.fall.delay + p.duration))
    plans.forEach(({ fall, keyframes, duration }, i) => {
      const rect = rects.current[i]
      if (!rect?.animate) return
      // Rising is the fall played backwards, so the last tile to land is the first to rise.
      const delay = falling ? fall.delay : lastLanding - (fall.delay + duration)
      running.current.push(
        rect.animate(keyframes, { duration, delay, fill: 'backwards', direction: falling ? 'normal' : 'reverse' }),
      )
      if (falling) {
        const drop = fall.impact.y - gaugeCentre(i).y
        playBrickThud(fall.delay + fall.fallMs, Math.min(1, drop / 250), i)
      }
    })
  }, [shape])

  return (
    <svg
      className="tiles"
      width={BOX_WIDTH}
      height={BOX_HEIGHT}
      viewBox={`0 0 ${BOX_WIDTH} ${BOX_HEIGHT}`}
      aria-hidden="true"
    >
      {placements.map((placement, i) => {
        const bumped = isGauge && overflow && i === TILE_COUNT - 1
        const place = bumped
          ? { ...placement, r: placement.r + OVERFLOW_BUMP, scale: OVERFLOW_SCALE }
          : placement
        const isLit = isGauge && i < lit
        const style = {
          transform: toTransform(place),
          '--tile-lit-dark': TILE_COLORS_DARK[i],
          '--tile-lit-light': TILE_COLORS_LIGHT[i],
          // A small stagger along the arc makes the tiles chase each other.
          transitionDelay: shape === 'ring' ? `${i * 4}ms` : '0ms',
        } as CSSProperties
        return (
          <rect
            key={i}
            ref={(el) => {
              rects.current[i] = el
            }}
            className={`tile tile--${isLit ? 'lit' : shape === 'gauge' ? 'empty' : shape}${cssMorph ? ' tile--morph' : ''}`}
            x={-TILE_SIZE / 2}
            y={-TILE_SIZE / 2}
            width={TILE_SIZE}
            height={TILE_SIZE}
            rx={TILE_RADIUS}
            style={style}
          />
        )
      })}
      {isGauge &&
        overflow &&
        SHIMMER.map(({ index, opacity }, order) => (
          <rect
            key={`shimmer-${index}`}
            className="tile tile--shimmer"
            x={-TILE_SIZE / 2}
            y={-TILE_SIZE / 2}
            width={TILE_SIZE}
            height={TILE_SIZE}
            rx={TILE_RADIUS}
            style={
              {
                transform: toTransform(gaugeShape[index]),
                '--shimmer-peak': opacity,
                animationDelay: `${order * 120}ms`,
              } as CSSProperties
            }
          />
        ))}
    </svg>
  )
}
