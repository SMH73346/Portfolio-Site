import * as React from "react"

import { StatValue } from "~/components/folio/ResultStats"
import { RotatingWord } from "~/components/folio/RotatingWord"
import { Button } from "~/components/ui/button"
import { heroSkills, type HeroSkill, type HeroSkillCategory } from "~/content/heroSkills"
import staticYield from "~/content/heroStaticYield.json"
import { workIndex } from "~/content/projects"
import { disciplines, hero } from "~/content/site"
import {
  apply,
  bandOf,
  identity,
  multiply,
  opacityOf,
  project,
  rotX,
  rotY,
  scaleOf,
  yieldedTags,
  type Mat3,
  type Projected,
  type TagBox,
  type Vec3,
} from "~/lib/globe"
import { onIdle } from "~/lib/idle"
import { useMotion } from "~/lib/motion"
import { cn } from "~/lib/utils"

/**
 * Home hero — "A3 Skills globe" (D43; the home page since 2026-11-22, D44).
 *
 * Layout is MEASUREMENT-FREE: tag and ring positions are expressed as
 * percentages of the globe box (design coordinates ÷ design box size), so the
 * prerendered HTML and the hydrated client agree exactly and the sphere scales
 * with the box purely in CSS — no load-in jump. The box's aspect-ratio keeps
 * the wireframe circles circular at any size. The only thing still measured is
 * the box's pixel width (one number), used solely by the yield rule to compare
 * real tag boxes in pixels; a lagging measurement never shifts the layout.
 *
 * Performance: one requestAnimationFrame loop writes every per-frame value
 * (tag transform / opacity / z / visibility / shadow, the rings, the pulse, the
 * underline) imperatively to refs. React re-renders only on discrete changes
 * (mode, hover, legend, motion). The yield set is recomputed every frame and
 * applied imperatively, so tags never overlap during idle rotation. The loop
 * pauses off screen and when the tab is hidden. No GSAP (D28).
 */

type Mode = "laptop" | "tablet" | "phone"

// Ported verbatim from the approved mocks (reference/design/home-v2-hero-*.dc.html).
const LAPTOP_PTS = [
  [-0.3714, 0.3464, -0.8614], [-0.0496, -0.3251, -0.9444], [-0.2972, 0.915, 0.2727], [-0.5379, -0.2395, 0.8082],
  [0.1765, 0.7832, -0.5962], [-0.8901, -0.4218, 0.1726], [-0.2485, 0.4497, 0.8579], [-0.734, 0.6262, -0.263],
  [-0.8697, 0.2951, 0.3955], [-0.8673, -0.0765, -0.4919], [0.4314, 0.8967, 0.0991], [0.3763, 0.0419, 0.9255],
  [-0.2617, -0.9615, -0.0835], [0.2318, -0.8846, 0.4046], [-0.5233, -0.5769, -0.6271], [-0.4571, -0.7749, 0.4366],
  [0.0109, -0.52, 0.8541], [0.1294, -0.8077, -0.5752], [0.4068, 0.6338, 0.6579], [0.4159, 0.1923, -0.8888],
  [0.976, -0.0385, -0.2146], [0.7599, -0.2964, 0.5785], [0.7499, -0.6538, 0.1009], [0.7213, 0.5517, -0.4187],
  [0.8813, 0.3462, 0.3218], [0.6423, -0.4231, -0.6391],
] as const satisfies readonly Vec3[]

const TABLET_PTS = [
  [0.7924, 0.1604, -0.5885], [0.3895, -0.753, -0.5304], [-0.3243, -0.1604, 0.9322], [-0.8304, -0.5351, 0.1554],
  [0.4007, 0.9142, -0.0609], [0.5041, 0.3777, 0.7767], [-0.3895, 0.753, 0.5304], [0.0619, -0.9142, 0.4006],
  [0.892, -0.3777, 0.2485], [-0.892, 0.3777, -0.2485], [-0.1003, 0.5351, -0.8388], [-0.5041, -0.3777, -0.7767],
] as const satisfies readonly Vec3[]

const PHONE_PTS = [
  [-0.1003, 0.5351, -0.8388], [0.3895, -0.753, -0.5304], [-0.8304, -0.5351, 0.1554], [0.5041, 0.3777, 0.7767],
  [-0.5041, -0.3777, -0.7767], [-0.892, 0.3777, -0.2485], [0.0619, -0.9142, 0.4006], [-0.3243, -0.1604, 0.9322],
  [-0.3895, 0.753, 0.5304], [0.892, -0.3777, 0.2485], [0.4007, 0.9142, -0.0609], [0.7924, 0.1604, -0.5885],
] as const satisfies readonly Vec3[]

type ModeConfig = {
  pts: readonly Vec3[]
  count: 12 | 26
  boxW: number
  boxH: number
  r: number
  cx: number
  cy: number
  categories: readonly HeroSkillCategory[]
  pill: string
  caption: string
  mobile: boolean
}

const MODES: Record<Mode, ModeConfig> = {
  laptop: { pts: LAPTOP_PTS, count: 26, boxW: 595, boxH: 569, r: 230, cx: 300, cy: 275, categories: ["fe", "wp", "sh", "be", "ot"], pill: hero.open, caption: "26 skills", mobile: false },
  tablet: { pts: TABLET_PTS, count: 12, boxW: 470, boxH: 476, r: 178, cx: 235, cy: 223, categories: ["fe", "wp", "sh"], pill: "Open to remote & freelance", caption: "12 of 26 skills", mobile: false },
  phone: { pts: PHONE_PTS, count: 12, boxW: 324, boxH: 356, r: 118, cx: 162, cy: 163, categories: ["fe", "wp", "sh"], pill: "Open to remote & freelance", caption: "12 of 26 skills", mobile: true },
}

const CATEGORY_LABEL: Record<HeroSkillCategory, string> = { fe: "Front-end", wp: "WordPress", sh: "Shopify", be: "Back-end", ot: "Tools & care" }
const CATEGORY_FILL: Record<HeroSkillCategory, string> = { fe: "swatch-lime", wp: "swatch-cyan", sh: "swatch-amber", be: "bg-paper-shade text-ink", ot: "bg-paper-raised text-ink" }
// Middle band (data-mid on the fill layer): the solid, paper-mixed fill (T-051).
const CATEGORY_MID: Record<HeroSkillCategory, string> = { fe: "data-mid:bg-globe-mid-fe", wp: "data-mid:bg-globe-mid-wp", sh: "data-mid:bg-globe-mid-sh", be: "data-mid:bg-globe-mid-be", ot: "data-mid:bg-globe-mid-ot" }

