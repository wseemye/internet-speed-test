import { FACE_BOX, facePaths } from '../design/faces'
import type { Face } from '../logic/pickFace'

/** The dotted eyes and mouth that appear inside the head ring. */
export function FaceFeatures({ face }: { face: Face }) {
  return (
    <svg
      className="face"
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
  )
}
