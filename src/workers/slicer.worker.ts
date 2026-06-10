import { extractTrianglesFromSTL, sliceModel } from '../utils/slicer';

interface SlicerRequest {
  type: 'slice';
  vertices: number[];
  triangles: number[];
  layerHeight: number;
  minZ: number;
  maxZ: number;
  modelScale: number;
}

self.onmessage = (e: MessageEvent<SlicerRequest>) => {
  const { type, vertices, triangles, layerHeight, minZ, maxZ, modelScale } = e.data;

  if (type === 'slice') {
    const vertsArr = new Float32Array(vertices);
    const trisArr = new Uint32Array(triangles);

    const triData = extractTrianglesFromSTL(vertsArr, trisArr);

    const scaledTriangles = triData.map((t) => ({
      v0: [t.v0[0] * modelScale, t.v0[1] * modelScale, t.v0[2] * modelScale] as [number, number, number],
      v1: [t.v1[0] * modelScale, t.v1[1] * modelScale, t.v1[2] * modelScale] as [number, number, number],
      v2: [t.v2[0] * modelScale, t.v2[1] * modelScale, t.v2[2] * modelScale] as [number, number, number],
    }));

    const scaledMinZ = minZ * modelScale;
    const scaledMaxZ = maxZ * modelScale;

    const slices = sliceModel(scaledTriangles, layerHeight, scaledMinZ, scaledMaxZ);

    const offset = -scaledMinZ;
    const relativeSlices = slices.map((s) => ({
      ...s,
      height: s.height + offset,
    }));

    self.postMessage({ type: 'sliceComplete', slices: relativeSlices, totalLayers: relativeSlices.length });
  }
};