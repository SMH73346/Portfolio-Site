// The site's one 3D moment (D56, T-080): the case-study covers on the home
// page and /work. Loaded lazily by `useCover3d` (main bundle), never during
// prerender or the first paint.
//
// One fixed, input-free canvas. A cover's WebGL copy (its own <img>, already
// loaded, as the texture: no extra download) is drawn exactly over its HTML
// slot while it moves; the HTML image is hidden only for that time:
//   settle: the cover arrives tilted with its corner lifted and lies flat
//           (700 ms, ease-out), once per cover per page load;
//   tilt:   on desktop, it leans up to 4° toward the pointer and lies flat
//           again when the pointer leaves.
// When nothing moves, the canvas is cleared and no frame is drawn. The plane
// ends exactly flat over the slot (1 CSS px = 1 world unit on z = 0, the
// texture's own colours, shading 1 when flat), so the handback is seamless.
import { CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, NoToneMapping, PerspectiveCamera, PlaneGeometry, SRGBColorSpace, Scene, type Texture, WebGLRenderer } from "three"

const FOV = 35
const SETTLE_MS = 700
/** Max lean toward the pointer (radians, ≈ 4°). */
const TILT = 0.07
/** Settle start pose: corner lift and bow (px), distance toward the viewer (px), turn (radians). */
const START = { lift: 50, bow: 6, z: 120, rx: -0.16, ry: 0.2, rz: 0.025 }
const SEG_X = 32
const SEG_Y = 24

type Item = {
  slot: HTMLElement
  group: Group
  geo: PlaneGeometry
  tex: Texture
  shadow: Mesh<PlaneGeometry, MeshBasicMaterial>
  mode: "idle" | "settle" | "tilt"
  t0: number
  tilt: { x: number; y: number; tx: number; ty: number; leaving: boolean }
}

export type Cover3d = {
  /** Start a cover's settle; false when it can't (image not loaded, already moving). */
  settle(slot: HTMLElement): boolean
  /** Lean a cover toward a pointer at (nx, ny) in [-1, 1] across the slot. */
  tilt(slot: HTMLElement, nx: number, ny: number): void
  /** The pointer left: ease back to flat, then hand back to HTML. */
  untilt(slot: HTMLElement): void
  /** Stop these covers now (motion turned off, the list unmounted): HTML shows. */
  release(slots: HTMLElement[]): void
  /**
   * Get a cover ready ahead of its settle: its texture drawn and uploaded and,
   * the first time, the shader compiled, so the first moving frame is cheap.
   * Call one cover per idle moment (each is one short task). False when its
   * image isn't loaded yet (it is then prepared on demand).
   */
  prepare(slot: HTMLElement): boolean
  /** QA (`window.__cover3d` in QA builds): frames drawn, settles run, last frame time. */
  stats: { frames: number; settles: number; lastFrameAt: number }
}

/** A CSS colour (tokens are OKLCH) as sRGB, via a 1-pixel 2D canvas. */
function cssColor(value: string): Color {
  const c = document.createElement("canvas")
  c.width = c.height = 1
  const ctx = c.getContext("2d")!
  ctx.fillStyle = value
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
  return new Color().setRGB(r! / 255, g! / 255, b! / 255, SRGBColorSpace)
}

let instance: Cover3d | null | undefined

/**
 * The shared instance, created on first use with the WebGL2 context the
 * caller already made (its availability check, kept rather than thrown away:
 * making a context is the costliest step); null when WebGL can't start.
 */
export function getCover3d(canvas: HTMLCanvasElement, context: WebGL2RenderingContext): Cover3d | null {
  if (instance === undefined) instance = create(canvas, context)
  return instance
}

