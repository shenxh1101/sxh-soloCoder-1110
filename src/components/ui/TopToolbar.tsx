import { useRef, useState, useCallback } from 'react';
import { Upload, Film, ChevronDown } from 'lucide-react';
import GIF from 'gif.js';
import { usePrintStore } from '../../store/usePrintStore';
import { parseSTLFromFile } from '../../utils/stlParser';
import type { STLModel, LayerSlice } from '../../utils/types';

function generateCubeModel(): STLModel {
  const s = 0.5;
  const faceVertices: [number, number, number][][] = [
    [[-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s]],
    [[s, -s, -s], [-s, -s, -s], [-s, s, -s], [s, s, -s]],
    [[-s, s, s], [s, s, s], [s, s, -s], [-s, s, -s]],
    [[-s, -s, -s], [s, -s, -s], [s, -s, s], [-s, -s, s]],
    [[s, -s, s], [s, -s, -s], [s, s, -s], [s, s, s]],
    [[-s, -s, -s], [-s, -s, s], [-s, s, s], [-s, s, -s]],
  ];

  const triangleCount = 12;
  const vertices = new Float32Array(triangleCount * 9);
  const normals = new Float32Array(triangleCount * 3);
  const indices = new Uint32Array(triangleCount * 3);

  let vi = 0;
  for (let f = 0; f < 6; f++) {
    const [a, b, c, d] = faceVertices[f];
    const triVerts: [number, number, number][] = [
      [a[0], a[1], a[2]], [b[0], b[1], b[2]], [c[0], c[1], c[2]],
      [a[0], a[1], a[2]], [c[0], c[1], c[2]], [d[0], d[1], d[2]],
    ];
    for (let t = 0; t < 2; t++) {
      const v0 = triVerts[t * 3];
      const v1 = triVerts[t * 3 + 1];
      const v2 = triVerts[t * 3 + 2];
      const ux = v1[0] - v0[0], uy = v1[1] - v0[1], uz = v1[2] - v0[2];
      const vx = v2[0] - v0[0], vy = v2[1] - v0[1], vz = v2[2] - v0[2];
      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      const triIdx = f * 2 + t;
      normals[triIdx * 3] = nx / len;
      normals[triIdx * 3 + 1] = ny / len;
      normals[triIdx * 3 + 2] = nz / len;
      for (let j = 0; j < 3; j++) {
        const p = triVerts[t * 3 + j];
        vertices[vi * 3] = p[0];
        vertices[vi * 3 + 1] = p[1];
        vertices[vi * 3 + 2] = p[2];
        indices[vi] = vi;
        vi++;
      }
    }
  }

  return {
    vertices,
    normals,
    triangles: indices,
    boundingBox: { min: [-s, -s, -s], max: [s, s, s], size: [1, 1, 1], center: [0, 0, 0] },
    vertexCount: triangleCount * 3,
  };
}

function generateSphereModel(subdivisions: number = 2): STLModel {
  const t = (1 + Math.sqrt(5)) / 2;
  const rawVertices: [number, number, number][] = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
    [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
    [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
  ];

  const normalizedVertices = rawVertices.map((v) => {
    const len = Math.sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2) || 1;
    return [v[0] / len, v[1] / len, v[2] / len] as [number, number, number];
  });

  const rawIndices = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];

  let faces = rawIndices as number[][];
  for (let s = 0; s < subdivisions; s++) {
    const newFaces: number[][] = [];
    const midPointCache = new Map<string, number>();

    function getMidPoint(i1: number, i2: number): number {
      const key = Math.min(i1, i2) + '_' + Math.max(i1, i2);
      if (midPointCache.has(key)) return midPointCache.get(key)!;
      const p1 = normalizedVertices[i1];
      const p2 = normalizedVertices[i2];
      const mx = (p1[0] + p2[0]) / 2;
      const my = (p1[1] + p2[1]) / 2;
      const mz = (p1[2] + p2[2]) / 2;
      const len = Math.sqrt(mx * mx + my * my + mz * mz) || 1;
      normalizedVertices.push([mx / len, my / len, mz / len]);
      const idx = normalizedVertices.length - 1;
      midPointCache.set(key, idx);
      return idx;
    }

    for (const [a, b, c] of faces) {
      const ab = getMidPoint(a, b);
      const bc = getMidPoint(b, c);
      const ca = getMidPoint(c, a);
      newFaces.push([a, ab, ca]);
      newFaces.push([b, bc, ab]);
      newFaces.push([c, ca, bc]);
      newFaces.push([ab, bc, ca]);
    }
    faces = newFaces;
  }

  const triangleCount = faces.length;
  const vertices = new Float32Array(triangleCount * 9);
  const normalsArr = new Float32Array(triangleCount * 3);
  const indices = new Uint32Array(triangleCount * 3);

  let vi = 0;
  for (const [a, b, c] of faces) {
    const v0 = normalizedVertices[a];
    const v1 = normalizedVertices[b];
    const v2 = normalizedVertices[c];
    const ux = v1[0] - v0[0], uy = v1[1] - v0[1], uz = v1[2] - v0[2];
    const vx = v2[0] - v0[0], vy = v2[1] - v0[1], vz = v2[2] - v0[2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    normalsArr[vi / 3 * 3] = nx / len;
    normalsArr[vi / 3 * 3 + 1] = ny / len;
    normalsArr[vi / 3 * 3 + 2] = nz / len;

    for (const p of [v0, v1, v2]) {
      vertices[vi * 3] = p[0];
      vertices[vi * 3 + 1] = p[1];
      vertices[vi * 3 + 2] = p[2];
      indices[vi] = vi;
      vi++;
    }
  }

  return {
    vertices,
    normals: normalsArr,
    triangles: indices,
    boundingBox: { min: [-1, -1, -1], max: [1, 1, 1], size: [2, 2, 2], center: [0, 0, 0] },
    vertexCount: triangleCount * 3,
  };
}

