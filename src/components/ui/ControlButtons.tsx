import { Play, Pause, SkipForward, RotateCcw } from 'lucide-react';
import { usePrintStore } from '../../store/usePrintStore';

export default function ControlButtons() {
  const status = usePrintStore((s) => s.status);
  const startPrint = usePrintStore((s) => s.startPrint);
  const pausePrint = usePrintStore((s) => s.pausePrint);
  const resumePrint = usePrintStore((s) => s.resumePrint);
  const reset = usePrintStore((s) => s.reset);

  return (
    <div className="flex flex-wrap gap-2">
      {status === 'ready' && (
        <button className="btn-success" onClick={startPrint}>
          <Play size={16} />
          <span>开始打印</span>
        </button>
      )}
      {status === 'printing' && (
        <button className="btn-amber" onClick={pausePrint}>
          <Pause size={16} />
          <span>暂停</span>
        </button>
      )}
      {status === 'paused' && (
        <button className="btn-success" onClick={resumePrint}>
          <SkipForward size={16} />
          <span>继续打印</span>
        </button>
      )}
      {(status === 'printing' || status === 'paused' || status === 'completed') && (
        <button className="btn-danger" onClick={reset}>
          <RotateCcw size={16} />
          <span>重置</span>
        </button>
      )}
    </div>
  );
}