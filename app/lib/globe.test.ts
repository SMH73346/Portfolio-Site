import { describe, expect, it } from "vitest"

import { bandOf, scaleOf, yieldedTags, type TagBox } from "./globe"

describe("bandOf — spec thresholds (front > 0.4, middle > -0.1, back > -0.45)", () => {
  it("0.4 boundary: just above is front; 0.4 and just below are middle", () => {
    expect(bandOf(0.41)).toBe("front")
    expect(bandOf(0.4)).toBe("middle") // not strictly > 0.4
    expect(bandOf(0.39)).toBe("middle")
  })
  it("-0.1 boundary: just above is middle; -0.1 and just below are back", () => {
    expect(bandOf(-0.09)).toBe("middle")
    expect(bandOf(-0.1)).toBe("back")
    expect(bandOf(-0.11)).toBe("back")
  })
  it("-0.45 boundary: just above is back; -0.45 and below are hidden", () => {
    expect(bandOf(-0.44)).toBe("back")
    expect(bandOf(-0.45)).toBe("hidden")
    expect(bandOf(-0.46)).toBe("hidden")
  })
  it("extremes", () => {
    expect(bandOf(1)).toBe("front")
    expect(bandOf(-1)).toBe("hidden")
  })
})

describe("scaleOf — depth scaling by tier", () => {
  it("tier 3 scales 0.96 (back) → 1.0 (front)", () => {
    expect(scaleOf(3, -1)).toBeCloseTo(0.96)
    expect(scaleOf(3, 0)).toBeCloseTo(0.98)
    expect(scaleOf(3, 1)).toBeCloseTo(1.0)
  })
  it("tiers 1 and 2 scale 0.84 (back) → 1.0 (front)", () => {
    expect(scaleOf(1, -1)).toBeCloseTo(0.84)
    expect(scaleOf(2, -1)).toBeCloseTo(0.84)
    expect(scaleOf(1, 0)).toBeCloseTo(0.92)
    expect(scaleOf(1, 1)).toBeCloseTo(1.0)
    expect(scaleOf(2, 1)).toBeCloseTo(1.0)
  })
})

describe("yieldedTags — nearest-first overlap resolution", () => {
  const box = (index: number, z: number, left: number, top: number, w = 40, h = 20): TagBox => ({
    index,
    z,
    left,
    right: left + w,
    top,
    bottom: top + h,
  })

  it("a clear overlap demotes the farther tag and keeps the nearer one", () => {
    const near = box(0, 0.6, 100, 100)
    const far = box(1, 0.2, 110, 105) // overlaps `near`, lower z
    const y = yieldedTags([near, far])
    expect(y.has(1)).toBe(true)
    expect(y.has(0)).toBe(false)
  })

  it("the hovered/focused tag never yields — the other yields to it instead", () => {
    const near = box(0, 0.6, 100, 100)
    const far = box(1, 0.2, 110, 105)
    const y = yieldedTags([near, far], 1) // hover the farther tag
    expect(y.has(1)).toBe(false) // hovered never yields, even though it's farther
    expect(y.has(0)).toBe(true) // so the nearer tag yields to it
  })

  it("no demotion when boxes don't touch", () => {
    const a = box(0, 0.6, 0, 0)
    const b = box(1, 0.2, 500, 500)
    expect(yieldedTags([a, b]).size).toBe(0)
  })

  it("back/hidden tags (z ≤ -0.1) don't take part — same spot, no yield", () => {
    const front = box(0, 0.6, 100, 100)
    const back = box(1, -0.2, 100, 100) // identical box, but back band
    expect(yieldedTags([front, back]).size).toBe(0)
  })
})
