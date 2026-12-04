import type { CSSProperties } from 'react'
import {
  BOX_HEIGHT,
  BOX_WIDTH,
  OVERFLOW_BUMP,
  OVERFLOW_SCALE,
  TILE_COLORS_DARK,
  TILE_COLORS_LIGHT,
  TILE_COUNT,
  TILE_RADIUS,
  TILE_SIZE,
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

export function Tiles({ shape, lit, overflow }: Props) {
  const placements = shapes[shape]
  const isGauge = shape === 'gauge'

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
            className={`tile tile--${isLit ? 'lit' : shape === 'gauge' ? 'empty' : shape}`}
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
