import { Canvas } from '@react-three/fiber'
import { OrbitControls, Grid } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import { usePrintStore } from '../../store/usePrintStore'
import { PrinterModel } from './PrinterModel'
import { PrintModel } from './PrintModel'
import { CuredLayers } from './CuredLayers'
import { SupportStructures } from './SupportStructures'
import { SceneLighting } from './SceneLighting'
import { PrintSimulation } from './PrintSimulation'

export function Scene() {
  const status = usePrintStore((s) => s.status)
  const autoRotate = usePrintStore((s) => s.autoRotate)

  const enableOrbit = status === 'idle' || status === 'completed'

  return (
    <Canvas
      style={{ width: '100%', height: '100%' }}
      camera={{ position: [7, 5, 7], fov: 45 }}
      gl={{ antialias: true, alpha: false }}
      shadows="soft"
    >
      <color attach="background" args={['#080810']} />

      <SceneLighting />
      <PrinterModel />
      <PrintModel />
      <CuredLayers />
      <SupportStructures />
      <PrintSimulation />

      <Grid
        position={[0, -2.01, 0]}
        args={[24, 24]}
        cellSize={1}
        cellThickness={0.5}
        cellColor="#151530"
        sectionSize={4}
        sectionThickness={1.2}
        sectionColor="#222250"
        fadeDistance={30}
        infiniteGrid
      />

      <OrbitControls
        enabled={enableOrbit}
        enableDamping
        dampingFactor={0.08}
        autoRotate={enableOrbit ? autoRotate : false}
        autoRotateSpeed={1.2}
        minDistance={3}
        maxDistance={18}
        maxPolarAngle={Math.PI / 2.2}
        target={[0, 1.5, 0]}
      />

      <EffectComposer>
        <Bloom
          luminanceThreshold={0.5}
          luminanceSmoothing={0.9}
          intensity={0.6}
          mipmapBlur
        />
        <Vignette darkness={0.35} eskil={false} />
      </EffectComposer>
    </Canvas>
  )
}