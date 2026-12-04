// Tile geometry and colours, read from the Paper file
// ("Gauge states", "Morph keyframes" and "Dot configuration" boards).
// All coordinates are in the 264 x 216 gauge box, in px.

export const TILE_COUNT = 37
export const TILE_SIZE = 12
export const TILE_RADIUS = 5

export const BOX_WIDTH = 264
export const BOX_HEIGHT = 216

/** A tile's placement: rotate around (cx, cy) by `angle`, then push out by `r`. */
export type TilePlacement = {
  cx: number
  cy: number
  angle: number // degrees, 0 = straight up, clockwise positive
  r: number
  scale: number
}

/** Gauge arc: 270 degrees, 7.5 degrees per tile, centred at (132, 124). */
export const GAUGE = { cx: 132, cy: 124, r: 104, start: -135, step: 7.5 }

/** Head ring: 360 degrees, 9.73 degrees per tile, centred at (132, 108). */
export const RING = { cx: 132, cy: 108, r: 81, start: -135, step: 360 / TILE_COUNT }

/** Overflow moment: the last tile grows by a fifth and bumps out a little. */
export const OVERFLOW_SCALE = 1.2
export const OVERFLOW_BUMP = 2

export function gaugePlacement(index: number): TilePlacement {
  return { cx: GAUGE.cx, cy: GAUGE.cy, angle: GAUGE.start + GAUGE.step * index, r: GAUGE.r, scale: 1 }
}

export function ringPlacement(index: number): TilePlacement {
  return { cx: RING.cx, cy: RING.cy, angle: RING.start + RING.step * index, r: RING.r, scale: 1 }
}

/** Where a gauge tile's centre sits, in box px. */
export function gaugeCentre(index: number): { x: number; y: number } {
  const radians = ((GAUGE.start + GAUGE.step * index) * Math.PI) / 180
  return { x: GAUGE.cx + GAUGE.r * Math.sin(radians), y: GAUGE.cy - GAUGE.r * Math.cos(radians) }
}

/** One tile's fall into the rubble. Times in ms, positions in box px. */
export type Fall = {
  delay: number
  fallMs: number // straight down until it hits the floor or another tile
  slideMs: number // then tumbles sideways off the pile, if the spot is not stable
  startTilt: number
  impact: { x: number; y: number }
  end: { x: number; y: number; tilt: number }
}

/** Floor of the rubble: the centre line of the bottom row of tiles. */
const FLOOR_Y = BOX_HEIGHT - TILE_SIZE / 2 - 4
const GRAVITY = 0.0011 // px per ms squared: a 200 px drop takes about 600 ms
const SLIDE_STEP = TILE_SIZE
const SETTLE_DROP = TILE_SIZE / 2

// Fixed pseudo-random numbers, so the rubble is the same every time.
function noise(i: number, salt: number): number {
  const v = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
  return v - Math.floor(v)
}

/**
 * Drops every tile straight down from its place on the gauge and stacks
 * them where they land. A tile that lands on an unstable spot slides toward
 * the lower side, so the rubble forms a natural heap.
 */
