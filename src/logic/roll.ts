/*
 * TypeScript copy of lab.wseem.com/odometer.js (wseemye/lab, public/odometer.js): keep the two the
 * same; the numbers live there and in ODOMETER.md.
 *
 * The odometer: the one rolling-text effect for every site (wseem.com, lab, deck, the speed test, ...).
 *
 * Reference: the "Register Now" button on devouringdetails.com (Rauno Freiberg), measured frame by
 * frame from a screen recording. ODOMETER.md has the numbers, how they were taken, and the rules.
 *
 * Each letter rolls on its own, 50ms after its neighbour:
 *   out  the letter leaves, fading and blurring, quickly (120ms, ease-out): 0.15em when rolling
 *        down, 0.23em when rolling up
 *   in   it (or the new letter) arrives from the other side (0.15em above, or 0.1em below): it
 *        moves in over 440ms with a soft start and a long settle, fading in and sharpening over
 *        340ms. At the swap it never quite vanishes: a blurred trace (20%) stays
 *
 * The hover, as in the reference:
 *   pointer in   starts at the LAST letter and runs back to the first, rolling DOWN; it starts
 *                gently (the first letters barely move) and is at full strength 400ms in
 *   pointer out  starts at the FIRST letter and runs to the last, rolling UP, at full strength
 * A value change (setOdometer) rolls only the letters that change, from the last one (the ones
 * digit first, as on a real odometer), down by default; pass dir: -1 to roll up (e.g. going back).
 *
 * Use:
 *   odometerHover(label)          roll `label`'s text when its button/link is hovered or focused
 *   rollOdometer(label, opts)     roll it once: { from: 'end' | 'start', dir: 1 | -1, ramp }
 *   setOdometer(el, '128.4')      change the text; the letters that change roll
 *
 * No dependencies. With prefers-reduced-motion the text just changes.
 */

export const ODOMETER = {
  /** ms between one letter and the next (a space takes its turn too). */
  stagger: 50,
  /** Leaving: how far (em) depends on the way it rolls, as in the reference. */
  out: { duration: 120, easing: "cubic-bezier(0, 0, 0.58, 1)", down: 0.15, up: 0.23 },
  /** Arriving: starts this long after the leaving does, from this far (em) the other side. */
  in: {
    start: 110,
    fromAbove: 0.15,
    fromBelow: 0.1,
    move: { duration: 440, easing: "cubic-bezier(0.4, 0, 0.2, 1)" },
    show: { duration: 340, easing: "cubic-bezier(0, 0, 0.58, 1)" },
  },
  /** At the swap a letter is never quite gone: a blurred trace stays (at full strength). */
  floor: 0.2,
  /** Motion blur at the swap, in em. */
  blur: 0.09,
  /**
   * The hover in starts gently: the letter that rolls first does so at a third of the strength,
   * rising to 0.81 by `ms` into the cascade, and at full strength from `full` on.
   */
  ramp: { from: 0.33, to: 0.81, ms: 350, full: 400 },
} as const;

export type OdometerFrom = "end" | "start";
export type OdometerDir = 1 | -1;
type Pair = [Keyframe[], KeyframeAnimationOptions];
type Slot = { slot: HTMLSpanElement; glyph: HTMLSpanElement; ch: string; busyUntil: number };
const state = new WeakMap<HTMLElement, { slots: Slot[] }>();

const O = ODOMETER;
/** How long one letter's roll lasts, out to settled. */
export const GLYPH_MS = O.in.start + O.in.move.duration;
/** How long a whole roll of `n` letters lasts. */
export const rollMs = (n: number) => Math.max(0, n - 1) * O.stagger + GLYPH_MS;

const em = (x: number) => `${+x.toFixed(4)}em`;
const ty = (x: number) => `translateY(${em(x)})`;
const blur = (x: number) => `blur(${em(x)})`;

/**
 * The keyframes, as [animation, timing] pairs, for one letter rolling, at strength `k` (0..1).
 * `dir` 1 rolls down, -1 rolls up. `split`: the leaving letter is a separate element (a value
 * change); otherwise one element leaves and comes back as itself (the hover).
 */
