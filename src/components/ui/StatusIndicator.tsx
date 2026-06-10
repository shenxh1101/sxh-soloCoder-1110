import { usePrintStore } from '../../store/usePrintStore';
import { cn } from '../../lib/utils';
import type { PrintStatus } from '../../utils/types';

const statusConfig: Record<PrintStatus, { label: string; color: string; pulse: boolean }> = {
  idle: { label: '待机', color: '#556677', pulse: false },
  ready: { label: '就绪', color: '#00e5ff', pulse: false },
  printing: { label: '打印中', color: '#00e5ff', pulse: true },
  paused: { label: '已暂停', color: '#ff9100', pulse: false },
  completed: { label: '已完成', color: '#00e676', pulse: false },
};

export default function StatusIndicator() {
  const status = usePrintStore((s) => s.status);
  const config = statusConfig[status];

  return (
    <div className="flex items-center gap-3">
      <span
        className={cn('status-led', config.pulse && 'animate-pulse')}
        style={{ color: config.color, backgroundColor: config.color }}
      />
      <span
        className="text-sm font-medium uppercase tracking-wider"
        style={{ color: config.color, fontFamily: 'Rajdhani, sans-serif' }}
      >
        {config.label}
      </span>
    </div>
  );
}