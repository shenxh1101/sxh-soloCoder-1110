import type { LayerSlice, Polygon2D, SupportPillar, Point2D } from './types';

function pointInPolygon(point: Point2D, polygon: Polygon2D): boolean {
  const { x, y } = point;
  const pts = polygon.points;
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x, yi = pts[i].y;
    const xj = pts[j].x, yj = pts[j].y;
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function getLayerBoundingBox(slice: LayerSlice): { minX: number; maxX: number; minY: number; maxY: number } | null {
  if (slice.polygons.length === 0) return null;
  let minX = Infinity, minY = Infinity;
  let maxX = -Infinity, maxY = -Infinity;
  for (const poly of slice.polygons) {
    for (const pt of poly.points) {
      if (pt.x < minX) minX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y > maxY) maxY = pt.y;
    }
  }
  return { minX, maxX, minY, maxY };
}

export function generateSupports(
  slices: LayerSlice[],
  layerHeight: number,
  density: number = 0.5
): SupportPillar[] {
  if (slices.length < 2) return [];

  const supports: SupportPillar[] = [];
  const minZ = slices[0].height - layerHeight / 2;

  const gridSpacing = 2 - density * 1.5;
  let supportId = 0;

  for (let i = 1; i < slices.length; i++) {
    const currentSlice = slices[i];
    const prevSlice = slices[i - 1];

    if (currentSlice.polygons.length === 0 || prevSlice.polygons.length === 0) continue;

    const bb = getLayerBoundingBox(currentSlice);
    if (!bb) continue;

    for (let x = bb.minX; x <= bb.maxX; x += gridSpacing) {
      for (let y = bb.minY; y <= bb.maxY; y += gridSpacing) {
        const pt: Point2D = { x, y };

        let inCurrent = false;
        for (const poly of currentSlice.polygons) {
          if (pointInPolygon(pt, poly)) {
            inCurrent = true;
            break;
          }
        }
        if (!inCurrent) continue;

        let inPrev = false;
        for (const poly of prevSlice.polygons) {
          if (pointInPolygon(pt, poly)) {
            inPrev = true;
            break;
          }
        }
        if (inPrev) continue;

        const topZ = currentSlice.height;
        supports.push({
          id: `support_${supportId++}`,
          basePosition: [x, y, minZ],
          topPosition: [x, y, topZ],
          radius: 0.15,
          tipRadius: 0.05,
        });
      }
    }
  }

  return supports;
}