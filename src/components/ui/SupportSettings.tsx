import * as Slider from '@radix-ui/react-slider';
import { usePrintStore } from '../../store/usePrintStore';

export default function SupportSettings() {
  const supportsEnabled = usePrintStore((s) => s.supportsEnabled);
  const supportDensity = usePrintStore((s) => s.supportDensity);
  const setSupportsEnabled = usePrintStore((s) => s.setSupportsEnabled);
  const setSupportDensity = usePrintStore((s) => s.setSupportDensity);

  return (
    <div className="glass-panel p-4 space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-[#e8edf2]">支撑结构</span>
        <button
          type="button"
          role="switch"
          aria-checked={supportsEnabled}
          onClick={() => setSupportsEnabled(!supportsEnabled)}
          className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200"
          style={{
            background: supportsEnabled ? 'rgba(0,229,255,0.3)' : 'rgba(255,255,255,0.08)',
            border: supportsEnabled ? '1px solid rgba(0,229,255,0.5)' : '1px solid rgba(255,255,255,0.1)',
          }}
        >
          <span
            className="inline-block h-4 w-4 transform rounded-full transition-transform duration-200"
            style={{
              transform: supportsEnabled ? 'translateX(22px)' : 'translateX(4px)',
              background: supportsEnabled ? '#00e5ff' : '#556677',
              boxShadow: supportsEnabled ? '0 0 6px rgba(0,229,255,0.5)' : 'none',
            }}
          />
        </button>
      </div>
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="stat-label">支撑密度</span>
          <span
            className="text-sm font-semibold"
            style={{ color: '#00e5ff', fontFamily: 'Rajdhani, sans-serif' }}
          >
            {Math.round(supportDensity * 100)}%
          </span>
        </div>
        <Slider.Root
          className="relative flex items-center select-none touch-none w-full h-5"
          value={[supportDensity]}
          onValueChange={([v]) => setSupportDensity(v)}
          min={0}
          max={1}
          step={0.05}
          disabled={!supportsEnabled}
        >
          <Slider.Track className="relative grow rounded-full h-1.5" style={{ background: 'rgba(255,255,255,0.08)' }}>
            <Slider.Range
              className="absolute h-full rounded-full"
              style={{ background: '#00e5ff', boxShadow: '0 0 8px rgba(0,229,255,0.4)' }}
            />
          </Slider.Track>
          <Slider.Thumb
            className="block w-4 h-4 rounded-full cursor-pointer focus:outline-none"
            style={{
              background: '#00e5ff',
              boxShadow: '0 0 10px rgba(0,229,255,0.5)',
              opacity: supportsEnabled ? 1 : 0.4,
            }}
          />
        </Slider.Root>
      </div>
    </div>
  );
}