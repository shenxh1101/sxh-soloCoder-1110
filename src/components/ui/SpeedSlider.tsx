import * as Slider from '@radix-ui/react-slider';
import { usePrintStore } from '../../store/usePrintStore';

export default function SpeedSlider() {
  const speed = usePrintStore((s) => s.speed);
  const setSpeed = usePrintStore((s) => s.setSpeed);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="stat-label">打印速度</span>
        <span
          className="text-sm font-semibold"
          style={{ color: '#00e5ff', fontFamily: 'Rajdhani, sans-serif' }}
        >
          x{speed.toFixed(1)}
        </span>
      </div>
      <Slider.Root
        className="relative flex items-center select-none touch-none w-full h-5"
        value={[speed]}
        onValueChange={([v]) => setSpeed(v)}
        min={0.5}
        max={5}
        step={0.5}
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
          }}
        />
      </Slider.Root>
    </div>
  );
}