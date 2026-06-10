import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { usePrintStore } from '../../store/usePrintStore'

type SimPhase = 'idle' | 'dip' | 'rising' | 'curing'

export function PrintSimulation() {
  const phaseRef = useRef<SimPhase>('idle')
  const cureTimerRef = useRef(0)
  const targetHRef = useRef(0)
  const prevStatusRef = useRef<string>('idle')

  useFrame((_, delta) => {
    const store = usePrintStore.getState()
    const dt = Math.min(delta, 0.1)

    if (store.status !== 'printing') {
      if (prevStatusRef.current === 'printing') {
        phaseRef.current = 'idle'
      }
      prevStatusRef.current = store.status
      return
    }
    prevStatusRef.current = store.status

    if (phaseRef.current === 'idle') {
      phaseRef.current = 'dip'
    }

    const speed = store.speed
    const layerHeight = store.layerHeight
    const totalLayers = store.totalLayers
    const curLayer = store.currentLayer
    const modelOffsetY = store.modelOffsetY

    if (phaseRef.current === 'dip') {
      const curH = store.platformHeight
      const dipTarget = modelOffsetY
      if (curH <= dipTarget + 0.001) {
        store.setPlatformHeight(dipTarget)
        phaseRef.current = 'rising'
        targetHRef.current = modelOffsetY + layerHeight
        store.setCurrentLayer(0)
        return
      }
      store.setPlatformHeight(Math.max(dipTarget, curH - dt * 3 * speed))
      return
    }

    if (phaseRef.current === 'rising') {
      const curH = store.platformHeight
      if (curH >= targetHRef.current - 0.0005) {
        store.setPlatformHeight(targetHRef.current)
        store.setCuringLayerIndex(curLayer)
        phaseRef.current = 'curing'
        cureTimerRef.current = 0
        return
      }
      store.setPlatformHeight(Math.min(targetHRef.current, curH + dt * speed * 0.8))
      return
    }

    if (phaseRef.current === 'curing') {
      cureTimerRef.current += dt
      if (cureTimerRef.current >= 0.5 / speed) {
        store.setCuringLayerIndex(-1)

        const nextLayer = curLayer + 1
        store.setCurrentLayer(nextLayer)
        store.updateProgress()

        if (nextLayer >= totalLayers) {
          store.completePrint()
          phaseRef.current = 'idle'
          return
        }

        targetHRef.current = modelOffsetY + layerHeight * (nextLayer + 1)
        phaseRef.current = 'rising'
      }
    }
  })

  return null
}