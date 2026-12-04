# Learning Log

First-try passes: 0 · After help: 1 · Unlocked: 0 · Current streak: 0

## 2026-12-04 · Remove the Vite starter content
- Concept: the chain index.html -> main.tsx -> App.tsx
- Asked: which line makes the browser run the app and what createRoot attaches to; what shows if that script line is removed; why removing the index.css import was needed too
- Owner's answers: the script tag loads main.tsx; blank page without it; Vite fails to resolve a missing CSS import and the app crashes. Needed a hint to name the `<div id="root">` that createRoot targets.
- Result: pass after help
- Still fuzzy: why index.css was deleted rather than kept as a base stylesheet; the reason for moving the app to the repo root (A) was not given in their own words
