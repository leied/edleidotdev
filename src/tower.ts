import { LinearFilter, MathUtils, Mesh, PerspectiveCamera, Scene, Texture, WebGLRenderer, SRGBColorSpace } from 'three'
import { exterior, materials, room } from './architecture'
import { rise, run, stairwell, stairZ } from './stairwell'

const ease = (a: number, b: number, x: number) => MathUtils.smoothstep(x, a, b)
const mix = MathUtils.lerp

export function createTower(
  stage: HTMLElement,
  views: { image: HTMLImageElement; scene: string; room: string }[],
  ready: (visible: boolean) => void,
  fail: () => void,
) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true })
  renderer.autoClear = false
  const canvas = renderer.domElement
  stage.append(canvas)
  const camera = new PerspectiveCamera(30, 1, 2, 4000)
  const paints = materials()
  const building = new Scene()
  let stairs: ReturnType<typeof stairwell> | undefined
  const entry = document.getElementById('entry')!
  const cache = new Map<number, ReturnType<typeof build>>()
  const loading = new Set<number>()
  const failed = new Set<number>()
  let width = 0,
    height = 0,
    aspect = 1
  let slowFrames = 0
  let travelScale = 1
  let lastTravel = -Infinity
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

  function build(i: number, source: HTMLImageElement) {
    const map = new Texture(source)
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
    const model = i ? room(views[i].scene, map, paints) : exterior(map, paints)
    if (i > 0) {
      model.scene.position.y = (i - 1) * rise
      building.add(model.scene)
    }
    return { ...model, map, url: source.currentSrc }
  }

  function dispose(i: number) {
    const model = cache.get(i)
    if (!model) return
    building.remove(model.scene)
    model.scene.traverse((child) => {
      if (child instanceof Mesh) {
        child.geometry.dispose()
        child.material.dispose()
      }
    })
    model.map.dispose()
    cache.delete(i)
  }

  // Keep the next doorway in the 3D world on slow connections. Reuse
  // the inline still until its full-resolution texture is decoded.
  const previews = views.map(({ image: img }) => {
    const preview = new Image()
    const url = img.parentElement!.style.getPropertyValue('--preview')
    preview.src = url.match(/data:image\/webp;base64,[\w+/=]+/)![0]
    return preview
  })
  function load(i: number) {
    const img = views[i].image
    const cached = cache.get(i)
    if (loading.has(i) || failed.has(i)) return
    const full = img.complete && img.naturalWidth > 0
    if (cached && (!full || cached.url === img.currentSrc)) return
    const source = full ? img : previews[i]
    loading.add(i)
    source.decode().then(() => {
      if (active && Math.abs(i - Math.round(position)) <= 1) {
        const model = build(i, source)
        dispose(i)
        cache.set(i, model)
      }
    }).catch(() => {
      failed.add(i)
    }).finally(() => {
      loading.delete(i)
      schedule()
    })
  }

  function lens(viewHeight: number, dx = 0, dy = 0) {
    const w = viewHeight * aspect
    camera.setViewOffset(w, viewHeight, dx, dy, w, viewHeight)
    camera.fov = (2 * Math.atan(viewHeight / 2000) * 180) / Math.PI
    camera.updateProjectionMatrix()
  }

  // The seminar room is drawn through the open bay, on a second depth buffer.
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
    camera.near = 2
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
    model.animate(time, distance, phone)
    renderer.clearDepth()
    renderer.render(model.scene, camera)
  }

  // A continuous, reversible path. Pull out of the room, round the rail,
  // walk the flight, turn at the far landing, then enter the next bay.
  function climb() {
    const level = Math.max(1, Math.floor(position))
    const t = Math.max(0, position - level)
    const i = Math.max(1, Math.round(position))
    const leaving = ease(0.06, 0.28, t)
    const arriving = ease(0.72, 0.96, t)
    const walking = ease(0.24, 0.76, t)
    const turn = ease(0.085, 0.29, t) - ease(0.55, 0.8, t)
    const pull = leaving - arriving
    const step = ease(0.30, 0.70, t)
    const entry = 1 - ease(0.61, 0.96, position)
    const view = Math.min(523, 920 / aspect)
    const scene = views[i].scene
    const target = scene === 'mountains' ? -0.22 : scene === 'workshop' ? 0.1 : scene === 'observatory' ? 0.36 : 0.23
    const offset = Math.max(0, 930 - view * aspect) * target
    const wide = Math.min(1680, 1970 / aspect)
    // Only the exterior pass flies close to the window. Give the long
    // interior sightlines more depth precision for trim and distant rails.
    camera.near = 32
    lens(mix(view, wide, pull), offset * (1 - pull) * (1 - entry))
    const side = run / 2 + 132
    const lateral = -side * (ease(0.05, 0.23, t) + ease(0.77, 0.95, t) - 2 * walking)
    const back = ease(0.14, 0.29, t) - ease(0.71, 0.86, t)
    const bounce = Math.sin(20 * Math.PI * 2 * step) * 2.2
    const elevation = (level - 1 + step) * rise
    camera.position.set(
      lateral + x * 18 + 8 * Math.sin(time * 0.39),
      elevation + bounce - y * 10 + 4 * Math.sin(time * 0.47),
      mix(932 + entry * 118, stairZ, back),
    )
    const pitch = 0.27 * turn - 0.17 * (ease(0.53, 0.72, t) - ease(0.77, 0.96, t))
    const yaw = -1.47 * turn + 0.62 * (ease(0.70, 0.787, t) - ease(0.787, 0.955, t))
    camera.rotation.set(pitch, yaw + 0.006 * x, -0.018 * Math.sin(t * 2 * Math.PI), 'YXZ')
    if (!stairs && position > 0.9 && position < 7.96) {
      stairs = stairwell(views.map(view => view.room))
      building.add(stairs.group)
    }
    if (stairs) {
      stairs.group.visible = t > 0.045 && t < 0.955
      stairs.update(level + step)
    }
    cache.forEach((model, index) => {
      if (!index) return
      model.scene.visible = index === i || (pull > 0 && (index === level || index === level + 1))
      if (model.scene.visible) model.animate(time, 0)
    })
    renderer.render(building, camera)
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
    // Reduce the render buffer during travel on slow graphics devices.
    // Keep DOM text and the final room at full resolution.
    if (!idle && dt > 0.043) slowFrames++
    else slowFrames = Math.max(0, slowFrames - 1)
    if (slowFrames >= 5 && travelScale > 0.52) {
      travelScale *= 0.77
      slowFrames = 0
    }
    const distance = Math.abs(target - position)
    position = distance > 0.35 || distance < 0.001 ? target : MathUtils.damp(position, target, 18, dt)
    x = MathUtils.damp(x, pointerX, 4, dt)
    y = MathUtils.damp(y, pointerY, 4, dt)
    if (distance > 0.001) lastTravel = now
    const coverage = now - lastTravel < 220 ? travelScale : 1
    width = stage.clientWidth
    height = stage.clientHeight
    aspect = width / height
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(3200000 / (width * height))) * coverage
    const bufferWidth = Math.round(width * ratio), bufferHeight = Math.round(height * ratio)
    if (canvas.width !== bufferWidth || canvas.height !== bufferHeight)
      renderer.setSize(bufferWidth, bufferHeight, false)
    const nearest = Math.round(position)
    cache.forEach((_, i) => {
      if (Math.abs(nearest - i) > 1) dispose(i)
    })
    load(nearest)
    if (position % 1 !== 0) {
      load(Math.floor(position))
      load(Math.ceil(position))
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
    if (showRoom) climb()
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
