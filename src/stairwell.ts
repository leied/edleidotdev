import {
  BoxGeometry, BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, Group,
  Mesh, MeshBasicMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace, Texture,
} from 'three'
import { rooms } from './content'

// All rooms, balconies and stairs live at this pitch. The glass wall is on
// the right when looking into a room, directly ahead during the ascent.
export const rise = 640
export const run = 1080
export const stairZ = 1470
const deck = -242
const count = 20
const angle = Math.atan2(rise, run)

function texture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  return map
}

// Batch the static architecture. Bake face lighting, contact shadows and
// grain in local coordinates so the entire flight takes one draw call.
export function stairGeometry(roof = false) {
  const unit = new BoxGeometry()
  const points: number[] = [], colors: number[] = [], uvs: number[] = [], indices: number[] = []
  const { position, normal } = unit.attributes
  function beam(x: number, y: number, z: number, w: number, h: number, d: number,
    tint: string, slope = 0, gradient = 0) {
    const base = points.length / 3
    const c = new Color(tint)
    const cos = Math.cos(slope), sin = Math.sin(slope)
    for (let i = 0; i < position.count; i++) {
      const dx = position.getX(i) * w, dy = position.getY(i) * h, dz = position.getZ(i) * d
      points.push(x + dx * cos - dy * sin, y + dy * cos + dx * sin, z + dz)
      const nx = normal.getX(i), ny = normal.getY(i)
      const shade = (ny > 0 ? 1.45 : ny < 0 ? 0.26 : nx ? 0.74 : 1) * (1 + gradient * dy / h)
      colors.push(c.r * shade, c.g * shade, c.b * shade)
      uvs.push(((nx ? dz : dx) + x) / 310, ((ny ? dz : dy) + y) / 310)
    }
    for (const index of unit.index!.array) indices.push(base + index)
  }
  // The gallery is open between the landing pads. Stand in the room and
  // look back out through a deep timber reveal to see both levels at once.
  beam(0, deck - 34, 799, 2100, 68, 918, '#765547')
  for (let z = 394; z < 1250; z += 54) {
    beam(0, deck, z, 2040, 1, 1.8, '#211712')
  }
  for (const side of [-1, 1]) {
    beam(745 * side, 48, 326, 810, rise, 96, '#52433c', 0, -0.8)
    beam(744 * side, deck - 34, stairZ, 408, 68, 424, '#795d4d')
    for (let i = 0; i < 28; i++) {
      beam(side * (362 + i * 23), 48, 389, 12, rise, 30, i % 3 ? '#956244' : '#815438', 0, -1.15)
    }
    beam(339 * side, 0, 377, 22, 548, 80, '#211a17')
    beam(325 * side, 0, 419, 2, 494, 2, '#ffd294')
    beam(743 * side, -228, 420, 810, 22, 45, '#251b16')
    beam(743 * side, -217, 444, 810, 3, 3, '#ffad61')
  }
  beam(0, 306, 342, 724, 170, 146, '#332c29')
  beam(0, 215, 397, 698, 20, 50, '#151315')
  beam(0, 204, 420, 657, 3, 3, '#ffc383')
  beam(0, 350, 910, 1980, 26, 740, '#291c14')
  for (const z of [574, 943, 1205]) {
    beam(0, 328, z, 2010, 18, 30, '#151719')
    beam(0, 318, z, 1940, 2, 6, '#ffe1ac')
  }
  if (roof) {
    // Leave the stair opening clear. The last tread meets the right landing.
    beam(970, 368, 1250, 80, 42, 1780, '#25252a')
    beam(942, 344, 1250, 6, 4, 1780, '#ffbf78')
    beam(-22.5, 368, 1740, 1905, 42, 60, '#28282b')
  } else {
    // Cast stair stringers, deep oak nosings, recessed linear lighting.
    const depth = run / count
    const height = rise / count
    // Stack the riser, nosing and cap edge to edge. Only the cap owns
    // the walking surface, including where the last step meets the deck.
    const riser = height - 10
    for (let i = 0; i < count; i++) {
      const x = -run / 2 + (i + 0.5) * depth
      const y = deck + (i + 1) * height
      beam(x, y - 10 - riser / 2, stairZ, depth, riser, 396, '#754933', 0, 1.7)
      beam(x - 3, y - 6, stairZ, depth + 6, 8, 402, '#ad7953')
      beam(x - 4, y - 1, stairZ, depth + 8, 2, 402, '#c49168')
      beam(x - depth / 2 - 2, y - 12, stairZ, 4, 3, 372, '#ffcd82')
    }
    for (const side of [-1, 1]) {
      const z = stairZ + side * 193
      const length = Math.hypot(run, rise)
      beam(0, deck + rise / 2 - 31, z, length, 58, 18, '#2d2b2b', angle)
      for (let i = 0; i <= count; i++) {
        const x = run * (i / count - 0.5)
        beam(x, deck + i * rise / count + 83, z, i % 4 ? 3 : 9, 178, 8, '#201f21')
      }
      beam(0, deck + rise / 2 + 169, z, length, 12, 12, '#241e1b', angle)
      beam(0, deck + rise / 2 + 178, z, length, 9, 18, '#bb865b', angle)
      beam(0, deck + rise / 2 + 162, z - side * 5, length, 2, 4, '#ffbd74', angle)
    }
  }
  // Floor-to-ceiling glazing. The continuous dark posts provide parallax
  // against the mountain horizon well beyond the stair.
  for (let z = 576; z <= 2350; z += 196) {
    beam(975, 65, z, 42, rise, 13, '#25262b')
    beam(952, 65, z - 6, 4, rise, 2, '#a78d74')
  }
  for (const x of [-967, 967]) {
    beam(x, deck - 20, 1270, 52, 50, 1930, '#282729')
    beam(x, 40, 1030, 105, rise, 390, '#665d55', 0, -0.84)
    beam(x, 40, 832, 114, rise, 6, '#ffc988')
  }
  for (let x = -1270; x < 1270; x += 216) beam(x, 65, 1740, 16, rise, 38, '#28282b')
  beam(0, deck - 14, 1740, 1960, 40, 42, '#241f1e')
  beam(-960, 64, 1280, 42, rise, 1900, '#6d5a4a')
  const geometry = new BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  unit.dispose()
  return geometry
}

