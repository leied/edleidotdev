import { flock } from './flock'
import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  ClampToEdgeWrapping,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Scene,
  Texture,
} from 'three'

// Coordinates follow the 960 × 540 artwork. The reference camera is 1000
// units away. Project each surface back along its original viewing rays.
function project(x: number, y: number, depth: number): [number, number, number] {
  return [(x - 480) * (1 - depth / 1000), (270 - y) * (1 - depth / 1000), depth]
}

function surface(
  parent: Group | Scene,
  map: Texture,
  xs: number[],
  ys: number[],
  depth: (x: number, y: number) => number,
  cut?: (x: number, y: number) => boolean,
) {
  const geometry = new BufferGeometry()
  const positions: number[] = [],
    uvs: number[] = [],
    indices: number[] = []
  for (const y of ys) {
    for (const x of xs) {
      const n = positions.length / 3
      positions.push(...project(x, y, depth(x, y)))
      uvs.push(x / 960, 1 - y / 540)
      if (n < xs.length || x === xs[0] || cut?.(x, y)) continue
      const prev = n - xs.length
      indices.push(prev - 1, prev, n, n, n - 1, prev - 1)
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  const material = new MeshBasicMaterial({ map, side: DoubleSide })
  parent.add(new Mesh(geometry, material))
  return material
}

function box(
  parent: Group | Scene,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  map?: Texture,
) {
  const mesh = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color, map: map ?? null }))
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}

// Generate soft light and a board-formed concrete texture locally.
export function materials() {
  function paint(size: number, draw: (c: CanvasRenderingContext2D) => void) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    draw(canvas.getContext('2d')!)
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    return map
  }
  const glow = paint(128, (c) => {
    const gradient = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    gradient.addColorStop(0, 'white')
    gradient.addColorStop(0.3, '#ffffff64')
    gradient.addColorStop(1, '#ffffff00')
    c.fillStyle = gradient
    c.fillRect(0, 0, 128, 128)
  })
  const concrete = paint(512, (c) => {
    c.fillStyle = '#928a82'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 3200; i++) {
      c.fillStyle = Math.random() > 0.5 ? '#fff1' : '#0001'
      c.fillRect(Math.random() * 512, Math.random() * 512, Math.random() * 3, Math.random() * 150)
    }
    const data = c.getImageData(0, 0, 512, 512)
    for (let i = 0; i < data.data.length; i += 4) {
      const n = 44 * (Math.random() - 0.5)
      for (let j = 0; j < 3; j++) data.data[i + j] += n
    }
    c.putImageData(data, 0, 0)
    for (const x of [62, 450])
      for (const y of [70, 442]) {
        c.beginPath()
        c.arc(x, y, 5, 0, 2 * Math.PI)
        c.fillStyle = '#272220'
        c.fill()
      }
    c.strokeStyle = '#342d2a'
    c.strokeRect(0, 0, 512, 512)
  })
  concrete.wrapS = RepeatWrapping
  concrete.repeat.x = 8
  return { glow, concrete }
}

