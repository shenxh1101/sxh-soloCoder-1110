import type { LayerSlice, Polygon2D, Point2D } from './types';

interface Triangle3D {
  v0: [number, number, number];
  v1: [number, number, number];
  v2: [number, number, number];
}

interface LineSegment {
  start: Point2D;
  end: Point2D;
}

function triPlaneIntersection(
  tri: Triangle3D,
  z: number
): LineSegment | null {
  const vs = [tri.v0, tri.v1, tri.v2];
  const ds = vs.map((v) => v[2] - z);

  const above: { p: [number, number, number]; d: number }[] = [];
  const below: { p: [number, number, number]; d: number }[] = [];

  for (let i = 0; i < 3; i++) {
    if (ds[i] >= 0) {
      above.push({ p: vs[i], d: ds[i] });
    } else {
      below.push({ p: vs[i], d: ds[i] });
    }
  }

  if (above.length === 0 || below.length === 0) return null;

  const intersections: Point2D[] = [];

  for (const a of above) {
    for (const b of below) {
      const t = b.d / (b.d - a.d);
      const x = b.p[0] + t * (a.p[0] - b.p[0]);
      const y = b.p[1] + t * (a.p[1] - b.p[1]);
      intersections.push({ x, y });
    }
  }

  if (intersections.length >= 2) {
    return { start: intersections[0], end: intersections[1] };
  }

  return null;
}

function segmentsToPolygons(segments: LineSegment[]): Polygon2D[] {
  if (segments.length === 0) return [];

  const EPSILON = 1e-8;
  const eq = (a: Point2D, b: Point2D) =>
    Math.abs(a.x - b.x) < EPSILON && Math.abs(a.y - b.y) < EPSILON;

  const endpoints: { point: Point2D; next: Point2D }[] = [];
  for (const seg of segments) {
    endpoints.push({ point: seg.start, next: seg.end });
    endpoints.push({ point: seg.end, next: seg.start });
  }

  const unused = new Set(endpoints);
  const polygons: Polygon2D[] = [];

  while (unused.size > 0) {
    const first = unused.values().next().value!;
    unused.delete(first);

    const contour: Point2D[] = [first.point];
    let current = first.next;
    let loopCount = 0;
    const maxLoops = unused.size + endpoints.length;

    while (!eq(current, first.point) && loopCount < maxLoops) {
      loopCount++;
      contour.push(current);

      let found = false;
      for (const ep of unused) {
        if (eq(ep.point, current)) {
          unused.delete(ep);
          current = ep.next;
          found = true;
          break;
        }
      }

      if (!found) break;
    }

    if (contour.length >= 3) {
      polygons.push({ points: contour });
    }
  }

  return polygons;
}

export function sliceModel(
  triangles: Triangle3D[],
  layerHeight: number,
  minZ: number,
  maxZ: number
): LayerSlice[] {
  const totalLayers = Math.ceil((maxZ - minZ) / layerHeight);
  const slices: LayerSlice[] = [];

  for (let i = 0; i < totalLayers; i++) {
    const z = minZ + i * layerHeight + layerHeight / 2;
    const segments: LineSegment[] = [];

    for (const tri of triangles) {
      const intersection = triPlaneIntersection(tri, z);
      if (intersection) {
        segments.push(intersection);
      }
    }

    const polygons = segmentsToPolygons(segments);
    const hasOverhang = i > 0 && polygons.length > 0;

    slices.push({
      index: i,
      height: z,
      polygons,
      hasOverhang,
    });
  }

  return slices;
}

export function extractTrianglesFromSTL(
  vertices: Float32Array,
  triangles: Uint32Array
): Triangle3D[] {
  const result: Triangle3D[] = [];
  for (let i = 0; i < triangles.length; i += 3) {
    const a = triangles[i] * 3;
    const b = triangles[i + 1] * 3;
    const c = triangles[i + 2] * 3;

    result.push({
      v0: [vertices[a], vertices[a + 1], vertices[a + 2]],
      v1: [vertices[b], vertices[b + 1], vertices[b + 2]],
      v2: [vertices[c], vertices[c + 1], vertices[c + 2]],
    });
  }
  return result;
}