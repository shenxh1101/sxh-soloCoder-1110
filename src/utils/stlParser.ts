import type { STLModel } from './types';

function parseFloat32LE(buffer: ArrayBuffer, offset: number): number {
  const view = new DataView(buffer);
  return view.getFloat32(offset, true);
}

function parseUint32LE(buffer: ArrayBuffer, offset: number): number {
  const view = new DataView(buffer);
  return view.getUint32(offset, true);
}

function parseUint16LE(buffer: ArrayBuffer, offset: number): number {
  const view = new DataView(buffer);
  return view.getUint16(offset, true);
}

export function parseBinarySTL(buffer: ArrayBuffer): STLModel {
  const headerSize = 80;
  const triangleCount = parseUint32LE(buffer, headerSize);
  const triangleSize = 50;

  const vertices = new Float32Array(triangleCount * 9);
  const normals = new Float32Array(triangleCount * 3);
  const triangles = new Uint32Array(triangleCount * 3);

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  for (let i = 0; i < triangleCount; i++) {
    const offset = headerSize + 4 + i * triangleSize;

    const nx = parseFloat32LE(buffer, offset);
    const ny = parseFloat32LE(buffer, offset + 4);
    const nz = parseFloat32LE(buffer, offset + 8);

    normals[i * 3] = nx;
    normals[i * 3 + 1] = ny;
    normals[i * 3 + 2] = nz;

    for (let j = 0; j < 3; j++) {
      const vOffset = offset + 12 + j * 12;
      const x = parseFloat32LE(buffer, vOffset);
      const y = parseFloat32LE(buffer, vOffset + 4);
      const z = parseFloat32LE(buffer, vOffset + 8);

      vertices[i * 9 + j * 3] = x;
      vertices[i * 9 + j * 3 + 1] = y;
      vertices[i * 9 + j * 3 + 2] = z;

      triangles[i * 3 + j] = i * 3 + j;

      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (z < minZ) minZ = z;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      if (z > maxZ) maxZ = z;
    }
  }

  const sizeX = maxX - minX;
  const sizeY = maxY - minY;
  const sizeZ = maxZ - minZ;

  return {
    vertices,
    normals,
    triangles,
    boundingBox: {
      min: [minX, minY, minZ],
      max: [maxX, maxY, maxZ],
      size: [sizeX, sizeY, sizeZ],
      center: [minX + sizeX / 2, minY + sizeY / 2, minZ + sizeZ / 2],
    },
    vertexCount: triangleCount * 3,
  };
}

function parseASCIISTL(data: string): STLModel {
  const vertexRegex = /vertex\s+([-\d.e]+)\s+([-\d.e]+)\s+([-\d.e]+)/g;
  const normalRegex = /facet normal\s+([-\d.e]+)\s+([-\d.e]+)\s+([-\d.e]+)/g;

  const vertexMatches = [...data.matchAll(vertexRegex)];
  const normalMatches = [...data.matchAll(normalRegex)];

  const triangleCount = Math.min(vertexMatches.length / 3, normalMatches.length);
  const vertices = new Float32Array(triangleCount * 9);
  const normals = new Float32Array(triangleCount * 3);
  const triangles = new Uint32Array(triangleCount * 3);

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

  for (let i = 0; i < triangleCount; i++) {
    if (i < normalMatches.length) {
      normals[i * 3] = parseFloat(normalMatches[i][1]);
      normals[i * 3 + 1] = parseFloat(normalMatches[i][2]);
      normals[i * 3 + 2] = parseFloat(normalMatches[i][3]);
    }

    for (let j = 0; j < 3; j++) {
      const idx = i * 3 + j;
      const x = parseFloat(vertexMatches[idx][1]);
      const y = parseFloat(vertexMatches[idx][2]);
      const z = parseFloat(vertexMatches[idx][3]);

      vertices[i * 9 + j * 3] = x;
      vertices[i * 9 + j * 3 + 1] = y;
      vertices[i * 9 + j * 3 + 2] = z;

      triangles[i * 3 + j] = i * 3 + j;

      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (z < minZ) minZ = z;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      if (z > maxZ) maxZ = z;
    }
  }

  const sizeX = maxX - minX;
  const sizeY = maxY - minY;
  const sizeZ = maxZ - minZ;

  return {
    vertices,
    normals,
    triangles,
    boundingBox: {
      min: [minX, minY, minZ],
      max: [maxX, maxY, maxZ],
      size: [sizeX, sizeY, sizeZ],
      center: [minX + sizeX / 2, minY + sizeY / 2, minZ + sizeZ / 2],
    },
    vertexCount: triangleCount * 3,
  };
}

export function parseSTLFile(arrayBuffer: ArrayBuffer): STLModel | null {
  try {
    const header = new Uint8Array(arrayBuffer.slice(0, 5));
    const headerStr = new TextDecoder().decode(header);

    if (headerStr.toLowerCase().includes('solid')) {
      const text = new TextDecoder().decode(arrayBuffer);
      if (text.includes('endsolid') || text.includes('facet normal')) {
        return parseASCIISTL(text);
      }
    }

    return parseBinarySTL(arrayBuffer);
  } catch (err) {
    console.error('STL parsing error:', err);
    return null;
  }
}

export function parseSTLFromFile(file: File): Promise<STLModel | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const buffer = e.target?.result as ArrayBuffer;
      resolve(parseSTLFile(buffer));
    };
    reader.onerror = () => resolve(null);
    reader.readAsArrayBuffer(file);
  });
}