function generatePyramidModel(): STLModel {
  const s = 0.5;
  const h = 0.8;
  const vBase: [number, number, number][] = [
    [-s, -s, -h / 2], [s, -s, -h / 2], [s, s, -h / 2], [-s, s, -h / 2],
  ];
  const apex: [number, number, number] = [0, 0, h / 2];

  const triData: [number, number, number][][] = [
    [vBase[0], vBase[1], vBase[2]],
    [vBase[0], vBase[2], vBase[3]],
  ];
  for (let i = 0; i < 4; i++) {
    triData.push([vBase[i], vBase[(i + 1) % 4], apex]);
  }

  const triangleCount = triData.length;
  const vertices = new Float32Array(triangleCount * 9);
  const normalsArr = new Float32Array(triangleCount * 3);
  const indices = new Uint32Array(triangleCount * 3);

  let vi = 0;
  for (let t = 0; t < triangleCount; t++) {
    const [a, b, c] = triData[t];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    normalsArr[t * 3] = nx / len;
    normalsArr[t * 3 + 1] = ny / len;
    normalsArr[t * 3 + 2] = nz / len;

    for (const p of [a, b, c]) {
      vertices[vi * 3] = p[0];
      vertices[vi * 3 + 1] = p[1];
      vertices[vi * 3 + 2] = p[2];
      indices[vi] = vi;
      vi++;
    }
  }

  return {
    vertices,
    normals: normalsArr,
    triangles: indices,
    boundingBox: { min: [-s, -s, -h / 2], max: [s, s, h / 2], size: [2 * s, 2 * s, h], center: [0, 0, 0] },
    vertexCount: triangleCount * 3,
  };
}

function computeScale(bbox: STLModel['boundingBox']): number {
  const maxDim = Math.max(bbox.size[0], bbox.size[1], bbox.size[2]);
  if (maxDim <= 0) return 1;
  return 2.5 / maxDim;
}

function computeOffsetY(bbox: STLModel['boundingBox'], scale: number): number {
  return -(bbox.min[2] * scale);
}

function modelToTransferable(model: STLModel) {
  return {
    vertices: Array.from(model.vertices),
    triangles: Array.from(model.triangles),
  };
}

const presetOptions = [
  { label: '立方体', generator: generateCubeModel },
  { label: '球体', generator: () => generateSphereModel(2) },
  { label: '棱锥', generator: generatePyramidModel },
] as const;