function tagTextClass(mode: Mode, tier: 1 | 2 | 3): string {
  if (mode === "laptop") return tier === 1 ? "text-globe-1" : tier === 2 ? "text-globe-2" : "text-globe-3"
  return tier === 1 ? "text-globe-2" : "text-globe-2-sm"
}
function tagWeightClass(tier: 1 | 2 | 3): string {
  return tier === 1 ? "font-bold" : tier === 2 ? "font-medium" : "font-normal"
}
const PAD: Record<Mode, Record<1 | 2 | 3, string>> = {
  laptop: { 1: "9px 15px", 2: "6px 11px", 3: "4px 9px" },
  tablet: { 1: "8px 13px", 2: "5px 10px", 3: "3px 8px" },
  phone: { 1: "8px 13px", 2: "5px 10px", 3: "3px 8px" },
}

function categoryCentroid(pts: readonly Vec3[], skills: readonly HeroSkill[], cat: HeroSkillCategory): Vec3 {
  let x = 0
  let y = 0
  let z = 0
  skills.forEach((sk, i) => {
    if (sk.category === cat) {
      const p = pts[i]!
      x += p[0]
      y += p[1]
      z += p[2]
    }
  })
  const m = Math.hypot(x, y, z) || 1
  return [x / m, y / m, z / m]
}
function steer(m: Mat3, target: Vec3, k: number): Mat3 {
  let v = apply(m, target)
  let out = multiply(rotY(-k * Math.atan2(v[0], v[2])), m)
  v = apply(out, target)
  out = multiply(rotX(k * Math.atan2(v[1], v[2])), out)
  return out
}
function initialMatrix(pts: readonly Vec3[], skills: readonly HeroSkill[]): Mat3 {
  const centre = categoryCentroid(pts, skills, "fe")
  let m = identity
  for (let k = 0; k < 80; k++) m = steer(m, centre, 0.3)
  return multiply(rotX(-0.18), multiply(rotY(0.4), m))
}

function modeFromWidth(w: number): Mode {
  return w >= 1280 ? "laptop" : w >= 900 ? "tablet" : "phone"
}
function widthSnapshot(): Mode {
  return modeFromWidth(window.innerWidth)
}

const MODE_ORDER = ["laptop", "tablet", "phone"] as const satisfies readonly Mode[]
// Before hydration the width is unknown, so the prerender carries one static
// globe per layout and CSS shows exactly one (thresholds = modeFromWidth).
const GLOBE_GATE: Record<Mode, string> = { laptop: "hidden v2-lap:flex", tablet: "hidden v2-two:flex v2-lap:hidden", phone: "flex v2-two:hidden" }
// Legend: tablet and phone show the three filled categories only (tiers 1–2).
const LEGEND_GATE: Record<HeroSkillCategory, string> = { fe: "", wp: "", sh: "", be: "hidden v2-lap:block", ot: "hidden v2-lap:block" }

const useIsoLayout = typeof document !== "undefined" ? React.useLayoutEffect : React.useEffect

type Sim = { m: Mat3; wx: number; wy: number; drag: boolean; lx: number; ly: number; rel: number; t: number; under: boolean; px: number; py: number; tx: number; ty: number; now: number; fc: number; hover: number; leg: HeroSkillCategory | null; used: boolean }

// One tag's resolved per-frame values. p is in DESIGN pixels (projection on the
// design box cx/cy/r); the render converts it to % of the box.
// `full`: drawn in its band's full style (front or middle, landed, not
// yielded, or hovered); otherwise the back style. Mirrored on the li as
// data-tag-style for the checks (tools/checks/globe.mjs).
// `mid`: the middle band's solid, paper-mixed fill (layer opacity 1, data-mid)
// instead of a translucent one, so a label behind never shows through.
type TagVisual = { i: number; p: Projected; band: "front" | "middle" | "back" | "hidden"; hovered: boolean; sc: number; opacity: number; shadow: number; focusable: boolean; full: boolean; mid: boolean }

/** Seconds from the start of the entrance until the last tag has settled. */
const entranceEnd = (n: number) => 1.2 + 0.035 * (n - 1)
/** When tag i lands on the sphere (entrance seconds). */
const landAt = (i: number) => 1.2 + 0.035 * i
/** A landed tag fades from the back style to its full style (ease-out, T-051). */
const LAND_FADE = 0.18
/** The fill layer's CSS transition (band changes while turning), when motion is on. */
const LAYER_EASE = "opacity 220ms linear, box-shadow 200ms linear"

/** Resolve the whole frame. `boxPx` (measured box width) is only used for the
 *  pixel-accurate yield; positions are design-space and converted to % later. */
