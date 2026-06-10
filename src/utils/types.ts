export type PrintStatus = 'idle' | 'ready' | 'printing' | 'paused' | 'completed';

export interface Point2D {
  x: number;
  y: number;
}

export interface Polygon2D {
  points: Point2D[];
}

export interface LayerSlice {
  index: number;
  height: number;
  polygons: Polygon2D[];
  hasOverhang: boolean;
}

export interface SupportPillar {
  id: string;
  basePosition: [number, number, number];
  topPosition: [number, number, number];
  radius: number;
  tipRadius: number;
}

export interface STLModel {
  vertices: Float32Array;
  normals: Float32Array;
  triangles: Uint32Array;
  boundingBox: {
    min: [number, number, number];
    max: [number, number, number];
    size: [number, number, number];
    center: [number, number, number];
  };
  vertexCount: number;
}

export interface PrintJob {
  status: PrintStatus;
  modelLoaded: boolean;
  slices: LayerSlice[];
  supports: SupportPillar[];
  currentLayer: number;
  totalLayers: number;
  layerHeight: number;
  speed: number;
  progress: number;
  estimatedTimeRemaining: number;
  startTime: number | null;
  elapsedTime: number;
  supportsEnabled: boolean;
  supportDensity: number;
  modelScale: number;
  modelFileName: string;
}

export interface GifExportState {
  exporting: boolean;
  progress: number;
}

export type Triangle3D = {
  v0: [number, number, number];
  v1: [number, number, number];
  v2: [number, number, number];
};