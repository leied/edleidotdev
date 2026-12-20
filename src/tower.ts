import { LinearFilter, MathUtils, Mesh, PerspectiveCamera, Texture, WebGLRenderer, SRGBColorSpace } from 'three'
import { rooms } from './content'
import { exterior, floorSlab, materials, room } from './architecture'

const ease = (a: number, b: number, x: number) => MathUtils.smoothstep(x, a, b)
const mix = MathUtils.lerp

export function createTower(
  stage: HTMLElement,
  images: HTMLImageElement[],
  ready: (visible: boolean) => void,
  fail: () => void,
) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true })
  renderer.autoClear = false
  const canvas = renderer.domElement
  stage.append(canvas)
  const camera = new PerspectiveCamera(30, 1, 0.5, 4000)
  const paints = materials()
  const { slab, label } = floorSlab(paints)
  const entry = document.getElementById('entry')!
  const cache = new Map<number, ReturnType<typeof build>>()
  const loading = new Set<number>()
  const failed = new Set<number>()
  let width = 0,
    height = 0,
    aspect = 1
  let target = 0,
    position = 0,
    active = false,
    frame = 0,
    last = 0,
    time = 0
  let pointerX = 0,
    pointerY = 0,
    x = 0,
    y = 0

  function build(i: number) {
    const map = new Texture(images[i])
    map.colorSpace = SRGBColorSpace
    // The DOM poster can be much larger than its source, especially on tall
    // screens. Three sizes mip chains from the layout width but allocates
    // storage from naturalWidth. These close-up shots only need level zero.
    map.generateMipmaps = false
    map.minFilter = LinearFilter
    map.needsUpdate = true
    renderer.initTexture(map)
    const gl = renderer.getContext()
    if (gl.getError() !== gl.NO_ERROR) {
      map.dispose()
      throw new Error('Scene texture upload failed')
    }
    const model = i ? room(i, map, paints) : exterior(map, paints)
    return { ...model, map, src: images[i].currentSrc }
  }

  function dispose(i: number) {
    const model = cache.get(i)
    if (!model) return
    model.scene.remove(slab)
    model.scene.traverse((child) => {
      if (child instanceof Mesh) {
        child.geometry.dispose()
        child.material.dispose()
      }
    })
    model.map.dispose()
    cache.delete(i)
  }

  function load(i: number) {
    const img = images[i]
    if (!img?.hasAttribute('src') || loading.has(i) || failed.has(i) || cache.has(i)) return
    const src = img.currentSrc
    loading.add(i)
    img
      .decode()
      .then(() => {
        loading.delete(i)
        if (active && Math.abs(i - Math.round(position)) <= 1) {
          cache.set(i, build(i))
          schedule()
        }
      })
      .catch(() => {
        loading.delete(i)
        if (img.currentSrc === src) failed.add(i)
        schedule()
      })
  }

  function lens(viewHeight: number, dx = 0, dy = 0) {
    const w = viewHeight * aspect
    camera.setViewOffset(w, viewHeight, dx, dy, w, viewHeight)
    camera.fov = (2 * Math.atan(viewHeight / 2000) * 180) / Math.PI
    camera.updateProjectionMatrix()
  }

  // The studio is drawn through the open bay, on a second depth buffer.
  // Ease the aim first, then accelerate toward the lit window.
  function approach(model: ReturnType<typeof build>) {
    const phone = aspect <= 0.86 || (width <= 700 && aspect <= 1)
    const h = phone ? Math.min(900, Math.max(785, 378 / aspect)) : Math.min(575, 954 / aspect)
    const w = h * aspect
    const startX = phone ? 697 : 532 - w * 0.049
    const startY = phone ? h * 0.111 : h * (width < 1280 ? 0.38 : 0.435)
    const t = ease(0.095, 0.875, position)
    const aim = ease(0.08, 0.51, position)
    const distance = 1000 * Math.pow(0.007, t)
    const driftX = 11 * x + 7 * Math.sin(time * 0.4)
    const driftY = 5 * y + 3.5 * Math.cos(time * 0.48)
    // Off-axis framing keeps architectural lines straight on narrow screens.
    lens(mix(h, Math.min(600, 970 / aspect), t), (startX - 480) * (1 - aim), (startY - 270) * (1 - aim))
    const behind = distance / 1000
    camera.position.set(
      299 * (1 - behind) + (driftX + 299 * aim) * behind,
      -79 * (1 - behind) - (driftY + 79 * aim) * behind,
      distance,
    )
    if (position < 0.26) {
      // Keep the hit target steady while the glow follows the moving bay.
      entry.style.left = ((779 - startX) / w + 0.5) * 100 + '%'
      entry.style.top = ((349 - startY) / h + 0.5) * 100 + '%'
      entry.style.setProperty('--drift', `${(-driftX * width) / w}px ${(-driftY * height) / h}px`)
    }
    camera.rotation.set(0, 0, -0.024 * Math.sin(t * Math.PI))
    model.animate(time, distance)
    renderer.clearDepth()
    renderer.render(model.scene, camera)
  }

  function climb(i: number, model: ReturnType<typeof build>) {
    const delta = position - i
    const entering = i === 1 && delta < 0
    const u = Math.abs(delta)
    const pull = entering ? 1 - ease(0.61, 0.96, position) : ease(0.12, 0.44, u)
    const travel = entering ? 0 : ease(0.33, 0.67, u)
    const side = Math.sign(delta)
    const shift = 640 * side * travel
    const view = Math.min(523, 920 / aspect)
    const target = i === 8 ? -0.22 : i === 6 ? 0.1 : i === 5 ? 0.36 : 0.23
    const offset = Math.max(0, 930 - view * aspect) * target
    lens(view, offset * (1 - pull))
    camera.position.set(
      x * 18 + 8 * Math.sin(time * 0.39),
      shift - y * 10 + 4 * Math.sin(time * 0.47),
      mix(932, 1050, pull),
    )
    camera.rotation.set(0.055 * pull * (1 - 2 * travel), 0.006 * x, 0.012 * side * Math.sin(pull * Math.PI))
    slab.visible = travel > 0
    slab.position.y = side * 320
    if (slab.visible) label(Math.ceil(position), rooms[Math.ceil(position)])
    if (slab.parent !== model.scene) model.scene.add(slab)
    model.animate(time, 0)
    renderer.render(model.scene, camera)
  }

  function draw(now: number) {
    frame = 0
    if (!active || document.hidden || document.querySelector('dialog[open]')) return
    // Keep idle motion light, and return to display cadence during interaction.
    const idle = position === target && Math.abs(x - pointerX) + Math.abs(y - pointerY) < 0.005
    if (idle && now - last < 32 && width === stage.clientWidth && height === stage.clientHeight) {
      schedule()
      return
    }
    const dt = Math.min(0.12, (now - last) / 1000)
    last = now
    time += dt
    const distance = Math.abs(target - position)
    position = distance > 0.35 || distance < 0.001 ? target : MathUtils.damp(position, target, 18, dt)
    x = MathUtils.damp(x, pointerX, 4, dt)
    y = MathUtils.damp(y, pointerY, 4, dt)
    if (width !== stage.clientWidth || height !== stage.clientHeight) {
      width = stage.clientWidth
      height = stage.clientHeight
      aspect = width / height
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6, Math.sqrt(2300000 / (width * height))))
      renderer.setSize(width, height, false)
      cache.forEach((model, i) => {
        if (model.src !== images[i].currentSrc) dispose(i)
      })
    }
    const nearest = Math.round(position)
    cache.forEach((_, i) => {
      if (Math.abs(nearest - i) > 1) dispose(i)
    })
    load(nearest)
    if (position < 1 && position > 0) {
      load(0)
      load(1)
    }
    const outside = position < 0.72
    const showRoom = position > 0.29
    const front = cache.get(0),
      inside = cache.get(Math.max(1, nearest))
    if ((outside && !front) || (showRoom && !inside)) {
      ready(false)
      if (position !== target) schedule()
      return
    }
    renderer.clear()
    if (showRoom) climb(Math.max(1, nearest), inside!)
    if (outside) approach(front!)
    ready(true)
    schedule()
  }

  function schedule() {
    if (!frame && active && !document.hidden) frame = requestAnimationFrame(draw)
  }
  canvas.addEventListener('webglcontextlost', fail)
  window.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch' || event.buttons) return
    pointerX = (event.clientX / innerWidth) * 2 - 1
    pointerY = (event.clientY / innerHeight) * 2 - 1
  })
  document.addEventListener('pointerleave', () => {
    pointerX = pointerY = 0
  })
  document.addEventListener('close', schedule, true)

  return (value: number, enabled: boolean) => {
    target = value
    if (!active) position = value
    active = enabled
    if (!enabled) {
      cache.forEach((_, i) => dispose(i))
      ready(false)
    } else schedule()
  }
}
