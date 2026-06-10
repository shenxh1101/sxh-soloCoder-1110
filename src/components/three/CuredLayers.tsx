import { useRef, useMemo, useEffect } from 'react'
import * as THREE from 'three'
import { usePrintStore } from '../../store/usePrintStore'
import type { Polygon2D } from '../../utils/types'

function createPolygonShape(polygons: Polygon2D[]): THREE.Shape[] {
  const shapes: THREE.Shape[] = []

  for (const poly of polygons) {
    if (poly.points.length < 3) continue

    const shape = new THREE.Shape()
    shape.moveTo(poly.points[0].x, poly.points[0].y)
    for (let i = 1; i < poly.points.length; i++) {
      shape.lineTo(poly.points[i].x, poly.points[i].y)
    }
    shape.closePath()
    shapes.push(shape)
  }

  return shapes
}

function mergeShapeGeometries(shapes: THREE.Shape[]): THREE.BufferGeometry {
  if (shapes.length === 0) {
    return new THREE.BufferGeometry()
  }

  if (shapes.length === 1) {
    return new THREE.ShapeGeometry(shapes[0])
  }

  const geometries = shapes.map((s) => new THREE.ShapeGeometry(s))

  const positions: number[] = []
  const normals: number[] = []
  const indices: number[] = []
  let vertexOffset = 0

  for (const geo of geometries) {
    const posAttr = geo.getAttribute('position')
    const normAttr = geo.getAttribute('normal')
    const idxAttr = geo.index

    for (let i = 0; i < posAttr.count; i++) {
      positions.push(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i))
      normals.push(normAttr.getX(i), normAttr.getY(i), normAttr.getZ(i))
    }

    if (idxAttr) {
      for (let i = 0; i < idxAttr.count; i++) {
        indices.push(idxAttr.getX(i) + vertexOffset)
      }
    } else {
      for (let i = 0; i < posAttr.count; i++) {
        indices.push(i + vertexOffset)
      }
    }

    vertexOffset += posAttr.count
  }

  geometries.forEach((g) => g.dispose())

  const merged = new THREE.BufferGeometry()
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  merged.setIndex(indices)
  merged.computeBoundingSphere()

  return merged
}

interface LayerMeshProps {
  layerIndex: number
  height: number
  polygons: Polygon2D[]
  showGlow: boolean
}

function LayerMesh({ layerIndex, height, polygons, showGlow }: LayerMeshProps) {
  const meshRef = useRef<THREE.Mesh>(null)
  const materialRef = useRef<THREE.MeshStandardMaterial>(null)
  const glowTimerRef = useRef(0)
  const isActiveRef = useRef(false)
  const scaleRef = useRef(0)

  const geometry = useMemo(() => {
    const shapes = createPolygonShape(polygons)
    return mergeShapeGeometries(shapes)
  }, [polygons])

  useEffect(() => {
    if (showGlow && !isActiveRef.current) {
      isActiveRef.current = true
      glowTimerRef.current = 0
      scaleRef.current = 0
    }
  }, [showGlow])

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      position={[0, height, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <meshStandardMaterial
        ref={materialRef}
        color="#b388ff"
        emissive="#b388ff"
        emissiveIntensity={0.4}
        opacity={0.6}
        transparent
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  )
}

export function CuredLayers() {
  const slices = usePrintStore((s) => s.slices)
  const currentLayer = usePrintStore((s) => s.currentLayer)
  const curingLayerIndex = usePrintStore((s) => s.curingLayerIndex)
  const status = usePrintStore((s) => s.status)

  if (status === 'idle' || status === 'ready' || slices.length === 0) {
    return null
  }

  const visibleLayers = slices.slice(0, currentLayer)

  return (
    <group>
      {visibleLayers.map((slice) => (
        <LayerMesh
          key={`layer-${slice.index}`}
          layerIndex={slice.index}
          height={slice.height}
          polygons={slice.polygons}
          showGlow={slice.index === curingLayerIndex}
        />
      ))}
    </group>
  )
}