function create(canvas: HTMLCanvasElement, context: WebGL2RenderingContext): Cover3d | null {
  let renderer: WebGLRenderer
  try {
    renderer = new WebGLRenderer({ canvas, context })
  } catch {
    return null
  }
  canvas.className = "cover-3d-canvas"
  canvas.setAttribute("aria-hidden", "true")
  document.body.append(canvas)
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = NoToneMapping
  renderer.setClearColor(0x000000, 0)

  const scene = new Scene()
  const camera = new PerspectiveCamera(FOV, 1, 1, 10000)
  let W = 0
  let H = 0
  const resize = () => {
    W = document.documentElement.clientWidth
    H = window.innerHeight
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(W, H)
    camera.aspect = W / H
    camera.position.z = H / 2 / Math.tan((FOV * Math.PI) / 360)
    camera.far = camera.position.z * 4
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener("resize", () => {
    resize()
    kick()
  })

  const shade = cssColor(getComputedStyle(document.documentElement).getPropertyValue("--paper-shade").trim() || "#e2dfd4")
  const anisotropy = renderer.capabilities.getMaxAnisotropy()
  const items = new Map<HTMLElement, Item>()
  const stats = { frames: 0, settles: 0, lastFrameAt: 0 }
  let running = false

  function make(slot: HTMLElement): Item | null {
    const img = slot.querySelector("img")
    if (!img || !img.complete || !img.naturalWidth) return null
    // The decoded file at its own size: three sizes an <img> texture by the
    // element's width / height attributes (the layout size), not the file the
    // browser picked from srcset, and the upload then fails (a black plane).
    const pic = document.createElement("canvas")
    pic.width = img.naturalWidth
    pic.height = img.naturalHeight
    pic.getContext("2d")!.drawImage(img, 0, 0)
    const tex = new CanvasTexture(pic)
    tex.colorSpace = SRGBColorSpace
    tex.anisotropy = anisotropy
    tex.needsUpdate = true
    const geo = new PlaneGeometry(1, 1, SEG_X, SEG_Y)
    geo.setAttribute("color", geo.attributes.position!.clone())
    const mesh = new Mesh(geo, new MeshBasicMaterial({ map: tex, vertexColors: true }))
    const shadow = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ color: shade, transparent: true, opacity: 0 }))
    shadow.position.z = -1
    const group = new Group()
    group.add(shadow, mesh)
    group.visible = false
    scene.add(group)
    const it: Item = { slot, group, geo, tex, shadow, mode: "idle", t0: 0, tilt: { x: 0, y: 0, tx: 0, ty: 0, leaving: false } }
    bend(it, 0, 0) // flat, full brightness (the lean only turns the sheet)
    return it
  }

  function get(slot: HTMLElement): Item | null {
    return items.get(slot) ?? (() => {
      const it = make(slot)
      if (it) items.set(slot, it)
      return it
    })()
  }

  /** Bend the sheet: `lift` px at the bottom-right corner, `bow` px along it; light falls off with the bend. */
  function bend(it: Item, lift: number, bow: number) {
    const pos = it.geo.attributes.position!
    const col = it.geo.attributes.color!
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) + 0.5
      const v = 0.5 - pos.getY(i)
      const corner = Math.pow(Math.max(0, u - 0.55) / 0.45, 2) * Math.pow(Math.max(0, v - 0.45) / 0.55, 2)
      const z = corner * lift + Math.sin(u * Math.PI) * bow
      pos.setZ(i, z)
      const s = 1 - 0.0025 * Math.min(z, 60) // up to 15% darker where it lifts; exactly 1 when flat
      col.setXYZ(i, s, s, s)
    }
    pos.needsUpdate = true
    col.needsUpdate = true
  }

  function finish(it: Item) {
    it.mode = "idle"
    it.group.visible = false
    it.tilt = { x: 0, y: 0, tx: 0, ty: 0, leaving: false }
    it.slot.removeAttribute("data-cover-3d")
  }

  function frame(now: number) {
    let active = false
    for (const it of items.values()) {
      if (it.mode === "idle") continue
      const r = it.slot.getBoundingClientRect()
      let a = 0 // settle amount: 1 = start pose, 0 = flat
      if (it.mode === "settle") {
        const p = Math.min(1, (now - it.t0) / SETTLE_MS)
        a = Math.pow(1 - p, 3)
        bend(it, START.lift * a, START.bow * a)
        it.group.rotation.set(START.rx * a, START.ry * a, START.rz * a)
        it.group.position.z = START.z * a
        if (p >= 1) {
          finish(it)
          continue
        }
      } else {
        const t = it.tilt
        t.x += (t.tx - t.x) * 0.18
        t.y += (t.ty - t.y) * 0.18
        it.group.rotation.set(t.y * TILT, t.x * TILT, 0)
        it.group.position.z = 0
        if (t.leaving && Math.abs(t.x) < 0.002 && Math.abs(t.y) < 0.002) {
          finish(it)
          continue
        }
      }
      it.group.visible = true
      it.group.position.x = r.left + r.width / 2 - W / 2
      it.group.position.y = H / 2 - (r.top + r.height / 2)
      it.group.children[1]!.scale.set(r.width, r.height, 1)
      it.shadow.scale.set(r.width, r.height, 1)
      it.shadow.position.set(12 * a, -12 * a, -1)
      it.shadow.material.opacity = 0.6 * a
      active = true
    }
    renderer.render(scene, camera)
    stats.frames++
    stats.lastFrameAt = now
    if (active) requestAnimationFrame(frame)
    else running = false
  }

  function kick() {
    if (running) return
    running = true
    requestAnimationFrame(frame)
  }

  let compiled = false
  return {
    stats,
    prepare(slot) {
      const it = get(slot)
      if (!it) return false
      renderer.initTexture(it.tex)
      if (!compiled) {
        compiled = true
        it.group.visible = true
        renderer.compile(scene, camera)
        it.group.visible = false
      }
      return true
    },
    settle(slot) {
      const it = get(slot)
      if (!it || it.mode !== "idle") return false
      it.mode = "settle"
      it.t0 = performance.now()
      slot.setAttribute("data-cover-3d", "")
      stats.settles++
      kick()
      return true
    },
    tilt(slot, nx, ny) {
      const it = get(slot)
      if (!it || it.mode === "settle") return
      it.mode = "tilt"
      it.tilt.tx = nx
      it.tilt.ty = ny
      it.tilt.leaving = false
      slot.setAttribute("data-cover-3d", "")
      kick()
    },
    untilt(slot) {
      const it = items.get(slot)
      if (!it || it.mode !== "tilt") return
      it.tilt.tx = 0
      it.tilt.ty = 0
      it.tilt.leaving = true
      kick()
    },
    release(slots) {
      for (const slot of slots) {
        const it = items.get(slot)
        if (!it) continue
        finish(it)
        scene.remove(it.group)
        it.geo.dispose()
        it.tex.dispose()
        it.shadow.geometry.dispose()
        it.shadow.material.dispose()
        ;(it.group.children[1] as Mesh<PlaneGeometry, MeshBasicMaterial>).material.dispose()
        items.delete(slot)
      }
      kick() // one frame clears what they drew
    },
  }
}