export function glyphFrames({ dir = 1, k = 1, split = false }: { dir?: OdometerDir; k?: number; split?: boolean } = {}) {
  // A weak roll barely leaves: it mostly dims and drops back in (the leaving shrinks faster).
  const outY = (dir > 0 ? O.out.down : -O.out.up) * k * k;
  const inY = (dir > 0 ? -O.in.fromAbove : O.in.fromBelow) * k;
  const b = O.blur * k;
  const low = 1 - (1 - O.floor) * k; // how far the opacity dips
  const outMove = { duration: O.out.duration, easing: O.out.easing };
  // Two elements (a value change): the old letter fades right out, and the new one starts a
  // little sooner, so at the swap the two blurred traces cross, as the one letter's does.
  const cross = O.in.start - 20;
  const leave: Pair[] = [
    [[{ transform: ty(0), opacity: 1, filter: blur(0) }, { transform: ty(outY), opacity: 0, filter: blur(b) }], outMove],
  ];
  const arrive: Pair[] = [
    [[{ transform: ty(inY) }, { transform: ty(0) }], { ...O.in.move, delay: cross }],
    [[{ opacity: 0, filter: blur(b) }, { opacity: 1, filter: blur(0) }], { ...O.in.show, delay: cross }],
  ];
  if (split) return { leave, arrive, both: [] as Pair[] };
  // One element: it leaves, then jumps to the far side (unseen, at full strength) and arrives.
  // (It can't overlap itself, so it leaves in the time before the arrival starts.)
  const total = GLYPH_MS;
  const swap = O.in.start / total;
  const move: Keyframe[] = [
    { offset: 0, transform: ty(0), easing: O.out.easing },
    { offset: swap, transform: ty(outY) },
    { offset: swap, transform: ty(inY), easing: O.in.move.easing },
    { offset: 1, transform: ty(0) },
  ];
  const showTotal = O.in.start + O.in.show.duration;
  const show: Keyframe[] = [
    { offset: 0, opacity: 1, filter: blur(0), easing: O.out.easing },
    { offset: O.in.start / showTotal, opacity: low, filter: blur(b), easing: O.in.show.easing },
    { offset: 1, opacity: 1, filter: blur(0) },
  ];
  const both: Pair[] = [
    [move, { duration: total }],
    [show, { duration: showTotal }],
  ];
  return { leave, arrive, both };
}

const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Pieces of `text` that roll as one: user-perceived characters, so an emoji or accent stays whole. */
const graphemes = (text: string): string[] =>
  typeof Intl !== "undefined" && Intl.Segmenter
    ? Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), (s) => s.segment)
    : Array.from(text);

const SLOT = "display:inline-block;position:relative;white-space:pre";
const GLYPH = "display:inline-block;white-space:pre";

/**
 * Puts each letter of `el` in its own slot, once. Screen readers read the text from aria-label;
 * the slots are hidden from them.
 */
export function splitOdometer(el: HTMLElement) {
  const had = state.get(el);
  if (had) return had;
  const text = el.textContent ?? "";
  el.setAttribute("aria-label", text);
  el.textContent = "";
  const slots = graphemes(text).map((ch) => makeSlot(ch));
  slots.forEach((s) => el.appendChild(s.slot));
  const s = { slots };
  state.set(el, s);
  return s;
}

function makeSlot(ch: string): Slot {
  const slot = document.createElement("span");
  slot.setAttribute("aria-hidden", "true");
  slot.style.cssText = SLOT;
  const glyph = document.createElement("span");
  glyph.style.cssText = GLYPH;
  glyph.textContent = ch;
  slot.appendChild(glyph);
  return { slot, glyph, ch, busyUntil: 0 };
}

const play = (el: HTMLElement, pairs: Pair[], delay: number) =>
  pairs.map(([frames, timing]) => el.animate(frames, { ...timing, delay: delay + (timing.delay ?? 0), fill: "backwards" }));

/** Strength of a letter that starts `t0` ms into a ramped cascade. */
const strength = (t0: number) =>
  t0 >= O.ramp.full ? 1 : O.ramp.from + (O.ramp.to - O.ramp.from) * Math.min(1, t0 / O.ramp.ms) ** 0.6;

/**
 * Rolls the text of `el` in place: every letter leaves and comes back.
 * from: 'end' starts at the last letter, 'start' at the first. dir: 1 down, -1 up.
 * ramp: start gently (the hover in).
 */
