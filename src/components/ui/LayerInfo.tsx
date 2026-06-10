import { usePrintStore } from '../../store/usePrintStore';

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function LayerInfo() {
  const currentLayer = usePrintStore((s) => s.currentLayer);
  const totalLayers = usePrintStore((s) => s.totalLayers);
  const estimatedTimeRemaining = usePrintStore((s) => s.estimatedTimeRemaining);

  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="flex flex-col items-center">
        <span className="stat-value">
          {currentLayer}
          <span className="text-base text-[#556677]"> / {totalLayers}</span>
        </span>
        <span className="stat-label">当前层数</span>
      </div>
      <div className="flex flex-col items-center">
        <span className="stat-value">{formatTime(estimatedTimeRemaining)}</span>
        <span className="stat-label">预计剩余</span>
      </div>
    </div>
  );
}