export function stairwell() {
  const group = new Group()
  const flight = stairGeometry()
  const roof = stairGeometry(true)
  const grain = texture(256, 256, (ctx) => {
    ctx.fillStyle = '#ededed'
    ctx.fillRect(0, 0, 256, 256)
    for (let j = 0; j < 4600; j++) {
      ctx.fillStyle = j % 2 ? '#13030012' : '#ffffff55'
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 1, Math.random() ** 4 * 60)
    }
  })
  grain.wrapS = grain.wrapT = RepeatWrapping
  const view = new Texture()
  view.colorSpace = SRGBColorSpace
  const glass = new MeshBasicMaterial({ color: '#eadad1' })
  const sky = new Mesh(new PlaneGeometry(6500, 3700), glass)
  sky.position.set(1680, 400, 1200)
  sky.rotation.y = -Math.PI / 2
  const corner = sky.clone()
  corner.position.set(0, 400, 2310)
  corner.rotation.y = Math.PI
  group.add(sky, corner)
  const panorama = new Image()
  panorama.onload = () => {
    view.image = panorama
    view.needsUpdate = true
    glass.map = view
    glass.needsUpdate = true
  }
  panorama.src = import.meta.env.BASE_URL + 'scenes/mountains-960.webp'

  const daylight = ['#fff9ee', '#fff6e5', '#ffdfba', '#c8efe6', '#b0c9ed', '#9982ce', '#83bdd2', '#ffbb90', '#fff0dc'].map(tint => new Color(tint))
  const landings = rooms.slice(1).map((name, index) => {
    const i = index + 1
    const floor = new Group()
    floor.position.y = (i - 1) * rise
    const finish = new MeshBasicMaterial({ vertexColors: true, map: grain, color: daylight[i] })
    floor.add(new Mesh(i === rooms.length - 1 ? roof : flight, finish))
    const sign = texture(512, 512, (c) => {
      c.fillStyle = '#222021'
      c.fillRect(0, 0, 512, 512)
      c.fillStyle = '#ffbc79'
      c.font = 'bold 260px sans-serif'
      c.textAlign = 'center'
      c.fillText('0' + i, 256, 320)
      c.fillRect(65, 365, 382, 3)
      c.font = 'bold 35px monospace'
      c.fillText(name.toUpperCase(), 256, 436, 420)
    })
    const panel = new Mesh(new PlaneGeometry(252, 252), new MeshBasicMaterial({ map: sign }))
    panel.position.set(912, 0, 1050)
    panel.rotation.y = -Math.PI / 2
    floor.add(panel)
    group.add(floor)
    return floor
  })
  return {
    group,
    update(level: number) {
      landings.forEach((floor, i) => { floor.visible = Math.abs(i + 1 - level) < 2.1 })
      const from = Math.floor(level)
      glass.color.copy(daylight[from]).lerp(daylight[Math.min(from + 1, 8)], level - from)
      sky.position.y = corner.position.y = (level - 1) * rise * 0.91 + 740
    },
  }
}