/** `fixedYield`: the static frame's yield, from data (it has no measurements). */
function resolveFrame(sm: Sim, boxPx: number, meas: ([number, number] | undefined)[], skills: readonly HeroSkill[], cfg: ModeConfig, fixedYield?: ReadonlySet<number>): { vm: Mat3; tags: TagVisual[]; entering: boolean } {
  const vm = multiply(rotX(sm.tx), multiply(rotY(sm.ty), sm.m))
  // Entrance (motion on): each tag starts scattered inside the globe column and
  // settles onto the sphere over ~1.2s with a 35ms stagger (ease-out). Driven by
  // sm.t; when motion is off / settled, t is large so e=1 and nothing scatters —
  // the resting layout (SSR / reduced motion) is unchanged. Scatter origin is
  // design-space px, inside the box (never over the headline). Ported from the mock.
  const pos = skills.map((_, i) => {
    const p = project(cfg.pts[i]!, vm, { cx: cfg.cx, cy: cfg.cy, r: cfg.r })
    const e0 = Math.max(0, Math.min(1, (sm.t - i * 0.035) / 1.2))
    const e = 1 - Math.pow(1 - e0, 3)
    if (e >= 1) return p
    const sx = 70 + (((i * 0.6180339) % 1) * (cfg.boxW - 140))
    const sy = 40 + (((i * 0.3819661 + 0.3) % 1) * (2 * cfg.cy - 80))
    return { x: sx + (p.x - sx) * e, y: sy + (p.y - sy) * e, z: p.z }
  })
  // Entrance (T-051): a tag in flight is drawn in the back style, so tags that
  // cross on the way in never overlap in full style; once landed it fades to
  // its full style over LAND_FADE (ease-out). t = 99 marks a settled / static
  // sphere: every tag landed, no fade.
  const landed = (i: number) => sm.t >= landAt(i)
  const land = (i: number) => {
    const k = Math.max(0, Math.min(1, (sm.t - landAt(i)) / LAND_FADE))
    return 1 - Math.pow(1 - k, 3)
  }
  const yielded = new Set<number>()
  // The yield runs over landed tags only (in flight they're back style
  // anyway): early in the entrance that's a few boxes, and the measurements
  // are the ones already taken — nothing is measured for it.
  if (fixedYield) for (const idx of fixedYield) yielded.add(idx)
  else if (boxPx > 0) {
    const k = boxPx / cfg.boxW // design px → actual px
    const boxes: TagBox[] = []
    pos.forEach((p, i) => {
      const m = meas[i]
      if (!m || !landed(i)) return
      const sc = scaleOf(skills[i]!.tier, p.z) * (i === sm.hover ? 1.08 : 1)
      const sh = p.z > 0.4 || i === sm.hover ? 6 : 2
      const x = p.x * k
      const y = p.y * k
      boxes.push({ index: i, z: p.z, left: x - (m[0] * sc) / 2, right: x + (m[0] * sc) / 2 + sh, top: y - (m[1] * sc) / 2, bottom: y + (m[1] * sc) / 2 + sh })
    })
    for (const idx of yieldedTags(boxes, sm.hover)) yielded.add(idx)
  }
  const hoverCat = sm.hover >= 0 ? skills[sm.hover]!.category : sm.leg
  const tags = skills.map((skill, i): TagVisual => {
    const p = pos[i]!
    const band = bandOf(p.z)
    const isYield = yielded.has(i)
    const eff = isYield ? "back" : band
    const hovered = sm.hover === i
    const d = (p.z + 1) / 2
    const sc = skill.tier === 3 ? 0.96 + 0.04 * d : 0.84 + 0.16 * d
    const dimmed = !!hoverCat && skill.category !== hoverCat && !hovered
    const l = land(i) // 0 in flight, eases to 1 after landing
    // The middle band draws its own solid, paper-mixed fill at full opacity
    // (data-mid) once landed; a hover or legend highlight overrides it.
    let mid = eff === "middle" && landed(i) && !hoverCat && !hovered
    // Back style (0.3, no shadow) → the band's style, as the tag lands.
    let opacity = 0.3 + ((isYield ? 0.3 : mid ? 1 : opacityOf(eff)) - 0.3) * l
    if (hoverCat && band !== "hidden") opacity = skill.category === hoverCat ? 1 : 0.3
    if (hovered) opacity = 1
    if (band === "hidden") mid = false
    const shadow = dimmed ? 0 : hovered ? 6 : ((eff === "front" && !isYield ? 6 : eff === "middle" ? 2 : 0) * l)
    const focusable = band === "front" || band === "middle" || isYield
    const full = hovered || (landed(i) && !isYield && (band === "front" || band === "middle"))
    return { i, p, band, hovered, sc, opacity, shadow, focusable, full, mid }
  })
  return { vm, tags, entering: sm.t < entranceEnd(skills.length) + LAND_FADE }
}

/** The tag's hard shadow: ink, or the middle band's mixed ink. */
const tagShadow = (v: TagVisual) => (v.shadow ? `${v.shadow}px ${v.shadow}px 0 var(${v.mid ? "--color-globe-mid-ink" : "--ink"})` : "none")

