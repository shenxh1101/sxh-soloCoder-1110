import { usePrintStore } from '../../store/usePrintStore';
import StatusIndicator from './StatusIndicator';
import ProgressRing from './ProgressRing';
import LayerInfo from './LayerInfo';
import SpeedSlider from './SpeedSlider';
import ControlButtons from './ControlButtons';
import SupportSettings from './SupportSettings';

function formatElapsed(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function ControlPanel() {
  const status = usePrintStore((s) => s.status);
  const modelLoaded = usePrintStore((s) => s.modelLoaded);
  const modelFileName = usePrintStore((s) => s.modelFileName);
  const progress = usePrintStore((s) => s.progress);
  const elapsedTime = usePrintStore((s) => s.elapsedTime);

  return (
    <div
      className="glass-panel flex flex-col gap-5 p-6 overflow-y-auto custom-scrollbar"
      style={{ width: 380 }}
    >
      {modelLoaded && modelFileName && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg" style={{ background: 'rgba(0,229,255,0.06)', border: '1px solid rgba(0,229,255,0.15)' }}>
          <span className="text-xs text-[#8899aa] truncate font-medium" title={modelFileName}>
            {modelFileName}
          </span>
        </div>
      )}

      <StatusIndicator />

      {!modelLoaded && status === 'idle' ? (
        <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
          <span className="text-4xl">🖨️</span>
          <span className="text-sm text-[#8899aa]">请先加载 STL 模型</span>
        </div>
      ) : (
        <>
          <div className="flex justify-center">
            <ProgressRing progress={progress} size={130} />
          </div>

          <LayerInfo />

          <div className="flex flex-col items-center">
            <span className="stat-value">{formatElapsed(elapsedTime)}</span>
            <span className="stat-label">已用时间</span>
          </div>

          <SpeedSlider />

          <ControlButtons />

          <SupportSettings />
        </>
      )}
    </div>
  );
}