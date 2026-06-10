import { useRef, useMemo, useEffect } from 'react'
import * as THREE from 'three'
import { usePrintStore } from '../../store/usePrintStore'

export function SupportStructures() {
  const supports = usePrintStore((s) => s.supports)
  const supportsEnabled = usePrintStore((s) => s.supportsEnabled)
  const modelOffsetY = usePrintStore((s) => s.modelOffsetY)
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const dirVec = useMemo(() => new THREE.Vector3(), [])
  const upVec = useMemo(() => new THREE.Vector3(0, 1, 0), [])

  const coneGeo = useMemo(() => new THREE.ConeGeometry(1, 1, 6, 1, false), [])

  const count = supportsEnabled ? supports.length : 0

  useEffect(() => {
    if (!meshRef.current || count === 0) return

    for (let i = 0; i < supports.length; i++) {
      const p = supports[i]
      const bx = p.basePosition[0]
      const by = p.basePosition[1]
      const bz = p.basePosition[2]
      const tx = p.topPosition[0]
      const ty = p.topPosition[1]
      const tz = p.topPosition[2]

      dirVec.set(tx - bx, ty - by, tz - bz)
      const dist = dirVec.length()
      if (dist < 0.001) continue

      dirVec.normalize()

      dummy.position.set((bx + tx) / 2, modelOffsetY + (by + ty) / 2, (bz + tz) / 2)
      dummy.quaternion.setFromUnitVectors(upVec, dirVec)

      const avgRadius = (p.radius + p.tipRadius) / 2
      dummy.scale.set(avgRadius, dist, avgRadius)
      dummy.updateMatrix()

      meshRef.current!.setMatrixAt(i, dummy.matrix)
    }

    meshRef.current.instanceMatrix.needsUpdate = true
    meshRef.current.count = count
  }, [supports, supportsEnabled, count, dummy, dirVec, upVec, modelOffsetY])

  if (count === 0) return null

  return (
    <instancedMesh
      ref={meshRef}
      args={[coneGeo, undefined, Math.max(count, 1)]}
      frustumCulled={false}
    >
      <meshStandardMaterial
        color="#ff9100"
        opacity={0.5}
        transparent
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </instancedMesh>
  )
}