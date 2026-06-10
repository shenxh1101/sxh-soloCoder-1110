import { create } from 'zustand';
import type { LayerSlice, PrintJob, SupportPillar, STLModel } from '../utils/types';
import { generateSupports } from '../utils/supportGenerator';

interface PrintStore extends PrintJob {
  stlModel: STLModel | null;

  setStlModel: (model: STLModel | null) => void;
  setSlices: (slices: LayerSlice[]) => void;
  setSupports: (supports: SupportPillar[]) => void;
  setStatus: (status: PrintJob['status']) => void;
  setCurrentLayer: (layer: number) => void;
  setSpeed: (speed: number) => void;
  setSupportsEnabled: (enabled: boolean) => void;
  setSupportDensity: (density: number) => void;
  setModelFileName: (name: string) => void;
  setModelScale: (scale: number) => void;
  incrementLayer: () => void;
  reset: () => void;
  updateProgress: () => void;
  updateTime: (deltaMs: number) => void;
  startPrint: () => void;
  pausePrint: () => void;
  resumePrint: () => void;
  completePrint: () => void;
  regenerateSupports: () => void;

  platformHeight: number;
  setPlatformHeight: (h: number) => void;
  curingLayerIndex: number;
  setCuringLayerIndex: (idx: number) => void;
  autoRotate: boolean;
  setAutoRotate: (rotate: boolean) => void;
}

const initialState: PrintJob = {
  status: 'idle',
  modelLoaded: false,
  slices: [],
  supports: [],
  currentLayer: 0,
  totalLayers: 0,
  layerHeight: 0.1,
  speed: 2,
  progress: 0,
  estimatedTimeRemaining: 0,
  startTime: null,
  elapsedTime: 0,
  supportsEnabled: true,
  supportDensity: 0.5,
  modelScale: 1,
  modelFileName: '',
};

export const usePrintStore = create<PrintStore>((set, get) => ({
  ...initialState,
  stlModel: null,

  setStlModel: (model) => set({ stlModel: model, modelLoaded: model !== null }),

  setSlices: (slices) =>
    set({
      slices,
      totalLayers: slices.length,
    }),

  setSupports: (supports) => set({ supports }),

  setStatus: (status) => set({ status }),

  setCurrentLayer: (layer) => set({ currentLayer: layer }),

  setSpeed: (speed) => set({ speed }),

  setSupportsEnabled: (enabled) => set({ supportsEnabled: enabled }),

  setSupportDensity: (density) => set({ supportDensity: density }),

  setModelFileName: (name) => set({ modelFileName: name }),

  setModelScale: (scale) => set({ modelScale: scale }),

  incrementLayer: () => {
    const { currentLayer, totalLayers } = get();
    if (currentLayer < totalLayers) {
      set({ currentLayer: currentLayer + 1 });
    }
  },

  reset: () => {
    set({
      ...initialState,
      stlModel: null,
      platformHeight: 3,
      curingLayerIndex: -1,
      autoRotate: true,
    });
  },

  updateProgress: () => {
    const { currentLayer, totalLayers, slices, speed } = get();
    if (totalLayers === 0) {
      set({ progress: 0, estimatedTimeRemaining: 0 });
      return;
    }
    const progress = Math.round((currentLayer / totalLayers) * 100);
    const remainingLayers = totalLayers - currentLayer;
    const timePerLayer = 1.5 / speed;
    const estimatedTimeRemaining = Math.round(remainingLayers * timePerLayer);

    set({ progress, estimatedTimeRemaining });
  },

  updateTime: (deltaMs) => {
    const { status } = get();
    if (status === 'printing') {
      set((state) => ({ elapsedTime: state.elapsedTime + deltaMs / 1000 }));
    }
  },

  startPrint: () => {
    set({
      status: 'printing',
      currentLayer: 0,
      progress: 0,
      elapsedTime: 0,
      startTime: Date.now(),
      platformHeight: 0,
      curingLayerIndex: -1,
    });
  },

  pausePrint: () => {
    set({ status: 'paused' });
  },

  resumePrint: () => {
    set({ status: 'printing' });
  },

  completePrint: () => {
    const { totalLayers } = get();
    set({
      status: 'completed',
      currentLayer: totalLayers,
      progress: 100,
      estimatedTimeRemaining: 0,
    });
  },

  regenerateSupports: () => {
    const { slices, layerHeight, supportDensity, supportsEnabled } = get();
    if (!supportsEnabled) {
      set({ supports: [] });
      return;
    }
    const supports = generateSupports(slices, layerHeight, supportDensity);
    set({ supports });
  },

  platformHeight: 3,
  setPlatformHeight: (h) => set({ platformHeight: h }),
  curingLayerIndex: -1,
  setCuringLayerIndex: (idx) => set({ curingLayerIndex: idx }),
  autoRotate: true,
  setAutoRotate: (rotate) => set({ autoRotate: rotate }),
}));