export function rollOdometer(
  el: HTMLElement,
  { from = "end", dir = 1, ramp = false }: { from?: OdometerFrom; dir?: OdometerDir; ramp?: boolean } = {},
) {
  if (reduced()) return;
  const { slots } = splitOdometer(el);
  const now = performance.now();
  const n = slots.length;
  slots.forEach((s, i) => {
    if (s.ch.trim() === "") return; // a space takes its turn, with nothing to move
    const t0 = (from === "end" ? n - 1 - i : i) * O.stagger;
    // A letter still rolling finishes first, then rolls again.
    const delay = Math.max(t0, s.busyUntil - now);
    const { both } = glyphFrames({ dir, k: ramp ? strength(t0) : 1 });
    play(s.glyph, both, delay);
    s.busyUntil = now + delay + GLYPH_MS;
  });
}

/**
 * Changes the text of `el` to `next`: the letters that change roll from old to new, the rest
 * stay still. from: 'end' (default) or 'start'. dir: 1 down (default), -1 up.
 */
export function setOdometer(
  el: HTMLElement,
  next: string | number,
  { from = "end", dir = 1 }: { from?: OdometerFrom; dir?: OdometerDir } = {},
) {
  const odo = splitOdometer(el);
  const text = String(next);
  const chars = graphemes(text);
  el.setAttribute("aria-label", text);
  // Aligned on the right, so 9 -> 10 adds a slot on the left and the ones stay the ones.
  while (odo.slots.length < chars.length) {
    const s = makeSlot("");
    el.insertBefore(s.slot, el.firstChild);
    odo.slots.unshift(s);
  }
  while (odo.slots.length > chars.length) odo.slots.shift()!.slot.remove();

  const now = performance.now();
  const n = odo.slots.length;
  odo.slots.forEach((s, i) => {
    const ch = chars[i];
    if (s.ch === ch) return;
    const was = s.ch;
    s.ch = ch;
    s.glyph.textContent = ch;
    if (reduced()) return;
    // A value that changes again mid-roll rolls on from where it is: the old roll stops, the
    // letter on screen leaves, and the new one arrives (no queue, so live numbers keep up).
    s.glyph.getAnimations().forEach((x) => x.cancel());
    s.slot.querySelectorAll("[data-odo-ghost]").forEach((g) => g.remove());
    const delay = (from === "end" ? n - 1 - i : i) * O.stagger;
    const { leave, arrive } = glyphFrames({ dir, split: true });
    if (was.trim() !== "") {
      // The old letter leaves from on top of the slot, which already holds the new one.
      const ghost = document.createElement("span");
      ghost.dataset.odoGhost = "";
      ghost.style.cssText = `${GLYPH};position:absolute;left:0;top:0;opacity:0`;
      ghost.textContent = was;
      s.slot.appendChild(ghost);
      const [a] = play(ghost, leave, delay);
      a.finished.then(() => ghost.remove(), () => ghost.remove());
    }
    if (ch.trim() !== "") play(s.glyph, arrive, delay);
    s.busyUntil = now + delay + GLYPH_MS;
  });
}

/**
 * The hover: rolls `label` when `trigger` (the link or button around it, by default) is pointed at
 * or focused from the keyboard, and back when the pointer or focus leaves.
 */
export function odometerHover(
  label: HTMLElement,
  trigger: HTMLElement = label.closest<HTMLElement>("a, button, [role='button']") ?? label,
) {
  splitOdometer(label);
  let over = false;
  const enter = () => {
    if (over) return;
    over = true;
    rollOdometer(label, { from: "end", dir: 1, ramp: true });
  };
  const leave = () => {
    if (!over) return;
    over = false;
    rollOdometer(label, { from: "start", dir: -1 });
  };
  const onEnter = (e: PointerEvent) => e.pointerType !== "touch" && enter();
  const onLeave = (e: PointerEvent) => e.pointerType !== "touch" && leave();
  const onFocus = () => trigger.matches(":focus-visible") && enter();
  trigger.addEventListener("pointerenter", onEnter);
  trigger.addEventListener("pointerleave", onLeave);
  trigger.addEventListener("focus", onFocus);
  trigger.addEventListener("blur", leave);
  return () => {
    trigger.removeEventListener("pointerenter", onEnter);
    trigger.removeEventListener("pointerleave", onLeave);
    trigger.removeEventListener("focus", onFocus);
    trigger.removeEventListener("blur", leave);
  };
}
