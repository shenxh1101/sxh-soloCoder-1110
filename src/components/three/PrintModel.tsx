import { useMemo, useRef, useEffect } from 'react'
import * as THREE from 'three'
import { usePrintStore } from '../../store/usePrintStore'
import { useThree } from '@react-three/fiber'

export function PrintModel() {
  const stlModel = usePrintStore((s) => s.stlModel)
  const status = usePrintStore((s) => s.status)
  const modelScale = usePrintStore((s) => s.modelScale)
  const modelOffsetY = usePrintStore((s) => s.modelOffsetY)
  const platformHeight = usePrintStore((s) => s.platformHeight)
  const { gl } = useThree()

  const isPrinting = status === 'printing'

  useEffect(() => {
    gl.localClippingEnabled = true
  }, [gl])

  const clipPlane = useMemo(() => {
    if (!isPrinting) return null
    return new THREE.Plane(new THREE.Vector3(0, -1, 0), platformHeight - modelOffsetY)
  }, [isPrinting, platformHeight, modelOffsetY])

  const geometry = useMemo(() => {
    if (!stlModel) return null

    const geo = new THREE.BufferGeometry()

    const vertices = stlModel.vertices
    const normals = stlModel.normals
    const triangles = stlModel.triangles

    const positions = new Float32Array(triangles.length * 9)
    const computedNormals = new Float32Array(triangles.length * 9)

    for (let i = 0; i < triangles.length; i++) {
      const triIndex = triangles[i]
      const v0 = triIndex * 3
      const v1 = triIndex * 3 + 1
      const v2 = triIndex * 3 + 2

      positions[i * 9] = vertices[v0]
      positions[i * 9 + 1] = vertices[v0 + 1]
      positions[i * 9 + 2] = vertices[v0 + 2]
      positions[i * 9 + 3] = vertices[v1]
      positions[i * 9 + 4] = vertices[v1 + 1]
      positions[i * 9 + 5] = vertices[v1 + 2]
      positions[i * 9 + 6] = vertices[v2]
      positions[i * 9 + 7] = vertices[v2 + 1]
      positions[i * 9 + 8] = vertices[v2 + 2]

      computedNormals[i * 9] = normals[v0]
      computedNormals[i * 9 + 1] = normals[v0 + 1]
      computedNormals[i * 9 + 2] = normals[v0 + 2]
      computedNormals[i * 9 + 3] = normals[v1]
      computedNormals[i * 9 + 4] = normals[v1 + 1]
      computedNormals[i * 9 + 5] = normals[v1 + 2]
      computedNormals[i * 9 + 6] = normals[v2]
      computedNormals[i * 9 + 7] = normals[v2 + 1]
      computedNormals[i * 9 + 8] = normals[v2 + 2]
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('normal', new THREE.BufferAttribute(computedNormals, 3))
    geo.computeBoundingSphere()
    geo.computeBoundingBox()

    return geo
  }, [stlModel])

  if (!stlModel || !geometry) return null

  const showFullModel = status === 'idle' || status === 'ready' || status === 'completed'

  if (showFullModel) {
    return (
      <group position={[0, modelOffsetY, 0]} scale={[modelScale, modelScale, modelScale]}>
        <mesh geometry={geometry} castShadow receiveShadow>
          <meshStandardMaterial
            color="#7c4dff"
            metalness={0.1}
            roughness={0.4}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh geometry={geometry}>
          <meshBasicMaterial
            color="#b388ff"
            wireframe
            transparent
            opacity={0.08}
          />
        </mesh>
      </group>
    )
  }

  return (
    <group position={[0, modelOffsetY, 0]} scale={[modelScale, modelScale, modelScale]}>
      <mesh geometry={geometry} castShadow>
        <meshStandardMaterial
          color="#7c4dff"
          metalness={0.1}
          roughness={0.4}
          side={THREE.DoubleSide}
          clippingPlanes={clipPlane ? [clipPlane] : []}
          clipShadows
        />
      </mesh>
    </group>
  )
}