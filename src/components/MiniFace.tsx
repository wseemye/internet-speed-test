import { FACE_BOX, facePaths } from '../design/faces'
import type { Face } from '../logic/pickFace'

// The head ring sits around the face box like the big result face:
// in face units the ring's radius is about 106 around the box centre.
const CENTRE = FACE_BOX / 2
const RING_R = 106
const PAD = 16

/**
 * A small version of the result face for the live gauge: the same eyes and
 * mouth, filled solid and thickened (dots would blur at this size), inside a plain ring.
 * A new face pops in.
 */
export function MiniFace({ face }: { face: Face }) {
  const min = CENTRE - RING_R - PAD
  const size = (RING_R + PAD) * 2
  return (
    <svg
      key={face}
      className="mini-face"
      width="20"
      height="20"
      viewBox={`${min} ${min} ${size} ${size}`}
      aria-hidden="true"
    >
      <circle cx={CENTRE} cy={CENTRE} r={RING_R} fill="none" stroke="currentColor" strokeWidth="16" />
      {facePaths[face].map((path, i) => (
        <path key={i} d={path.d} fill="currentColor" stroke="currentColor" strokeWidth="8" strokeLinejoin="round" />
      ))}
    </svg>
  )
}
