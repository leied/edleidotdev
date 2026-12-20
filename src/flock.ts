import {
  BufferGeometry, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Mesh,
  MeshBasicMaterial, Scene,
} from 'three'

// One dynamic mesh for the whole flock. Each bird has a body and two
// articulated wings, with a delayed wrist stroke and a gliding phase.
const formation = [
  // trailing distance, vertical offset, half-span
  [0, 0, 5.5], [14, 6, 4.8], [26, 12, 4.4],
  [33, 20, 3.8], [41, 16, 4.2], [51, 11, 4.6],
]

export function flock(scene: Scene) {
  const geometry = new BufferGeometry()
  const vertices = new Float32BufferAttribute(formation.length * 10 * 3, 3).setUsage(DynamicDrawUsage)
  const indices: number[] = []
  formation.forEach((_, i) => {
    const base = i * 10
    indices.push(base, base + 1, base + 3, base, base + 3, base + 2)
    for (const wing of [base + 4, base + 7]) {
      indices.push(base, wing, wing + 1, base, wing + 1, base + 3, wing, wing + 2, wing + 1)
    }
  })
  geometry.setAttribute('position', vertices)
  geometry.setIndex(indices)
  const material = new MeshBasicMaterial({
    color: '#423832', side: DoubleSide, transparent: true, depthWrite: false, forceSinglePass: true,
  })
  const birds = new Mesh(geometry, material)
  birds.frustumCulled = false
  scene.add(birds)

  return (time: number, distance: number, phone: boolean) => {
    // The portrait camera crops the valley. Route the birds above the roof
    // there, keeping them in the sky as they bank past the tower.
    const t = (time / (phone ? 16 : 22) + 0.17) % 1
    const leadX = phone ? 659 - t * 244 : 492 - t * 340
    const leadY = phone ? 12 + 95 * t : 244 + 64 * t
    material.opacity = 0.88 * Math.max(0, Math.min(1, t * 10, (1 - t) * 9, (distance - 630) / 190))
    birds.visible = material.opacity > 0
    if (!birds.visible) return
    formation.forEach(([trail, offset, span], i) => {
      const base = i * 10
      const phase = time * (12.4 + i * 0.46) + i * 2.7
      const beat = Math.min(1, Math.max(0, 0.65 + Math.sin(time * 1.65 + i * 0.9)))
      const z = 42 + t * 100 - i * 6
      const scale = 1 - z / 1000
      const x = (leadX + trail + 2.4 * Math.sin(time * 0.7 + i) - 480) * scale
      const y = (270 - leadY - offset + 5 * Math.sin(t * 8 + i * 0.35)) * scale
      const bank = 0.22 * Math.sin(time * 0.9 + i * 1.4)
      // Breast, shoulders and tail. The flock flies towards the left and
      // slightly towards the viewer, so the far wing is foreshortened.
      vertices.setXYZ(base, x - span * 0.28, y + 0.55, z + 1)
      vertices.setXYZ(base + 1, x - 0.68, y - 0.32, z)
      vertices.setXYZ(base + 2, x + 0.68, y + 0.36, z)
      vertices.setXYZ(base + 3, x + span * 0.24, y - 1.35, z - 1)
      for (const side of [-1, 1]) {
        const wing = base + (side === -1 ? 4 : 7)
        const arm = 0.29 + beat * 0.59 * Math.sin(phase) + side * bank
        const hand = -0.14 + beat * 0.86 * Math.sin(phase - 0.85) + side * bank
        const length = span * (side === -1 ? 0.42 : 0.51)
        const wristX = x + side * length * Math.cos(arm)
        const wristY = y + length * Math.sin(arm)
        const wristZ = z + side * length * 0.44
        vertices.setXYZ(wing, wristX, wristY + 0.58, wristZ)
        vertices.setXYZ(wing + 1, wristX + 0.4, wristY - 0.61, wristZ - 0.55)
        vertices.setXYZ(wing + 2, wristX + side * length * Math.cos(hand), wristY + length * Math.sin(hand), wristZ + side * length * 0.55)
      }
    })
    vertices.needsUpdate = true
  }
}
