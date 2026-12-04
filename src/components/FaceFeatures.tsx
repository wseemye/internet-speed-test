import { useEffect } from 'react'
import { playFaceLanding, type Mood } from '../audio/brick'
import { FACE_BOX, facePaths } from '../design/faces'
import type { Face } from '../logic/pickFace'

/**
 * The dotted eyes and mouth inside the head ring. The outer box is clipped to
 * the inside of the ring, so the face drops in within the circle.
 */
const MOODS: Record<Face, Mood> = { sunglasses: 'up', smile: 'up', flat: 'level', sad: 'down', woozy: 'down' }

// When the drop lands and rocks back, in ms after the face appears. These follow
// the face-fall keyframes in App.css: 400 ms delay, 650 ms long, landing at 62%
// and rebounding at 80%.
const LANDING_MS = 400 + 650 * 0.62
const REBOUND_MS = 650 * (0.8 - 0.62)

export function FaceFeatures({ face }: { face: Face }) {
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    playFaceLanding(MOODS[face], reduced ? 0 : LANDING_MS, REBOUND_MS)
  }, [face])

  return (
    <div className="face">
      <svg
        className="face__art"
        width={FACE_BOX}
        height={FACE_BOX}
        viewBox={`0 0 ${FACE_BOX} ${FACE_BOX}`}
        aria-hidden="true"
      >
        <defs>
          <pattern id="face-dots" width="4" height="4" x="2" y="2" patternUnits="userSpaceOnUse">
            <rect width="4" height="4" rx="1.6" fill="currentColor" />
          </pattern>
        </defs>
        {facePaths[face].map((path, i) => (
          <path key={i} d={path.d} fill={path.fill === 'dots' ? 'url(#face-dots)' : 'currentColor'} />
        ))}
      </svg>
    </div>
  )
}
