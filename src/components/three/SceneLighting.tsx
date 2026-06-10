import { Environment } from '@react-three/drei'

export function SceneLighting() {
  return (
    <>
      <ambientLight intensity={0.3} color="#ccccdd" />

      <directionalLight
        position={[4, 8, 4]}
        intensity={2}
        color="#8a9bff"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-far={30}
        shadow-camera-near={0.5}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
      />

      <pointLight
        position={[0, -0.2, 0]}
        color="#00e5ff"
        intensity={3}
        distance={6}
        decay={1.5}
      />

      <spotLight
        position={[0, 8, 0]}
        angle={0.5}
        penumbra={0.5}
        intensity={1}
        color="#ffffff"
        castShadow
      />

      <Environment preset="city" environmentIntensity={0.4} />
    </>
  )
}