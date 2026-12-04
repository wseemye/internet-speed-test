import type { Face } from '../logic/pickFace'

/** Plain face icons for the live gauge, drawn on a 24 px grid. */
const FEATURES: Record<Face, React.ReactNode> = {
  sad: (
    <>
      <circle cx="9" cy="10" r="1.3" fill="currentColor" />
      <circle cx="15" cy="10" r="1.3" fill="currentColor" />
      <path d="M8.5 16.5Q12 13.5 15.5 16.5" />
    </>
  ),
  flat: (
    <>
      <circle cx="9" cy="10" r="1.3" fill="currentColor" />
      <circle cx="15" cy="10" r="1.3" fill="currentColor" />
      <path d="M8.5 15.5H15.5" />
    </>
  ),
  smile: (
    <>
      <circle cx="9" cy="10" r="1.3" fill="currentColor" />
      <circle cx="15" cy="10" r="1.3" fill="currentColor" />
      <path d="M8 14Q12 18 16 14" />
    </>
  ),
  sunglasses: (
    <>
      <rect x="5.5" y="8.5" width="5.5" height="3.5" rx="1.2" fill="currentColor" stroke="none" />
      <rect x="13" y="8.5" width="5.5" height="3.5" rx="1.2" fill="currentColor" stroke="none" />
      <path d="M11 9.5H13" />
      <path d="M8.5 15Q12 17.5 15.5 15" />
    </>
  ),
  woozy: (
    <>
      <circle cx="9" cy="10.5" r="1.3" fill="currentColor" />
      <path d="M13.5 9.5L16 10.5L13.5 11.5" />
      <path d="M7.5 15.5Q9 14 10.5 15.5T13.5 15.5T16.5 15.5" />
    </>
  ),
}

/** A small face that reacts to the live speed. A new face pops in. */
export function MiniFace({ face }: { face: Face }) {
  return (
    <svg
      key={face}
      className="mini-face"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.5" />
      {FEATURES[face]}
    </svg>
  )
}