function planFalls(): Fall[] {
  const tiles = Array.from({ length: TILE_COUNT }, (_, i) => {
    const { x, y } = gaugeCentre(i)
    const delay = Math.round(noise(i, 1) * 140)
    return { i, x, y, delay, arrival: delay + Math.sqrt((2 * (FLOOR_Y - y)) / GRAVITY) }
  })
  // Tiles that would reach the floor first land first and support the rest.
  tiles.sort((a, b) => a.arrival - b.arrival)

  const landed: { x: number; y: number }[] = []
  const supportAt = (x: number) =>
    landed.reduce((top, t) => (Math.abs(t.x - x) < TILE_SIZE - 1 ? Math.min(top, t.y - TILE_SIZE) : top), FLOOR_Y)

  const falls: Fall[] = new Array(TILE_COUNT)
  for (const tile of tiles) {
    const startX = tile.x + (noise(tile.i, 2) - 0.5) * 2
    const impactY = Math.max(tile.y, supportAt(startX))
    let x = startX
    let y = impactY
    for (let step = 0; step < 10; step++) {
      const left = supportAt(x - SLIDE_STEP)
      const right = supportAt(x + SLIDE_STEP)
      const lower = Math.max(left, right)
      if (lower < y + SETTLE_DROP) break
      const next = Math.min(BOX_WIDTH - TILE_SIZE, Math.max(TILE_SIZE, left >= right ? x - SLIDE_STEP : x + SLIDE_STEP))
      if (next === x) break
      x = next
      y = supportAt(x)
    }
    landed.push({ x, y })

    const angle = GAUGE.start + GAUGE.step * tile.i
    // A rounded square looks the same every 90 degrees, so start from the nearest upright turn.
    const startTilt = ((((angle + 45) % 90) + 90) % 90) - 45
    const slid = Math.hypot(x - startX, y - impactY)
    falls[tile.i] = {
      delay: tile.delay,
      fallMs: Math.max(120, Math.round(Math.sqrt((2 * (impactY - tile.y)) / GRAVITY))),
      slideMs: slid > 0.5 ? Math.round(90 + slid * 3) : 0,
      startTilt,
      impact: { x: startX, y: impactY },
      end: { x, y, tilt: Math.round((noise(tile.i, 3) - 0.5) * 30) },
    }
  }
  return falls
}

export const FALLS = planFalls()

export function pilePlacement(index: number): TilePlacement {
  const { end } = FALLS[index]
  return { cx: end.x, cy: end.y, angle: end.tilt, r: 0, scale: 1 }
}

export const gaugeShape = Array.from({ length: TILE_COUNT }, (_, i) => gaugePlacement(i))
export const ringShape = Array.from({ length: TILE_COUNT }, (_, i) => ringPlacement(i))
export const pileShape = Array.from({ length: TILE_COUNT }, (_, i) => pilePlacement(i))

/** Lit tile colours by position: red, orange, yellow, green. */
export const TILE_COLORS_DARK = [
  '#EE4444', '#EF4843', '#F04C41', '#F15140', '#F2553E', '#F35A3D', '#F35F3B', '#F4643A',
  '#F56938', '#F66F37', '#F77435', '#F87A34', '#F98032', '#FA8631', '#FB8C2F', '#FC922E',
  '#FD992C', '#FE9F2B', '#FFA629', '#FEB72B', '#FDC72C', '#FCD72E', '#FBE62F', '#FAF631',
  '#EEF932', '#DEF834', '#CEF735', '#BEF637', '#AFF538', '#A1F43A', '#92F33B', '#84F33D',
  '#77F23E', '#69F140', '#5DF041', '#50EF43', '#44EE44',
]

export const TILE_COLORS_LIGHT = [
  '#E03A3A', '#E13C37', '#E23F34', '#E34231', '#E3452E', '#E4482B', '#E54C28', '#E65025',
  '#E75422', '#E8581F', '#E95D1C', '#EA6119', '#EB6615', '#EC6C13', '#EB7211', '#EA7710',
  '#EA7D0F', '#E9830D', '#E8890C', '#E59B0D', '#E2AC0F', '#E0BD10', '#DDCD11', '#D8DA13',
  '#C4D714', '#B1D515', '#9ED216', '#8CCF18', '#7BCD19', '#6BCA1A', '#5BC71B', '#4CC51C',
  '#3DC21E', '#30C01F', '#22BD20', '#21BB2C', '#22B83A',
]

/** Tick labels around the gauge, as placed in Paper (top-left of a 32 px wide label, 12 px tall). */
const PAPER_TICKS = [
  { label: '0', left: 26, top: 204 },
  { label: '1', left: 0, top: 118 },
  { label: '5', left: 34, top: 36 },
  { label: '10', left: 116, top: 0 },
  { label: '20', left: 198, top: 36 },
  { label: '50', left: 232, top: 118 },
  { label: '100+', left: 206, top: 204 },
]

/** How far each label is pushed out from the gauge centre, so it clears the tiles. */
const TICK_GAP = 7

export const TICK_LABELS = PAPER_TICKS.map(({ label, left, top }) => {
  const dx = left + 16 - GAUGE.cx
  const dy = top + 6 - GAUGE.cy
  const length = Math.hypot(dx, dy)
  return { label, left: left + (dx / length) * TICK_GAP, top: top + (dy / length) * TICK_GAP }
})