export default function TopToolbar() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [slicing, setSlicing] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exporting, setExporting] = useState(false);

  const status = usePrintStore((s) => s.status);
  const setStlModel = usePrintStore((s) => s.setStlModel);
  const setStatus = usePrintStore((s) => s.setStatus);
  const setModelScale = usePrintStore((s) => s.setModelScale);
  const setModelOffsetY = usePrintStore((s) => s.setModelOffsetY);
  const setModelFileName = usePrintStore((s) => s.setModelFileName);
  const setSlices = usePrintStore((s) => s.setSlices);
  const regenerateSupports = usePrintStore((s) => s.regenerateSupports);

  function sliceWithWorker(model: STLModel, scale: number) {
    setSlicing(true);
    const worker = new Worker(
      new URL('../../workers/slicer.worker.ts', import.meta.url),
      { type: 'module' }
    );
    worker.onmessage = (e: MessageEvent) => {
      const { type, slices } = e.data;
      if (type === 'sliceComplete') {
        setSlices(slices as LayerSlice[]);
        regenerateSupports();
        setSlicing(false);
        worker.terminate();
      }
    };
    worker.onerror = () => {
      setSlicing(false);
      worker.terminate();
    };
    worker.postMessage({
      type: 'slice',
      ...modelToTransferable(model),
      layerHeight: 0.1,
      minZ: model.boundingBox.min[2],
      maxZ: model.boundingBox.max[2],
      modelScale: scale,
    });
  }

  async function handleFileUpload(file: File) {
    const model = await parseSTLFromFile(file);
    if (!model) return;
    const scale = computeScale(model.boundingBox);
    const offsetY = computeOffsetY(model.boundingBox, scale);
    setStlModel(model);
    setModelScale(scale);
    setModelOffsetY(offsetY);
    setModelFileName(file.name);
    setStatus('ready');
    sliceWithWorker(model, scale);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFileUpload(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function handlePresetSelect(generator: () => STLModel, label: string) {
    setPresetsOpen(false);
    const model = generator();
    const scale = computeScale(model.boundingBox);
    const offsetY = computeOffsetY(model.boundingBox, scale);
    setStlModel(model);
    setModelScale(scale);
    setModelOffsetY(offsetY);
    setModelFileName(`${label}.stl`);
    setStatus('ready');
    sliceWithWorker(model, scale);
  }

  const handleExportGif = useCallback(async () => {
    const canvas = document.querySelector('canvas');
    if (!canvas || status !== 'completed') return;

    setExporting(true);
    setExportProgress(0);

    const store = usePrintStore.getState();
    const layerCount = store.totalLayers;
    if (layerCount === 0) {
      setExporting(false);
      return;
    }

    const maxFrames = Math.min(layerCount, 100);
    const frameStep = Math.max(1, Math.floor(layerCount / maxFrames));

    const origLayer = store.currentLayer;
    const origStatus = store.status;
    const origPlatformH = store.platformHeight;

    store.setStatus('paused');

    const canvasWidth = Math.min(canvas.width, 960);
    const canvasHeight = Math.round((canvas.height / canvas.width) * canvasWidth);

    const offscreen = document.createElement('canvas');
    offscreen.width = canvasWidth;
    offscreen.height = canvasHeight;
    const ctx = offscreen.getContext('2d')!;

    const gif = new GIF({
      workers: 1,
      quality: 8,
      width: canvasWidth,
      height: canvasHeight,
      workerScript: '/gif.worker.js',
      repeat: 0,
      background: '#0a0e14',
    });

    const totalFrames = Math.min(layerCount, Math.ceil(layerCount / frameStep));
    let frameIndex = 0;

    await new Promise<void>((resolve, reject) => {
      gif.on('finished', (blob: Blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'sla_print_timelapse.gif';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        resolve();
      });

      gif.on('progress', (p: number) => {
        setExportProgress(50 + Math.round(p * 50));
      });

      function addNextFrame() {
        if (frameIndex >= layerCount || frameIndex >= maxFrames * frameStep) {
          gif.render();
          return;
        }

        const layerIndex = frameIndex;
        frameIndex += frameStep;

        const layerH = store.modelOffsetY + (layerIndex + 1) * store.layerHeight;

        store.setCurrentLayer(Math.min(layerIndex + 1, layerCount));
        store.setPlatformHeight(layerH);

        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            ctx.clearRect(0, 0, canvasWidth, canvasHeight);
            ctx.drawImage(canvas, 0, 0, canvasWidth, canvasHeight);

            gif.addFrame(offscreen, { delay: 10, copy: true });

            setExportProgress(Math.round((frameIndex / maxFrames / frameStep) * 50));

            setTimeout(addNextFrame, 50);
          });
        });
      }

      addNextFrame();
    });

    store.setCurrentLayer(origLayer);
    store.setPlatformHeight(origPlatformH);
    store.setCuringLayerIndex(-1);
    store.setStatus(origStatus);

    setExporting(false);
    setExportProgress(0);
  }, [status]);

  return (
    <div
      className="glass-panel flex items-center gap-4 px-5 py-3"
      style={{ position: 'absolute', top: 12, left: 12, right: 404, zIndex: 10 }}
    >
      <h1
        className="text-lg font-bold text-glow-cyan tracking-wider whitespace-nowrap"
        style={{ fontFamily: 'Rajdhani, sans-serif' }}
      >
        SLA 打印模拟器
      </h1>

      <div className="flex-1" />

      <button
        className="btn-primary text-sm"
        onClick={() => fileInputRef.current?.click()}
        disabled={slicing}
      >
        <Upload size={16} />
        <span>上传 STL</span>
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept=".stl"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="relative">
        <button
          className="btn-primary text-sm"
          onClick={() => setPresetsOpen(!presetsOpen)}
          disabled={slicing}
        >
          <span>预设模型</span>
          <ChevronDown size={14} />
        </button>
        {presetsOpen && (
          <div
            className="glass-panel absolute top-full mt-1 right-0 py-1 min-w-[120px] z-20"
          >
            {presetOptions.map((opt) => (
              <button
                key={opt.label}
                className="w-full text-left px-4 py-2 text-sm text-[#e8edf2] hover:bg-[rgba(0,229,255,0.1)] transition-colors"
                onClick={() => handlePresetSelect(opt.generator, opt.label)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <button
        className="btn-primary text-sm"
        disabled={status !== 'completed' || exporting}
        onClick={handleExportGif}
      >
        <Film size={16} />
        <span>{exporting ? `导出中 ${exportProgress}%` : '导出 GIF'}</span>
      </button>

      {slicing && (
        <span className="text-xs text-[#00e5ff] animate-pulse">切片计算中…</span>
      )}
    </div>
  );
}