# Learning Log

First-try passes: 0 · After help: 2 · Unlocked: 49 · Current streak: 0

## 2026-12-04 · Remove the Vite starter content
- Concept: the chain index.html -> main.tsx -> App.tsx
- Asked: which line makes the browser run the app and what createRoot attaches to; what shows if that script line is removed; why removing the index.css import was needed too
- Owner's answers: the script tag loads main.tsx; blank page without it; Vite fails to resolve a missing CSS import and the app crashes. Needed a hint to name the `<div id="root">` that createRoot targets.
- Result: pass after help
- Still fuzzy: why index.css was deleted rather than kept as a base stylesheet; the reason for moving the app to the repo root (A) was not given in their own words

## 2026-12-04 · Replace the template README
- Concept: what each npm script does (dev, build, preview)
- Asked: dev vs build; what preview does without a build; what build produces and where
- Owner's answers: dev is a local preview while working; preview only serves built files so needs a build first; build compiles an optimized production bundle into a folder like dist. Initially described build as a preview.
- Result: pass after help
- Still fuzzy: .next is Next.js, not Vite (dist here); this site is static files on a CDN, no serverless functions

## 2026-12-04 · Move the app to the repo root
- Concept: where a host looks for the project
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked (owner chose option A on instinct)
- Still fuzzy: not reviewed

## 2026-12-04 · add face and gauge logic with tests
- Concept: pure functions, boundary values, piecewise gauge mapping
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · add speed test hook
- Concept: engine in a ref, status machine, cancel and cleanup
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · add design tokens and tile data from paper
- Concept: design tokens, data-driven shapes, same tile count in every shape
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · build the tile gauge, morph and popup
- Concept: transform transitions, stable tile identity, reduced motion, aria
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · Add odometer roll to numbers
- Concept: carrying digit wheels driven by an eased value
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · keep testing through single request errors
- Concept: fatal vs recoverable errors from a library
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · drop tiles into rubble with sound, gentler odometer
- Concept: scripted animation (Web Animations), Web Audio, CSS easing
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · add theme toggle and desktop card
- Concept: data-theme tokens, view transitions, responsive layout
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · use solid sun and moon icons
- Concept: SVG fill vs stroke
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · show latency and jitter inline
- Concept: inline flex rows with pill values
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · compact card, server, face drop
- Concept: keyframe drops, scoped colour transitions
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · space gauge labels
- Concept: pushing points out along a radius
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · inline result facts, time left
- Concept: estimating remaining work from measured rates
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · morph sun and moon
- Concept: SVG masks and transform transitions
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · drop face inside ring
- Concept: clip-path circle to contain an animation
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · live mini face
- Concept: deriving UI state from live values
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · mini face from result shapes
- Concept: reusing SVG paths at a small size
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · remove mini face
- Concept: removing a feature cleanly
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · center verdict, 16px large text
- Concept: changing a design token in one place
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · cancel crumbles the gauge
- Concept: reusing a state transition for a new case
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · softer dark and page colours
- Concept: theme colours as tokens
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · red rubble
- Concept: color-mix for solid tints
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · push the rubble around
- Concept: a small physics step (gravity, bounces, disc collisions)
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · shake the rubble
- Concept: device motion events and permission prompts
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · smooth card height
- Concept: measuring content with ResizeObserver to animate height
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · button hover states
- Concept: hover media query and color-mix
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · stone tock sound
- Concept: synthesising percussive sounds with partials
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · odometer ticks, face landing sound
- Concept: scheduling and cancelling Web Audio events
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · full-screen rubble on phones
- Concept: mapping screen space into an SVG's coordinates
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · lower, louder sounds
- Concept: master gain and a limiter on an audio bus
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · tilt moves the rubble
- Concept: device orientation to a gravity vector
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · gauge favicon
- Concept: SVG favicons
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · ico favicon for vercel
- Concept: favicon.ico fallbacks and apple-touch-icon
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · instant restart
- Concept: animating from a tile's current on-screen transform
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · steel clink
- Concept: inharmonic overtones of a struck metal bar
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · no rubble sound
- Concept: removing dead code with its callers
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · overload cracks
- Concept: drawing a path progressively with pathLength and stroke-dashoffset
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · cracks from 120
- Concept: moving a threshold into one named constant
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · cracks behind content
- Concept: stacking contexts, isolation and negative z-index
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · crack sound
- Concept: playing a sound only when a count goes up
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · glass boxes
- Concept: backdrop-filter for frosted glass
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · wseem.com link
- Concept: an underline that grows from the centre with scaleX
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-04 · quiet when hidden
- Concept: the Page Visibility API and suspending an AudioContext
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-05 · tiles stay put
- Concept: removing a feature cleanly, props to tests
- Asked: not asked (learning checks dropped for this branch by the owner)
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-10 · place logic
- Concept: pickCaption takes its data as an argument so tests use fixtures; state names to codes
- Asked: not asked (owner said "don't question me and proceed")
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-10 · visitor place hook
- Concept: CORS: Access-Control-Allow-Origin unlocks the /meta body; headers would also need Access-Control-Expose-Headers
- Asked: not asked (owner said "don't question me and proceed")
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-10 · city captions
- Concept: keying on the visitor's city, not the server's hub data centre
- Asked: not asked (owner said "don't question me and proceed")
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed

## 2026-12-10 · city lines readme
- Concept: the alias, city, state, none fallback chain
- Asked: not asked (owner said "don't question me and proceed")
- Owner's answers: none
- Result: unlocked
- Still fuzzy: not reviewed