type Materials = ReturnType<typeof materials>
function light(parent: Scene | Group, map: Texture, color: string, width: number, height: number) {
  const mesh = new Mesh(
    new PlaneGeometry(width, height),
    new MeshBasicMaterial({
      map,
      color,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  )
  parent.add(mesh)
  return mesh
}

function atmosphere(scene: Scene, glow: Texture, outside: boolean) {
  const mist = Array.from({ length: outside ? 16 : 24 }, (_, i) => {
    const size = outside ? 175 + 95 * Math.sin(4 * i) : 1 + (i % 4)
    const mesh = light(scene, glow, outside ? '#c2bfc2' : '#ffd392', size, outside ? size * 0.43 : size)
    mesh.position.set(((i * 131) % 740) - 370, outside ? -95 - i * 9 : 160 - i * 15, 170 + (i % 4) * 85)
    return mesh
  })
  return (time: number) => {
    mist.forEach((m, i) => {
      m.position.x = ((i * 131) % 740) - 370 + (outside ? 88 : 22) * Math.sin(time * 0.21 + i)
      if (!outside) m.position.y = 160 - i * 15 + 18 * Math.sin(time * 0.34 + i * 3)
      m.material.opacity = (outside ? 0.12 : 0.48) * (0.7 + 0.3 * Math.cos(time * 0.78 + i))
    })
  }
}

const range = (start: number, count: number, step: number) =>
  Array.from({ length: count }, (_, i) => start + i * step)

export function exterior(map: Texture, { glow }: Materials) {
  const scene = new Scene()
  map.wrapT = ClampToEdgeWrapping
  const xs = [-300, 0, ...range(10, 72, 10), 731, 745, 764, 780, 795, 812, 821, ...range(830, 14, 10), 1260]
  const ys = [-600, 0, ...range(10, 32, 10), 324, 337, 350, 363, 374, ...range(380, 17, 10), 680]
  // Set the mountain ridges behind the facade and bring the concrete
  // cantilevers forward. Leave the lit bay open all the way through.
  const facade = surface(
    scene,
    map,
    xs,
    ys,
    (x) => {
      const distance = Math.max(0, 510 - x, x - 875)
      if (distance > 0) return -Math.min(340, distance * 1.7)
      const fin = Math.max(0, 1 - Math.abs(x - 680) / 48)
      return fin * 32 + Math.max(0, 1 - Math.abs(x - 545) / 50) * 15
    },
    (x, y) => x > 731 && x <= 821 && y > 324 && y <= 374,
  )
  // Replace the six silhouettes in the still with sky sampled just above
  // and below them. The unmodified poster keeps its birds in still mode.
  facade.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      vec2 sky = vec2(vMapUv.x, 1.0 - vMapUv.y) * vec2(960., 540.);
      if (sky.x > 412. && sky.x < 486. && sky.y > 241. && sky.y < 281.) {
        vec3 high = texture2D(map, vec2(vMapUv.x, 1. - 241. / 540.)).rgb;
        vec3 low = texture2D(map, vec2(vMapUv.x, 1. - 281. / 540.)).rgb;
        float fade = smoothstep(0., 7., min(min(sky.x - 412., 486. - sky.x), min(sky.y - 241., 281. - sky.y)));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(high, low, (sky.y - 241.) / 40.), fade);
      }
    `)
  }
  const fly = flock(scene)
  // Recess the glass behind the steel mullions, whose front faces are at z=0.
  const glass = surface(scene, map, [731, 821], [324, 374], () => -1)
  glass.transparent = true
  glass.depthWrite = false
  // Window reveals and projecting steel frame. Fly between the middle pair.
  for (const x of [731, 747, 764, 795, 813, 821]) {
    const edge = x === 731 || x === 821
    box(scene, x - 480, -79, -2, edge ? 4 : 1.45, 52, edge ? 12 : 4, '#191513')
    box(scene, x - 479.45, -79, edge ? 4.1 : 0.1, 0.2, 45, 0.2, '#936447')
  }
  for (const y of [-55, -103]) {
    box(scene, 296, y, -3, 92, 3, 12, '#191614')
    box(scene, 296, y + 1.3, 3.125, 86, 0.26, 0.25, '#6f5543')
  }
  const lamp = light(scene, glow, '#ff4016', 18, 18)
  lamp.position.set(...project(774, 18, 4))
  const sun = light(scene, glow, '#ffa349', 86, 40)
  sun.position.set(...project(779, 346, 5))
  const windows = [[642, 230], [791, 160], [631, 389]].map(([x, y]) => {
    const lightPool = light(scene, glow, '#ff9f49', 39, 25)
    lightPool.position.set(...project(x, y, 42))
    return lightPool
  })
  const fog = atmosphere(scene, glow, true)
  return {
    scene,
    animate(time: number, distance: number, phone = false) {
      fog(time)
      fly(time, distance, phone)
      windows.forEach((window, i) => {
        window.material.opacity = 0.19 * Math.pow(0.5 + 0.5 * Math.sin(time * 0.54 + i * 2.1), 3)
      })
      lamp.material.opacity = 0.08 + 0.9 * Math.pow(0.5 + 0.5 * Math.cos(time * 2.7), 5)
      glass.opacity = Math.max(0, Math.min(1, (distance - 53) / 236))
      sun.material.opacity = glass.opacity * 0.12 + 0.38 * Math.sin(glass.opacity * Math.PI)
      sun.visible = distance > 42
    },
  }
}

// Per room: end of the near wall, span of the distant window, distance
// to the front of the furniture in the bottom of the frame.
const layouts: Record<string, number[]> = {
  studio: [270, 690, 960, 320],
  library: [250, 635, 960, 385],
  commons: [315, 450, 960, 317],
  study: [315, 325, 555, 320],
  observatory: [320, 430, 960, 355],
  workshop: [320, 750, 960, 345],
  research: [310, 700, 960, 335],
}
export function room(name: string, map: Texture, { glow, concrete }: Materials) {
  const scene = new Scene()
  const roof = name === 'mountains'
  const [wall, left, right, desk] = layouts[name] ?? [0, 0, 960, 520]
  const xs = range(0, 97, 10),
    ys = range(0, 55, 10)
  surface(scene, map, xs, ys, (x, y) => {
    // Keep the projection near the opening. A deep relief seen sideways
    // through the door would bend the window frames during a turn.
    if (roof) return 211 + Math.max(-15, (y - 500) * 0.15)
    if (x < wall) return 225
    const windowDepth = Math.min(1, Math.max(0, Math.min(x - left, right === 960 ? 100 : right - x) / 40))
    const far = -9 * windowDepth
    const near = Math.min(1, Math.max(0, (y - desk + 40) / 170))
    return 210 + (far * (1 - near) + near * 18) * Math.min(1, y / 110)
  })
  const float = atmosphere(scene, glow, roof)
  if (!roof) {
    // The side reveals and timber lintel enter frame as the camera pulls back.
    for (const side of [-1, 1]) {
      box(scene, side * 438, 0, 225, 76, 600, 190, '#292521', concrete)
      box(scene, side * 382, 0, 285, 12, 600, 75, '#141213')
      box(scene, side * 376, 0, 323, 1, 600, 1, '#996846')
    }
    box(scene, 0, 292, 134, 1200, 44, 300, '#3e352e', concrete)
    box(scene, 0, -278.5, 120, 1200, 95, 260, '#302721', concrete)
    box(scene, 0, 266, 247, 1100, 26, 60, '#1f1917')
    box(scene, 0, 252, 275, 1100, 2, 3, '#ffbd72')
    const warm = light(scene, glow, '#ff7e23', 1080, 78)
    warm.position.set(0, 252, 281)
    warm.material.opacity = 0.48
    // Front edge of the near work surface.
    box(scene, 256, -214, 258, 540, 30, 52, '#4d3930', concrete)
    box(scene, 256, -201, 285, 540, 2, 2, '#875534')
  } else {
    box(scene, 0, -252, 220, 1200, 85, 50, '#564f48', concrete)
  }
  return { scene, animate: float }
}
