import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Edges } from '@react-three/drei'
import * as THREE from 'three'
import { usePrintStore } from '../../store/usePrintStore'

function VatBox() {
  return (
    <group>
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[4, 0.3, 4]} />
        <meshPhysicalMaterial
          color="#7c4dff"
          metalness={0}
          roughness={0.1}
          transmission={0.9}
          ior={1.5}
          thickness={0.3}
          transparent
          opacity={0.3}
          envMapIntensity={0.5}
        />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[4.02, 0.32, 4.02]} />
        <meshBasicMaterial color="#7c4dff" wireframe transparent opacity={0.15} />
      </mesh>
      <Edges
        position={[0, 0, 0]}
        scale={[4, 0.3, 4]}
        color="#9e7dff"
        threshold={15}
      />
    </group>
  )
}

function ResinLiquid() {
  return (
    <mesh position={[0, 0.05, 0]} receiveShadow>
      <boxGeometry args={[3.8, 0.15, 3.8]} />
      <meshPhysicalMaterial
        color="#7c4dff"
        metalness={0}
        roughness={0.15}
        transparent
        opacity={0.85}
        emissive="#7c4dff"
        emissiveIntensity={0.3}
      />
    </mesh>
  )
}

function BuildPlatform() {
  const platformHeight = usePrintStore((s) => s.platformHeight)

  return (
    <group position={[0, platformHeight, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[2.5, 0.15, 2.5]} />
        <meshStandardMaterial
          color="#8899aa"
          metalness={0.8}
          roughness={0.3}
        />
      </mesh>
      <Edges
        scale={[2.5, 0.15, 2.5]}
        color="#aabbcc"
        threshold={15}
      />
    </group>
  )
}

function ZAxisScrew() {
  const topY = 5
  const bottomY = 0
  const height = topY - bottomY
  const centerY = (topY + bottomY) / 2

  return (
    <group position={[2, 0, 1.5]}>
      <mesh position={[0, centerY, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.08, height, 32]} />
        <meshStandardMaterial
          color="#c0c0d0"
          metalness={0.9}
          roughness={0.2}
        />
      </mesh>
      <mesh position={[0, centerY, 0]}>
        <cylinderGeometry args={[0.095, 0.095, height, 32]} />
        <meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.06} />
      </mesh>
    </group>
  )
}

function ZAxisRail() {
  const topY = 5
  const bottomY = 0
  const height = topY - bottomY
  const centerY = (topY + bottomY) / 2

  return (
    <mesh position={[2, centerY, -1.5]} castShadow>
      <cylinderGeometry args={[0.06, 0.06, height, 32]} />
      <meshStandardMaterial
        color="#555566"
        metalness={0.85}
        roughness={0.25}
      />
    </mesh>
  )
}

function ProjectorLens() {
  const intensityRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    if (intensityRef.current) {
      const mat = intensityRef.current.material as THREE.MeshStandardMaterial
      const pulse = 1 + Math.sin(clock.elapsedTime * 3) * 0.15
      mat.emissiveIntensity = 2 * pulse
    }
  })

  return (
    <group position={[0, -0.5, 0]}>
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[0.4, 0.4, 0.3, 32]} />
        <meshStandardMaterial
          color="#00e5ff"
          emissive="#00e5ff"
          emissiveIntensity={2}
          metalness={0.1}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[0, -0.1, 0]}>
        <cylinderGeometry args={[0.55, 0.55, 0.08, 32]} />
        <meshStandardMaterial
          color="#111122"
          metalness={0.6}
          roughness={0.5}
        />
      </mesh>
      <pointLight
        position={[0, 0.3, 0]}
        color="#00e5ff"
        intensity={3}
        distance={3}
      />
    </group>
  )
}

function BaseFrame() {
  const frameWidth = 4.4
  const frameDepth = 4.4
  const baseY = -2
  const topY = 5
  const frameHeight = topY - baseY

  const bars = useMemo(() => {
    const halfW = frameWidth / 2
    const halfD = frameDepth / 2
    const barThickness = 0.08
    const barWidth = 0.15

    const cornerPosts: [number, number, number][] = [
      [-halfW, baseY + frameHeight / 2, -halfD],
      [halfW, baseY + frameHeight / 2, -halfD],
      [-halfW, baseY + frameHeight / 2, halfD],
      [halfW, baseY + frameHeight / 2, halfD],
    ]

    return { cornerPosts, barThickness, barWidth, frameHeight, halfW, halfD, baseY, topY, frameWidth, frameDepth }
  }, [])

  return (
    <group>
      {bars.cornerPosts.map((pos, i) => (
        <mesh key={`post-${i}`} position={pos} castShadow>
          <boxGeometry args={[bars.barThickness, bars.frameHeight, bars.barThickness]} />
          <meshStandardMaterial
            color="#2a2a3a"
            metalness={0.7}
            roughness={0.4}
          />
        </mesh>
      ))}

      <mesh position={[0, bars.baseY, 0]} receiveShadow>
        <boxGeometry args={[bars.frameWidth + 0.3, 0.12, bars.frameDepth + 0.3]} />
        <meshStandardMaterial
          color="#1a1a2a"
          metalness={0.6}
          roughness={0.5}
        />
      </mesh>

      <mesh position={[0, bars.topY, 0]}>
        <boxGeometry args={[bars.frameWidth + 0.1, 0.08, bars.frameDepth + 0.1]} />
        <meshStandardMaterial
          color="#252535"
          metalness={0.7}
          roughness={0.4}
        />
      </mesh>

      <mesh position={[-bars.halfW, bars.topY, -bars.halfD]}>
        <boxGeometry args={[bars.frameWidth, 0.08, bars.barThickness]} />
        <meshStandardMaterial color="#2a2a3a" metalness={0.7} roughness={0.4} />
      </mesh>
      <mesh position={[-bars.halfW, bars.topY, bars.halfD]}>
        <boxGeometry args={[bars.frameWidth, 0.08, bars.barThickness]} />
        <meshStandardMaterial color="#2a2a3a" metalness={0.7} roughness={0.4} />
      </mesh>
      <mesh position={[-bars.halfW, bars.topY, 0]}>
        <boxGeometry args={[bars.barThickness, 0.08, bars.frameDepth]} />
        <meshStandardMaterial color="#2a2a3a" metalness={0.7} roughness={0.4} />
      </mesh>
      <mesh position={[bars.halfW, bars.topY, 0]}>
        <boxGeometry args={[bars.barThickness, 0.08, bars.frameDepth]} />
        <meshStandardMaterial color="#2a2a3a" metalness={0.7} roughness={0.4} />
      </mesh>
    </group>
  )
}

export function PrinterModel() {
  return (
    <group>
      <VatBox />
      <ResinLiquid />
      <BuildPlatform />
      <ZAxisScrew />
      <ZAxisRail />
      <ProjectorLens />
      <BaseFrame />
    </group>
  )
}