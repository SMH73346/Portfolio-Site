/**
 * Home v2 skills globe (D43) — pure geometry and layout helpers. No DOM, no
 * React, no globals: every function is a plain function of its inputs, so it is
 * unit-testable in isolation. HeroV2 (steps 5–6) owns the DOM — it supplies the
 * rotation matrix, the per-tag unit-sphere points and the *measured* tag boxes,
 * and consumes what this module returns.
 *
 * The maths mirrors the approved mocks (reference/design/home-v2-hero-*.dc.html):
 * an orthographic projection of a rotating unit sphere, the depth bands and the
 * nearest-first yield rule.
 */

/** A point on the unit sphere (or any 3-vector). */
export type Vec3 = readonly [number, number, number]

/** Row-major 3×3 rotation matrix, nine numbers. */
export type Mat3 = readonly number[]

/** Depth band of a projected tag (front nearest … hidden rearmost). */
export type Band = "front" | "middle" | "back" | "hidden"

/**
 * Depth-band thresholds on projected z (−1 back … +1 front), from the spec:
 *   z > 0.4            front  (full opacity, hard shadow)
 *   -0.1 < z ≤ 0.4     middle (70%, small shadow)
 *   -0.45 < z ≤ -0.1   back   (30%, no shadow)
 *   z ≤ -0.45          hidden (not rendered to AT, not focusable)
 */
export const BAND_Z = { front: 0.4, middle: -0.1, back: -0.45 } as const

export const identity: Mat3 = [1, 0, 0, 0, 1, 0, 0, 0, 1]

/** Multiply two row-major 3×3 matrices (a × b). */
export function multiply(a: Mat3, b: Mat3): Mat3 {
  const r: number[] = []
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      r.push(a[i * 3]! * b[j]! + a[i * 3 + 1]! * b[3 + j]! + a[i * 3 + 2]! * b[6 + j]!)
    }
  }
  return r
}

/** Rotation about the x-axis (pitch), radians. */
export function rotX(a: number): Mat3 {
  const c = Math.cos(a)
  const s = Math.sin(a)
  return [1, 0, 0, 0, c, -s, 0, s, c]
}

/** Rotation about the y-axis (yaw), radians. */
export function rotY(a: number): Mat3 {
  const c = Math.cos(a)
  const s = Math.sin(a)
  return [c, 0, s, 0, 1, 0, -s, 0, c]
}

/** Apply a rotation matrix to a vector. */
export function apply(m: Mat3, v: Vec3): Vec3 {
  return [
    m[0]! * v[0] + m[1]! * v[1] + m[2]! * v[2],
    m[3]! * v[0] + m[4]! * v[1] + m[5]! * v[2],
    m[6]! * v[0] + m[7]! * v[1] + m[8]! * v[2],
  ]
}

/** Globe box geometry: centre (cx, cy) and radius r, all in pixels. */
export type Projection = { cx: number; cy: number; r: number }

/** A projected tag position: x/y in globe-box pixels, z the rotated depth. */
export type Projected = { x: number; y: number; z: number }

/**
 * Orthographic projection of a unit-sphere point after rotation by m.
 * x/y are pixels inside the globe box; z is the rotated depth (−1 back … +1
 * front), which feeds bandOf / opacityOf / scaleOf.
 */
export function project(v: Vec3, m: Mat3, p: Projection): Projected {
  const [x, y, z] = apply(m, v)
  return { x: p.cx + x * p.r, y: p.cy + y * p.r, z }
}

/** Depth band from projected z. Thresholds match BAND_Z and the mock. */
export function bandOf(z: number): Band {
  if (z > BAND_Z.front) return "front"
  if (z > BAND_Z.middle) return "middle"
  if (z > BAND_Z.back) return "back"
  return "hidden"
}

/** Resting opacity for a band. Hover/legend dimming is layered on by the
 *  component; this is the base value. */
export function opacityOf(band: Band): number {
  if (band === "front") return 1
  if (band === "middle") return 0.7
  if (band === "back") return 0.3
  return 0
}

/**
 * Depth scale for a tag. Tier 3 barely scales (0.96–1.0); tiers 1–2 scale
 * 0.84–1.0, so that no visible tag text drops below 10px. d = (z+1)/2, i.e. 0
 * at the back, 1 at the front. (The hover pop is applied separately.)
 */
export function scaleOf(tier: 1 | 2 | 3, z: number): number {
  const d = (z + 1) / 2
  return tier === 3 ? 0.96 + 0.04 * d : 0.84 + 0.16 * d
}

/**
 * A tag's measured screen box: left/top/right/bottom in globe-box pixels,
 * from the DOM (offsetWidth/offsetHeight × current scale, plus the hard-shadow
 * offset on the right and bottom). Never estimate these from character counts.
 */
export type TagBox = {
  index: number
  z: number
  left: number
  right: number
  top: number
  bottom: number
}

/** Axis-aligned box overlap test. */
function intersects(a: TagBox, b: TagBox): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
}

/**
 * The yield rule (spec §5). Among front and middle tags only (z > BAND_Z.middle;
 * back/hidden tags are already dim), walk nearest → farthest. A tag whose
 * measured box overlaps a nearer tag that has already been kept is demoted to
 * the back *style* — the component keeps it focusable and hoverable, following
 * the mock. A hovered or focused tag never yields and is always kept.
 *
 * Returns the set of yielded tag indices. Pure: it reads only the boxes passed
 * in, which the component must measure from the DOM and re-measure after fonts
 * load and on resize.
 */
export function yieldedTags(boxes: readonly TagBox[], hoverIndex = -1): Set<number> {
  const score = (b: TagBox) => (b.index === hoverIndex ? 9 : b.z)
  const inPlay = boxes
    .filter((q) => q.z > BAND_Z.middle)
    .slice()
    .sort((a, b) => score(b) - score(a))
  const kept: TagBox[] = []
  const yielded = new Set<number>()
  for (const q of inPlay) {
    const hit = q.index !== hoverIndex && kept.some((k) => intersects(q, k))
    if (hit) yielded.add(q.index)
    else kept.push(q)
  }
  return yielded
}
