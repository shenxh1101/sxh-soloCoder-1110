import { Scene } from './components/three/Scene';
import TopToolbar from './components/ui/TopToolbar';
import ControlPanel from './components/ui/ControlPanel';

export default function App() {
  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      <Scene />

      <TopToolbar />

      <div
        style={{
          position: 'absolute',
          top: 12,
          right: 12,
          bottom: 12,
          zIndex: 10,
        }}
      >
        <ControlPanel />
      </div>
    </div>
  );
}