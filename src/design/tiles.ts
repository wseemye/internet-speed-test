// Tile geometry and colours, read from the Paper file
// ("Gauge states", "Morph keyframes" and "Dot configuration" boards).
// All coordinates are in the 344 x 290 gauge box, in px.

export const TILE_COUNT = 37
export const TILE_SIZE = 16
export const TILE_RADIUS = 6.4

export const BOX_WIDTH = 344
export const BOX_HEIGHT = 290

/** A tile's placement: rotate around (cx, cy) by `angle`, then push out by `r`. */
export type TilePlacement = {
  cx: number
  cy: number
  angle: number // degrees, 0 = straight up, clockwise positive
  r: number
  scale: number
}

/** Gauge arc: 270 degrees, 7.5 degrees per tile, centred at (172, 166). */
export const GAUGE = { cx: 172, cy: 166, r: 137.6, start: -135, step: 7.5 }

/** Head ring: 360 degrees, 9.73 degrees per tile, 2 px gaps, centred at (172, 145). */
export const RING = { cx: 172, cy: 145, r: 106, start: -135, step: 360 / TILE_COUNT }

/** Overflow moment: the last tile grows to 19.2 px and bumps out 3 px. */
export const OVERFLOW_SCALE = 1.2
export const OVERFLOW_BUMP = 3

export function gaugePlacement(index: number): TilePlacement {
  return { cx: GAUGE.cx, cy: GAUGE.cy, angle: GAUGE.start + GAUGE.step * index, r: GAUGE.r, scale: 1 }
}

export function ringPlacement(index: number): TilePlacement {
  return { cx: RING.cx, cy: RING.cy, angle: RING.start + RING.step * index, r: RING.r, scale: 1 }
}

/** Offline state: tiles drop into a loose pile at the bottom. [centre x, centre y, tilt]. */
const PILE: [number, number, number][] = [
  [81.5, 275.3, 1.8],
  [98.7, 276.1, -1.6],
  [116.7, 276.0, -5.6],
  [135.8, 275.1, -4.9],
  [153.8, 276.7, -4.5],
  [171.2, 276.3, 5.4],
  [190.2, 275.8, 5.7],
  [206.6, 276.7, -2.5],
  [224.9, 275.2, -2.3],
  [244.9, 275.4, 1.0],
  [262.4, 275.7, 0.6],
  [96.1, 258.9, 5.8],
  [115.2, 259.1, 2.7],
  [133.2, 259.1, 9.4],
  [152.0, 259.0, 2.4],
  [169.5, 260.3, 7.3],
  [186.7, 260.5, -12.2],
  [205.1, 260.0, -11.1],
  [223.3, 258.6, 5.4],
  [242.2, 259.6, 12.0],
  [117.5, 243.2, 2.6],
  [134.8, 243.7, 14.2],
  [152.8, 243.3, -14.1],
  [171.5, 243.3, 15.8],
  [189.8, 242.6, -3.7],
  [207.4, 242.0, -1.2],
  [223.9, 242.2, -14.1],
  [136.5, 226.0, -3.5],
  [156.7, 225.7, -1.6],
  [173.8, 227.3, 10.2],
  [192.7, 226.1, -2.7],
  [209.2, 227.3, 14.6],
  [150.9, 209.5, -8.5],
  [169.9, 210.2, -7.6],
  [186.4, 209.8, -4.2],
  [164.8, 193.9, 0.5],
  [181.8, 193.9, -14.3],
]

export function pilePlacement(index: number): TilePlacement {
  const [x, y, tilt] = PILE[index]
  return { cx: x, cy: y, angle: tilt, r: 0, scale: 1 }
}

export const gaugeShape = Array.from({ length: TILE_COUNT }, (_, i) => gaugePlacement(i))
export const ringShape = Array.from({ length: TILE_COUNT }, (_, i) => ringPlacement(i))
export const pileShape = PILE.map((_, i) => pilePlacement(i))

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

/** Tick labels around the gauge, as placed in Paper (top-left of a 32 px wide label). */
export const TICK_LABELS = [
  { label: '0', left: 36, top: 274 },
  { label: '1', left: 0, top: 158 },
  { label: '5', left: 46, top: 48 },
  { label: '10', left: 156, top: 2 },
  { label: '20', left: 266, top: 48 },
  { label: '50', left: 312, top: 158 },
  { label: '100+', left: 276, top: 274 },
]