const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(3)}%`
// Moving parts are placed with transforms in container-query units of the globe
// box (it is an @container; 1cqw = 1% of its width). The box keeps a fixed aspect
// ratio, so y is expressed in cqw too. Box-relative, so the prerender and the
// hydrated client agree (no load jump), and transforms never count as layout
// shifts (CLS 0) — left/top changes during the entrance and rotation did.
const cq = (v: number, boxW: number) => `${((v / boxW) * 100).toFixed(3)}cqw`
function tagTransform(v: TagVisual, c: ModeConfig): string {
  return `translate(${cq(v.p.x, c.boxW)}, ${cq(v.p.y, c.boxW)}) translate(-50%, -50%) scale(${v.sc.toFixed(3)})`
}

// Wireframe rings: size as % of the box, position + tilt as a transform (cqw), so
// they scale in CSS (no jump) and rotating them is not a layout shift.
type RingStyle = { left: string; top: string; width: string; height: string; transform: string }
function ringStyles(vm: Mat3, cfg: ModeConfig): RingStyle[] {
  const { cx, cy, r, boxW, boxH } = cfg
  const out: RingStyle[] = []
  const ell = (centre: Vec3, normal: Vec3, radius: number) => {
    const cc = apply(vm, centre)
    const nn = apply(vm, normal)
    const w = Math.max(0.5, radius * Math.abs(nn[2]))
    out.push({ left: "0", top: "0", width: pct(2 * w, boxW), height: pct(2 * radius, boxH), transform: `translate(${cq(cx + cc[0] * r - w, boxW)}, ${cq(cy + cc[1] * r - radius, boxW)}) rotate(${Math.atan2(nn[1], nn[0]).toFixed(4)}rad)` })
  }
  for (const y0 of [-0.866, -0.5, 0, 0.5, 0.866]) ell([0, y0, 0], [0, 1, 0], r * Math.sqrt(1 - y0 * y0))
  for (let k = 0; k < 3; k++) ell([0, 0, 0], [Math.cos((k * Math.PI) / 3), 0, Math.sin((k * Math.PI) / 3)], r)
  return out
}

export function HeroV2() {
  const { reduced, ready } = useMotion()
  const motionOn = ready && !reduced

  // `known`: the live globe has taken over from the three prerendered static
  // ones. The prerender and the hydration render cannot know the width (mode
  // starts as "laptop"); CSS already shows the right static globe, so the switch
  // is deferred to the first idle moment after hydration and runs as a
  // transition, in its own interruptible task rather than as a synchronous
  // re-render on the end of hydration (TBT).
  const [mode, setMode] = React.useState<Mode>("laptop")
  const [known, setKnown] = React.useState(false)
  React.useEffect(() => {
    const cancel = onIdle(() => {
      React.startTransition(() => {
        setMode(widthSnapshot())
        setKnown(true)
      })
    }, 1000)
    const onResize = () => setMode(widthSnapshot())
    window.addEventListener("resize", onResize)
    return () => {
      cancel()
      window.removeEventListener("resize", onResize)
    }
  }, [])
  const cfg = MODES[mode]
  const skills = React.useMemo<readonly HeroSkill[]>(() => (cfg.count === 26 ? heroSkills : heroSkills.slice(0, 12)), [cfg.count])
  const m0 = React.useMemo(() => initialMatrix(cfg.pts, skills), [cfg.pts, skills])

  const [hover, setHover] = React.useState(-1)
  // T-074: the last tag interaction was a touch (then the caption adds a link to /work?skill=).
  const [touched, setTouched] = React.useState(false)
  const [leg, setLeg] = React.useState<HeroSkillCategory | null>(null)
  const [used, setUsed] = React.useState(false)

  const sectionRef = React.useRef<HTMLElement>(null)
  const boxRef = React.useRef<HTMLDivElement>(null)
  const sim = React.useRef<Sim>({ m: m0, wx: 0, wy: 0, drag: false, lx: 0, ly: 0, rel: -9999, t: 99, under: true, px: 0, py: 0, tx: 0, ty: 0, now: 0, fc: 0, hover: -1, leg: null, used: false })
  const liRefs = React.useRef<(HTMLLIElement | null)[]>([])
  const tagRefs = React.useRef<(HTMLButtonElement | null)[]>([])
  const ringRefs = React.useRef<(HTMLDivElement | null)[]>([])
  const layerRefs = React.useRef<(HTMLSpanElement | null)[]>([])
  const dotRef = React.useRef<HTMLSpanElement>(null)
  const underRef = React.useRef<HTMLSpanElement>(null)
  // When hydration resolves the real width (laptop → phone, say), start the new
  // point set from its resting matrix in this very render, so the live globe's
  // first frame equals the static prerendered one.
  const prevM0Ref = React.useRef(m0)
  if (prevM0Ref.current !== m0) {
    prevM0Ref.current = m0
    Object.assign(sim.current, { m: m0, wx: 0, wy: 0, tx: 0, ty: 0, hover: -1, leg: null })
  }
  // When motion turns on or off, hold the resting frame (t = 99, underline
  // drawn): the same frame as the prerender. The entrance (tags from scattered,
  // underline from empty) starts with the frame loop, at the first idle moment
  // after hydration (see the loop effect), so it never adds work to start-up.
  const prevMotionRef = React.useRef(motionOn)
  if (prevMotionRef.current !== motionOn) {
    prevMotionRef.current = motionOn
    sim.current.t = 99
    sim.current.under = true
  }
  const meas = React.useRef<([number, number] | undefined)[]>([])
  const focusCache = React.useRef<boolean[]>([])
  const hiddenCache = React.useRef<boolean[]>([])
  const dimCache = React.useRef<boolean[]>([])
  const styleCache = React.useRef<boolean[]>([])
  const midCache = React.useRef<boolean[]>([])
  const layerEase = React.useRef<boolean | null>(null) // layer CSS transition on?
  const boxPx = React.useRef(cfg.boxW) // measured box width, for the yield only
  const motionRef = React.useRef(motionOn)
  motionRef.current = motionOn

  const measure = React.useCallback(() => {
    let changed = false
    for (let i = 0; i < skills.length; i++) {
      const el = tagRefs.current[i]
      if (el && el.offsetWidth) {
        const m = meas.current[i]
        if (!m || m[0] !== el.offsetWidth || m[1] !== el.offsetHeight) {
          meas.current[i] = [el.offsetWidth, el.offsetHeight]
          changed = true
        }
      }
    }
    return changed
  }, [skills.length])

  const paint = React.useCallback(() => {
    const sm = sim.current
    const on = motionRef.current
    const { vm, tags, entering } = resolveFrame(sm, boxPx.current, meas.current, skills, cfg)
    // While the tags land, the loop eases each fill itself (LAND_FADE); the
    // layer's CSS transition would lag behind it, so it's off until the end.
    const ease = on && !entering
    const setEase = layerEase.current !== ease
    layerEase.current = ease
    for (const v of tags) {
      const li = liRefs.current[v.i]
      const btn = tagRefs.current[v.i]
      if (!li || !btn) continue
      li.style.transform = tagTransform(v, cfg)
      li.style.zIndex = v.hovered ? "3000" : String(Math.round((v.p.z + 1) * 400))
      li.style.visibility = v.band === "hidden" ? "hidden" : "visible"
      li.style.pointerEvents = v.focusable ? "auto" : "none"
      if (styleCache.current[v.i] !== v.full) {
        styleCache.current[v.i] = v.full
        li.dataset.tagStyle = v.full ? "full" : "back"
      }
      const layer = layerRefs.current[v.i]
      if (layer) {
        if (setEase) layer.style.transition = ease ? LAYER_EASE : "none"
        layer.style.opacity = v.opacity.toFixed(2)
        layer.style.boxShadow = tagShadow(v)
        if (midCache.current[v.i] !== v.mid) {
          midCache.current[v.i] = v.mid
          layer.toggleAttribute("data-mid", v.mid)
        }
      }
      const dim = v.opacity < 1 || v.mid
      if (dimCache.current[v.i] !== dim) {
        dimCache.current[v.i] = dim
        btn.toggleAttribute("data-dim", dim)
      }
      btn.style.transform = v.hovered ? "scale(1.08)" : "scale(1)"
      if (focusCache.current[v.i] !== v.focusable) {
        focusCache.current[v.i] = v.focusable
        btn.tabIndex = v.focusable ? 0 : -1
      }
      const isHidden = v.band === "hidden"
      if (hiddenCache.current[v.i] !== isHidden) {
        hiddenCache.current[v.i] = isHidden
        if (isHidden) btn.setAttribute("aria-hidden", "true")
        else btn.removeAttribute("aria-hidden")
      }
    }
    const rs = ringStyles(vm, cfg)
    for (let i = 0; i < rs.length; i++) {
      const el = ringRefs.current[i]
      const st = rs[i]!
      if (!el) continue
      el.style.width = st.width
      el.style.height = st.height
      el.style.transform = st.transform
    }
    if (underRef.current) underRef.current.style.width = sm.under ? "100%" : "0%"
    if (dotRef.current) {
      const pulse = on ? ((sm.t === 99 ? 0 : sm.t) % 1.8) / 1.8 : 0
      dotRef.current.style.boxShadow = on ? `0 0 0 ${(pulse * 6).toFixed(1)}px color-mix(in oklch, var(--ink) ${((1 - pulse) * 35).toFixed(0)}%, transparent)` : "none"
    }
  }, [skills, cfg])

  // Measure the box width (yield only) — a ref, so it never triggers a render
  // or shifts the layout. Repaint on resize for the motion-off path.
  useIsoLayout(() => {
    const el = boxRef.current
    if (!el) return
    const upd = () => {
      boxPx.current = el.clientWidth || cfg.boxW
      if (!motionRef.current) paint()
    }
    upd()
    const ro = new ResizeObserver(upd)
    ro.observe(el)
    return () => ro.disconnect()
  }, [known, mode, cfg.boxW, paint])

  React.useEffect(() => {
    const sm = sim.current
    sm.m = m0
    sm.wx = 0
    sm.wy = 0
    sm.tx = 0
    sm.ty = 0
    sm.hover = -1
    sm.leg = null
    sm.t = 99
    sm.under = true
    focusCache.current = []
    hiddenCache.current = []
    styleCache.current = []
    midCache.current = []
    layerEase.current = null
    dimCache.current = []
    setHover(-1)
    setLeg(null)
    paint()
  }, [m0, motionOn, paint])

  useIsoLayout(() => {
    measure()
    paint()
  })

  React.useEffect(() => {
    if (typeof document === "undefined" || !("fonts" in document)) return
    let cancelled = false
    void document.fonts.ready.then(() => {
      if (cancelled) return
      measure()
      paint()
    })
    return () => {
      cancelled = true
    }
  }, [measure, paint])

  React.useEffect(() => {
    // The loop (and the entrance) start only once the live globe is mounted.
    if (!motionOn || !known) return
    const section = sectionRef.current
    let onScreen = true
    let io: IntersectionObserver | null = null
    if (section) {
      io = new IntersectionObserver(([e]) => (onScreen = !!e?.isIntersecting), { threshold: 0 })
      io.observe(section)
    }
    let raf = 0
    let last = 0
    const tick = (now: number) => {
      const sm = sim.current
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
      last = now
      sm.now = now
      sm.fc += 1
      const active = onScreen && (typeof document === "undefined" || !document.hidden)
      if (sm.fc % 15 === 1 && sm.t >= entranceEnd(skills.length)) measure()
      if (active) {
        sm.t += dt
        if (!sm.under && sm.t > 1.9) sm.under = true
        if (sm.leg) {
          sm.m = steer(sm.m, categoryCentroid(cfg.pts, skills, sm.leg), 0.09)
          sm.wx = 0
          sm.wy = 0
        } else if (!sm.drag && sm.hover < 0) {
          if (now - sm.rel > 2000) {
            sm.wy += (0.0014 - sm.wy) * 0.03
            sm.wx += (0 - sm.wx) * 0.05
          } else {
            sm.wx *= 0.95
            sm.wy *= 0.95
          }
          sm.m = multiply(rotX(sm.wx), multiply(rotY(sm.wy), sm.m))
        }
        sm.tx += (sm.py * -0.16 - sm.tx) * 0.08
        sm.ty += (sm.px * 0.16 - sm.ty) * 0.08
        paint()
      }
      raf = requestAnimationFrame(tick)
    }
    // Start at the first idle moment after hydration (TBT): the entrance begins
    // with the loop. The prerendered underline is hidden instantly — no animated
    // un-draw — and draws again once the tags have settled.
    const cancelStart = onIdle(() => {
      const sm = sim.current
      sm.t = 0
      sm.under = false
      const u = underRef.current
      if (u) {
        const tr = u.style.transition
        u.style.transition = "none"
        u.style.width = "0%"
        void u.offsetWidth
        u.style.transition = tr
      }
      raf = requestAnimationFrame(tick)
    }, 1000)
    return () => {
      cancelStart()
      cancelAnimationFrame(raf)
      io?.disconnect()
    }
  }, [motionOn, known, cfg.pts, skills, cfg, measure, paint])

  // ---- Interaction ----
  const markUsed = () => {
    if (!sim.current.used) {
      sim.current.used = true
      setUsed(true)
    }
  }
  const setHoverIdx = (i: number) => {
    sim.current.hover = i
    setHover(i)
  }
  const setLegCat = (c: HeroSkillCategory | null) => {
    sim.current.leg = c
    setLeg(c)
  }

  const onDown = (e: React.PointerEvent) => {
    const sm = sim.current
    sm.drag = true
    markUsed()
    sm.lx = e.clientX
    sm.ly = e.clientY
    setHoverIdx(-1)
    // A press that starts on a tag isn't captured: with the pointer captured,
    // the tap's click would go to the globe box and never reach the tag (so a
    // touch could never select one, T-074). Dragging from a tag still turns
    // the globe while the pointer stays over the box.
    if ((e.target as Element | null)?.closest?.("li[data-tag-style] button")) return
    try {
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
    if (!motionRef.current) paint()
  }
  const onMove = (e: React.PointerEvent) => {
    const sm = sim.current
    const b = e.currentTarget.getBoundingClientRect()
    const k = b.width / cfg.boxW
    if (sm.drag) {
      const dx = (e.clientX - sm.lx) / k
      const dy = (e.clientY - sm.ly) / k
      sm.lx = e.clientX
      sm.ly = e.clientY
      sm.wy = dx / cfg.r
      sm.wx = -dy / cfg.r
      sm.m = multiply(rotX(sm.wx), multiply(rotY(sm.wy), sm.m))
      if (!motionRef.current) paint()
    } else if (!cfg.mobile && motionRef.current) {
      sm.px = (e.clientX - b.left) / b.width - 0.5
      sm.py = (e.clientY - b.top) / b.height - 0.5
    }
  }
  const endDrag = () => {
    const sm = sim.current
    if (sm.drag) {
      sm.drag = false
      sm.rel = sm.now
      if (!motionRef.current) {
        sm.wx = 0
        sm.wy = 0
      }
    }
  }
  const onLeave = () => {
    endDrag()
    sim.current.px = 0
    sim.current.py = 0
  }
  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = 0.12
    let dx = 0
    let dy = 0
    if (e.key === "ArrowLeft") dy = -step
    else if (e.key === "ArrowRight") dy = step
    else if (e.key === "ArrowUp") dx = -step
    else if (e.key === "ArrowDown") dx = step
    else return
    e.preventDefault()
    const sm = sim.current
    markUsed()
    sm.m = multiply(rotX(dx), multiply(rotY(dy), sm.m))
    sm.rel = sm.now
    if (!motionRef.current) paint()
  }

  const enterTag = (i: number) => {
    if (!sim.current.drag) {
      markUsed()
      setHoverIdx(i)
    }
  }
  const leaveTag = (i: number) => {
    if (sim.current.hover === i) setHoverIdx(-1)
  }
  // On touch, a blur doesn't clear the tag: tapping the caption's link moves
  // focus first and would otherwise remove the link before it's followed.
  const blurTag = (i: number) => {
    if (!touched) leaveTag(i)
  }
  // Whether the tag was already active when this press began: a tap focuses
  // the tag (selecting it) before its click, so the click must not read that
  // as "already on" and toggle it straight off (phone). Keyboard clicks have
  // no press and use the current state.
  const pressRef = React.useRef<{ i: number; was: boolean } | null>(null)
  const pressTag = (i: number, e: React.PointerEvent) => {
    setTouched(e.pointerType === "touch")
    pressRef.current = { i, was: sim.current.hover === i }
  }
  const clickTag = (i: number) => {
    markUsed()
    const was = pressRef.current?.i === i ? pressRef.current.was : sim.current.hover === i
    pressRef.current = null
    setHoverIdx(was && cfg.mobile ? -1 : i)
  }
  const enterLeg = (c: HeroSkillCategory) => {
    markUsed()
    setLegCat(c)
    if (!motionRef.current) {
      for (let k = 0; k < 60; k++) sim.current.m = steer(sim.current.m, categoryCentroid(cfg.pts, skills, c), 0.3)
      paint()
    }
  }
  const leaveLeg = (c: HeroSkillCategory) => {
    if (sim.current.leg === c) {
      sim.current.rel = sim.current.now
      setLegCat(null)
    }
  }

  // Dev-only acceptance check 1 (window.__globeCheck). __QA__ only.
  React.useEffect(() => {
    if (!__QA__) return
    const w = window as unknown as { __globeCheck?: (yaw?: number, pitch?: number) => unknown }
    w.__globeCheck = (yawSteps = 120, pitchSteps = 7) => {
      const k = (boxPx.current || cfg.boxW) / cfg.boxW
      const samples: { yaw: number; pitch: number; overlapPx: number; a: string; b: string }[] = []
      for (let yi = 0; yi < yawSteps; yi++) {
        for (let pi = 0; pi < pitchSteps; pi++) {
          const yaw = (yi / yawSteps) * Math.PI * 2
          const pitch = (pi / Math.max(1, pitchSteps - 1) - 0.5) * 1.4
          const mk = multiply(rotX(pitch), multiply(rotY(yaw), m0))
          const bs: TagBox[] = []
          skills.forEach((sk, i) => {
            const mm = meas.current[i]
            if (!mm) return
            const p = project(cfg.pts[i]!, mk, { cx: cfg.cx, cy: cfg.cy, r: cfg.r })
            const sc = scaleOf(sk.tier, p.z)
            const sh = p.z > 0.4 ? 6 : 2
            const x = p.x * k
            const y = p.y * k
            bs.push({ index: i, z: p.z, left: x - (mm[0] * sc) / 2, right: x + (mm[0] * sc) / 2 + sh, top: y - (mm[1] * sc) / 2, bottom: y + (mm[1] * sc) / 2 + sh })
          })
          const yd = yieldedTags(bs)
          const kept = bs.filter((b) => b.z > -0.1 && !yd.has(b.index))
          let worst = 0
          let wa = ""
          let wb = ""
          for (let a = 0; a < kept.length; a++) {
            for (let b = a + 1; b < kept.length; b++) {
              const ka = kept[a]!
              const kb = kept[b]!
              const ox = Math.min(ka.right, kb.right) - Math.max(ka.left, kb.left)
              const oy = Math.min(ka.bottom, kb.bottom) - Math.max(ka.top, kb.top)
              const pen = ox > 0 && oy > 0 ? Math.min(ox, oy) : 0
              if (pen > worst) {
                worst = pen
                wa = skills[ka.index]!.label
                wb = skills[kb.index]!.label
              }
            }
          }
          samples.push({ yaw: +(yaw * 57.2958).toFixed(0), pitch: +(pitch * 57.2958).toFixed(0), overlapPx: +worst.toFixed(1), a: wa, b: wb })
        }
      }
      samples.sort((x, y) => y.overlapPx - x.overlapPx)
      const max = samples[0]
      const summary = { mode, tags: skills.length, rotationsSampled: samples.length, maxOverlapPx: max?.overlapPx ?? 0, worstPair: max && max.overlapPx > 0 ? `${max.a} / ${max.b}` : "none", top: samples.slice(0, 8) }
      // eslint-disable-next-line no-console
      console.log("[globeCheck]", summary.mode, "max overlap", summary.maxOverlapPx + "px", summary.worstPair)
      // eslint-disable-next-line no-console
      console.table(summary.top)
      return summary
    }
    // Dev-only (T-051): paint one settled orientation through the real paint()
    // — yaw and pitch in radians from the starting matrix — so a check can read
    // the tags' boxes from the DOM. Stops the entrance; reload to restore.
    const f = window as unknown as { __globeFrame?: (yaw: number, pitch?: number) => void }
    f.__globeFrame = (yaw, pitch = 0) => {
      const sm = sim.current
      sm.m = multiply(rotX(pitch), multiply(rotY(yaw), m0))
      sm.wx = 0
      sm.wy = 0
      sm.tx = 0
      sm.ty = 0
      sm.hover = -1
      sm.leg = null
      sm.t = 99
      paint()
    }
    // Dev-only (T-051): the tags the measured yield demotes in the resting
    // start frame (the one the prerender shows) at this width — what
    // heroStaticYield.json must cover. Changes nothing on screen.
    const y = window as unknown as { __globeStaticYield?: () => { mode: Mode; labels: string[] } }
    y.__globeStaticYield = () => {
      const sm: Sim = { ...sim.current, m: m0, wx: 0, wy: 0, tx: 0, ty: 0, hover: -1, leg: null, t: 99 }
      const { tags } = resolveFrame(sm, boxPx.current, meas.current, skills, cfg)
      const labels = tags.filter((v) => (v.band === "front" || v.band === "middle") && !v.full).map((v) => skills[v.i]!.label)
      return { mode, labels: labels.sort() }
    }
    return () => {
      delete w.__globeCheck
      delete f.__globeFrame
      delete y.__globeStaticYield
    }
  }, [cfg, skills, m0, mode, paint])

  // Initial (and SSR) frame. Positions are in % of the box, so this matches the
  // hydrated client exactly — no layout shift.
  const initial = resolveFrame(sim.current, boxPx.current, meas.current, skills, cfg)
  const initialRings = ringStyles(initial.vm, cfg)
  const hoverCat = hover >= 0 ? skills[hover]!.category : leg
  // T-074 (D50): the active tag's skill highlights the Work cards and index
  // rows that used it (data attributes + CSS in app.css; runs on change only).
  const activeSkill = hover >= 0 ? skills[hover]!.label : null
  const skillCount = activeSkill ? workIndex.filter((r) => "skills" in r && (r.skills as readonly string[]).includes(activeSkill)).length : 0
  React.useEffect(() => {
    const root = document.documentElement
    const marked = document.querySelectorAll<HTMLElement>("[data-skills]")
    if (!activeSkill) {
      delete root.dataset.skill
      marked.forEach((el) => el.removeAttribute("data-skill-hit"))
      return
    }
    root.dataset.skill = activeSkill
    marked.forEach((el) => el.toggleAttribute("data-skill-hit", (el.dataset.skills ?? "").split("|").includes(activeSkill)))
    return () => {
      delete root.dataset.skill
      marked.forEach((el) => el.removeAttribute("data-skill-hit"))
    }
  }, [activeSkill])
  const captionMain = activeSkill ? `${activeSkill} · ${skillCount === 0 ? "no project listed" : `${skillCount} ${skillCount === 1 ? "project" : "projects"}`}` : cfg.caption

  // Prerender / hydration render: a static resting frame for every layout.
  const statics = React.useMemo(() => {
    if (known) return null
    const out = {} as Record<Mode, { skills: readonly HeroSkill[]; frame: ReturnType<typeof resolveFrame>; rings: RingStyle[] }>
    for (const gm of MODE_ORDER) {
      const c = MODES[gm]
      const sk = c.count === 26 ? heroSkills : heroSkills.slice(0, 12)
      const sm: Sim = { m: initialMatrix(c.pts, sk), wx: 0, wy: 0, drag: false, lx: 0, ly: 0, rel: -9999, t: 99, under: true, px: 0, py: 0, tx: 0, ty: 0, now: 0, fc: 0, hover: -1, leg: null, used: false }
      // The prerender can't measure, so it takes the yield measured across the
      // layout's width range (app/content/heroStaticYield.json, npm run globe:yield).
      const fixed = new Set(staticYield.yield[gm].map((label) => sk.findIndex((s) => s.label === label)).filter((i) => i >= 0))
      const frame = resolveFrame(sm, 0, [], sk, c, fixed)
      out[gm] = { skills: sk, frame, rings: ringStyles(frame.vm, c) }
    }
    return out
  }, [known])

  // One globe: box, wire, tags, caption. `live` is the hydrated globe for the
  // current width — refs, handlers and the per-frame paint attach to it. Before
  // hydration all three render static and GLOBE_GATE shows one; afterwards only
  // the live one stays, under the same key, so React keeps its DOM (no shift).
  // The globe fills its half on laptop (1fr track) and the 470px track on
  // tablet; only phone is capped to the ported design width. aspect-ratio keeps
  // the circle circular.
  const renderGlobe = (gm: Mode, live: boolean) => {
    const c = MODES[gm]
    const st = live ? null : statics![gm]
    const sk = st ? st.skills : skills
    const frame = st ? st.frame : initial
    const rings = st ? st.rings : initialRings
    return (
      <div key={gm} className={cn("w-full flex-col items-center v2-two:items-end", live ? "flex" : GLOBE_GATE[gm])}>
        <div
          ref={live ? boxRef : undefined}
          onPointerDown={live ? onDown : undefined}
          onPointerMove={live ? onMove : undefined}
          onPointerUp={live ? endDrag : undefined}
          onPointerLeave={live ? onLeave : undefined}
          onKeyDown={live ? onKeyDown : undefined}
          className="@container relative w-full cursor-grab touch-pan-y bg-globe-dots select-none"
          style={{ maxWidth: gm === "phone" ? `${c.boxW}px` : undefined, aspectRatio: `${c.boxW} / ${c.boxH}`, backgroundSize: "var(--background-size-globe-dots)" }}
        >
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            {rings.map((rs, i) => (
              <div
                key={i}
                ref={
                  live
                    ? (el) => {
                        ringRefs.current[i] = el
                      }
                    : undefined
                }
                className="absolute rounded-ellipse border border-globe-wire"
                style={rs}
              />
            ))}
          </div>

          <ul aria-label="Skills" className="m-0 size-full list-none p-0">
            {sk.map((skill, i) => {
              const v = frame.tags[i]!
              return (
                <li
                  key={skill.label}
                  ref={
                    live
                      ? (el) => {
                          liRefs.current[i] = el
                        }
                      : undefined
                  }
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    transform: tagTransform(v, c),
                    zIndex: v.hovered ? 3000 : Math.round((v.p.z + 1) * 400),
                    visibility: v.band === "hidden" ? "hidden" : "visible",
                    pointerEvents: v.focusable ? "auto" : "none",
                  }}
                  data-tag-style={v.full ? "full" : "back"}
                >
                  <button
                    type="button"
                    ref={
                      live
                        ? (el) => {
                            tagRefs.current[i] = el
                          }
                        : undefined
                    }
                    tabIndex={v.focusable ? 0 : -1}
                    aria-hidden={v.band === "hidden" ? true : undefined}
                    data-dim={v.opacity < 1 || v.mid ? "" : undefined}
                    onMouseEnter={live ? () => enterTag(i) : undefined}
                    onMouseLeave={live ? () => leaveTag(i) : undefined}
                    onFocus={live ? () => enterTag(i) : undefined}
                    onBlur={live ? () => blurTag(i) : undefined}
                    onPointerDown={live ? (e) => pressTag(i, e) : undefined}
                    onClick={live ? () => clickTag(i) : undefined}
                    className={cn("relative cursor-pointer font-mono whitespace-nowrap text-ink focus-visible:focus-ring data-dim:text-globe-tag-dim", tagWeightClass(skill.tier), tagTextClass(gm, skill.tier))}
                    style={{ padding: PAD[gm][skill.tier], transform: v.hovered ? "scale(1.08)" : "scale(1)", transition: motionOn ? "transform 200ms cubic-bezier(0.2,0.8,0.2,1), color 220ms linear" : "none" }}
                  >
                    {/* Depth fades the fill, border and shadow only; the label
                        keeps AA contrast (ink, or globe-tag-dim when dimmed). */}
                    <span
                      aria-hidden="true"
                      ref={
                        live
                          ? (el) => {
                              layerRefs.current[i] = el
                            }
                          : undefined
                      }
                      data-mid={v.mid ? "" : undefined}
                      className={cn("absolute inset-0 border border-ink data-mid:border-globe-mid-ink", CATEGORY_FILL[skill.category], CATEGORY_MID[skill.category])}
                      style={{ opacity: v.opacity.toFixed(2), boxShadow: tagShadow(v), transition: motionOn ? LAYER_EASE : "none" }}
                    />
                    <span className="relative">{skill.label}</span>
                  </button>
                </li>
              )
            })}
          </ul>
          {/* Silhouette circle: its own element at a fixed share of the box. */}
          <div aria-hidden="true" className="pointer-events-none absolute rounded-ellipse border border-globe-wire-edge" style={{ left: pct(c.cx - c.r, c.boxW), top: pct(c.cy - c.r, c.boxH), width: pct(2 * c.r, c.boxW), height: pct(2 * c.r, c.boxH) }} />
        </div>
        {/* Caption (polite live region). T-074: a tag's "React · 6 projects" (and,
            after a tap, its link) is an overlay mounted per skill: a new element,
            so swapping captions moves nothing (hover isn't input, so a resized
            caption would count as a layout shift). The default line keeps its
            place, faded out and hidden from screen readers meanwhile. */}
        <p aria-live="polite" className="relative mt-6 font-mono text-micro uppercase text-caption">
          <span aria-hidden={live && activeSkill ? true : undefined} style={{ opacity: live && activeSkill ? 0 : 1 }}>
            <span style={{ fontWeight: 700 }}>{live ? cfg.caption : c.caption}</span>
            <span style={{ opacity: live && used ? 0 : 1, transition: motionOn ? "opacity 400ms linear" : "none" }}> · drag to spin</span>
          </span>
          {live && activeSkill && (
            <span
              key={`${activeSkill}-${touched}`}
              className="absolute top-0 left-1/2 -translate-x-1/2 whitespace-nowrap v2-two:right-0 v2-two:left-auto v2-two:translate-x-0"
            >
              <span style={{ fontWeight: 500 }}>{captionMain}</span>
              {touched && skillCount > 0 && (
                // Touch: the projects as a link (/work reads ?skill= into its filters).
                <>
                  {" · "}
                  <a href={`/work/?skill=${encodeURIComponent(activeSkill)}`} className="inline-flex min-h-6 items-center">
                    <span className="ld">
                      See {skillCount} {skillCount === 1 ? "project" : "projects"}
                    </span>
                    &nbsp;<span aria-hidden="true">→</span>
                  </a>
                </>
              )}
            </span>
          )}
        </p>
      </div>
    )
  }

  return (
    <section ref={sectionRef} id="hero" aria-labelledby="hero-v2-title" className="flex flex-col px-gutter lg:min-h-hero">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pt-3 lg:pt-2">
        <ul aria-label="Skill categories" className="flex flex-wrap items-center gap-x-5 gap-y-1">
          {MODES.laptop.categories.map((c) => {
            const on = !hoverCat || hoverCat === c
            return (
              <li key={c} className={LEGEND_GATE[c]}>
                <button
                  type="button"
                  onMouseEnter={() => enterLeg(c)}
                  onMouseLeave={() => leaveLeg(c)}
                  onFocus={() => enterLeg(c)}
                  onBlur={() => leaveLeg(c)}
                  className="inline-flex min-h-8 items-center gap-2 border-0 bg-transparent font-mono text-micro uppercase text-ink focus-visible:focus-ring"
                  style={{ opacity: on ? 1 : 0.35, borderBottom: hoverCat === c ? "2px solid var(--ink)" : "2px solid transparent", transition: motionOn ? "opacity 200ms linear" : "none" }}
                >
                  <span aria-hidden="true" className={cn("inline-block size-3 border border-ink", CATEGORY_FILL[c])} />
                  {CATEGORY_LABEL[c]}
                </button>
              </li>
            )
          })}
        </ul>
        <span className="inline-flex min-h-8 items-center gap-2 rounded-pill border border-ink px-3 font-mono text-micro uppercase whitespace-nowrap">
          <span ref={dotRef} aria-hidden="true" className="inline-block size-2.5 rounded-full border border-ink swatch-lime" />
          <span className="v2-lap:hidden">{MODES.tablet.pill}</span>
          <span className="hidden v2-lap:inline">{MODES.laptop.pill}</span>
        </span>
      </div>

      <div
        className="flex flex-1 flex-col gap-y-8 py-8 lg:py-0 v2-two:grid v2-two:grid-cols-hero-v2-tablet v2-two:items-center v2-two:gap-x-8 v2-lap:grid-cols-2 v2-lap:gap-x-12"
      >
        <div className="flex flex-col gap-6.5">
          <h1 id="hero-v2-title" className="font-sans font-semibold text-hero-v2 xl:text-hero-v2-lg">
            {/* D53: the words as text (read once), then the rotating word (CSS-drawn,
                aria-hidden), its underline in the word's swatch. */}
            <span className="sr-only">{hero.headline.label}</span>
            <RotatingWord words={hero.headline.words}>
              {(swatch) => (
                <span
                  key={motionOn ? "draw" : "static"}
                  ref={underRef}
                  aria-hidden="true"
                  data-hero-underline=""
                  className={cn("absolute inset-x-0", swatch)}
                  style={{ bottom: "0.04em", height: "0.14em", width: sim.current.under ? "100%" : "0%", transition: motionOn ? "width 600ms cubic-bezier(0.2,0.8,0.2,1)" : "none" }}
                />
              )}
            </RotatingWord>
            {/* Real spaces before the breaks, so the text reads "Front-end
                development, done properly." (T-050); not drawn at a line end. */}{" "}
            <br />
            development,{" "}
            <br />
            done <em className="font-display font-normal" style={{ fontSize: "1.2em", letterSpacing: "-0.02em" }}>properly</em>.
          </h1>
          <div className="flex flex-col gap-2.5">
            <p className="max-w-lg text-body text-pretty lg:text-lg">{hero.subline}</p>
            <p className="font-mono text-label text-caption">
              {hero.proof.lead}{" "}
              <a href={hero.proof.href} className="inline-flex min-h-6 items-center">
                <span className="ld">
                  {workIndex.length} {hero.proof.projects}
                </span>
              </a>
            </p>
          </div>
          <div className="flex flex-col gap-3 v2-two:flex-row v2-two:items-center v2-two:gap-6.5">
            <Button asChild size="lg" className="w-full v2-two:w-auto">
              <a href={hero.ctaPrimary.href}>
                {hero.ctaPrimary.label} <span aria-hidden="true">→</span>
              </a>
            </Button>
            <Button asChild variant="link" className="w-full justify-center v2-two:w-auto">
              <a href={hero.ctaSecondary.href}>
                {hero.ctaSecondary.label} <span aria-hidden="true">→</span>
              </a>
            </Button>
          </div>
          {/* T-073: four numbers, each a link to its evidence. */}
          <ul aria-label={hero.strip.label} className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-rule pt-4 sm:grid-cols-4">
            {[
              hero.strip.years,
              { value: String(workIndex.length), ...hero.strip.projects },
              { value: String(disciplines.length), ...hero.strip.disciplines },
              hero.strip.result,
            ].map((s) => (
              <li key={s.href}>
                <a href={s.href} className="flex min-h-11 flex-col gap-0.5">
                  <span className="font-display text-subtitle">
                    <StatValue text={s.value} />
                  </span>
                  <span className="ld self-start font-mono text-micro text-caption uppercase">{s.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col">
          {known ? renderGlobe(mode, true) : MODE_ORDER.map((gm) => renderGlobe(gm, false))}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-globe-divider py-3 font-mono text-micro uppercase text-caption">
        <span>Lahore, Pakistan · UTC+5</span>
        <span aria-hidden="true">Scroll ↓</span>
      </div>
    </section>
  )
}
