import assert from 'node:assert/strict'
import test from 'node:test'
import { Mesh, Texture, Vector3 } from 'three'
import { runnerImport } from 'vite'

const { module: { stairGeometry, rise } } = await runnerImport('./src/stairwell.ts', { configFile: false })
const { module: { room, exterior } } = await runnerImport('./src/architecture.ts', { configFile: false })
const map = new Texture()
const paints = { glow: new Texture(), concrete: new Texture() }

// BoxGeometry stores four consecutive vertices per face, including after
// batching in stairGeometry. Opposite faces can touch, as can shared edges.
function checkFaces(meshes) {
  const planes = new Map()
  for (const mesh of meshes) {
    const positions = mesh.geometry.attributes.position
    mesh.updateMatrixWorld()
    for (let i = 0; i < positions.count; i += 4) {
      const corners = Array.from({ length: 4 }, (_, j) =>
        new Vector3().fromBufferAttribute(positions, i + j).applyMatrix4(mesh.matrixWorld))
      const axes = corners.slice(1, 3).map(v => v.clone().sub(corners[0]).normalize())
      const normal = axes[1].clone().cross(axes[0])
      const key = [...normal, normal.dot(corners[0])].map(v => Math.round(v * 1000)).join(',')
      const faces = planes.get(key) ?? []
      for (const other of faces) {
        // Two coplanar rectangles overlap if neither has a separating axis.
        const overlap = [...axes, ...other.axes].every(axis => {
          const a = corners.map(v => v.dot(axis))
          const b = other.corners.map(v => v.dot(axis))
          return Math.min(Math.max(...a), Math.max(...b)) - Math.max(Math.min(...a), Math.min(...b)) > 0.001
        })
        if (overlap) assert.fail(`Overlapping faces at ${corners[0].toArray()} and ${other.corners[0].toArray()}`)
      }
      faces.push({ axes, corners })
      planes.set(key, faces)
    }
  }
}

test('adjoining stair flights, room frames and roof have distinct surfaces', () => {
  const flight = stairGeometry()
  const meshes = [6, 7, 8].flatMap((floor, i) => {
    const frame = new Mesh(floor === 8 ? stairGeometry(true) : flight)
    const boxes = room(floor, map, paints).scene.children.filter(m => m.geometry.type === 'BoxGeometry')
    if (floor !== 8) assert.ok(boxes.length, 'Expected a room frame')
    for (const mesh of [frame, ...boxes]) mesh.position.y += i * rise
    return [frame, ...boxes]
  })
  checkFaces(meshes)
})

test('entry glass and window trim do not share a face', () => {
  const { scene } = exterior(map, paints)
  const trim = scene.children.filter(m => m.geometry.type === 'BoxGeometry')
  const glass = scene.children.filter(m => m.material.map === map && m.geometry.attributes.position.count === 4)
  assert.ok(trim.length, 'Expected window trim')
  assert.equal(glass.length, 1)
  checkFaces([...trim, ...glass])
})
