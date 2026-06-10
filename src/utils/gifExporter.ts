import type { GifExportState } from './types';

interface GifFrame {
  canvas: HTMLCanvasElement;
  delay: number;
}

export async function captureCanvasFrame(
  canvas: HTMLCanvasElement,
  width: number,
  height: number
): Promise<ImageData> {
  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;
  const ctx = offscreen.getContext('2d')!;
  ctx.drawImage(canvas, 0, 0, width, height);
  return ctx.getImageData(0, 0, width, height);
}

export async function generateGifFromFrames(
  frames: ImageData[],
  delay: number,
  width: number,
  height: number,
  onProgress?: (state: GifExportState) => void
): Promise<Blob> {
  const gifWidth = 480;
  const gifHeight = Math.round((height / width) * gifWidth);

  const parts: Uint8Array[] = [];

  parts.push(stringToBytes('GIF89a'));

  const lsd = new Uint8Array(7);
  lsd[0] = gifWidth & 0xff;
  lsd[1] = (gifWidth >> 8) & 0xff;
  lsd[2] = gifHeight & 0xff;
  lsd[3] = (gifHeight >> 8) & 0xff;
  lsd[4] = 0xf7;
  lsd[5] = 0;
  lsd[6] = 0;
  parts.push(lsd);

  const colorTable = generateColorTable();
  parts.push(colorTable);

  const netscapeExt = new Uint8Array(19);
  netscapeExt[0] = 0x21;
  netscapeExt[1] = 0xff;
  netscapeExt[2] = 0x0b;
  netscapeExt.set(stringToBytes('NETSCAPE2.0'), 3);
  netscapeExt[14] = 0x03;
  netscapeExt[15] = 0x01;
  netscapeExt[16] = 0x00;
  netscapeExt[17] = 0x00;
  netscapeExt[18] = 0x00;
  parts.push(netscapeExt);

  for (let f = 0; f < frames.length; f++) {
    const srcData = frames[f];

    const graphicControlExt = new Uint8Array(8);
    graphicControlExt[0] = 0x21;
    graphicControlExt[1] = 0xf9;
    graphicControlExt[2] = 0x04;
    graphicControlExt[3] = 0x04;
    graphicControlExt[4] = delay & 0xff;
    graphicControlExt[5] = (delay >> 8) & 0xff;
    graphicControlExt[6] = 0;
    graphicControlExt[7] = 0;
    parts.push(graphicControlExt);

    const frameData = encodeFrame(srcData, width, height, gifWidth, gifHeight);
    parts.push(frameData);

    if (onProgress) {
      onProgress({
        exporting: true,
        progress: Math.round(((f + 1) / frames.length) * 100),
      });
    }

    await new Promise((r) => setTimeout(r, 0));
  }

  parts.push(new Uint8Array([0x3b]));

  const totalLength = parts.reduce((sum, p) => sum + p.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }

  return new Blob([result], { type: 'image/gif' });
}

function stringToBytes(str: string): Uint8Array {
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    bytes[i] = str.charCodeAt(i);
  }
  return bytes;
}

function generateColorTable(): Uint8Array {
  const table = new Uint8Array(768);
  for (let i = 0; i < 256; i++) {
    const r = i & 0xe0;
    const g = (i & 0x1c) << 3;
    const b = (i & 0x03) << 6;
    table[i * 3] = r;
    table[i * 3 + 1] = g;
    table[i * 3 + 2] = b;
  }
  return table;
}

function findClosestColorIndex(r: number, g: number, b: number): number {
  const rIdx = (r & 0xe0);
  const gIdx = ((g >> 3) & 0x1c);
  const bIdx = ((b >> 6) & 0x03);
  return rIdx | gIdx | bIdx;
}

function encodeFrame(
  srcData: ImageData,
  srcWidth: number,
  srcHeight: number,
  targetWidth: number,
  targetHeight: number
): Uint8Array {
  const scaleX = srcWidth / targetWidth;
  const scaleY = srcHeight / targetHeight;

  const indices: number[] = [];
  for (let y = 0; y < targetHeight; y++) {
    for (let x = 0; x < targetWidth; x++) {
      const srcX = Math.floor(x * scaleX);
      const srcY = Math.floor(y * scaleY);
      const idx = (srcY * srcWidth + srcX) * 4;
      const r = srcData.data[idx];
      const g = srcData.data[idx + 1];
      const b = srcData.data[idx + 2];
      indices.push(findClosestColorIndex(r, g, b));
    }
  }

  const imageDescriptor = new Uint8Array(10);
  imageDescriptor[0] = 0x2c;
  imageDescriptor[5] = targetWidth & 0xff;
  imageDescriptor[6] = (targetWidth >> 8) & 0xff;
  imageDescriptor[7] = targetHeight & 0xff;
  imageDescriptor[8] = (targetHeight >> 8) & 0xff;
  imageDescriptor[9] = 0x00;

  const lzwMinCodeSize = 8;
  const compressed = lzwCompress(indices, lzwMinCodeSize);

  const result = new Uint8Array(10 + 1 + compressed.length + 1);
  result.set(imageDescriptor, 0);
  result[10] = lzwMinCodeSize;

  let pos = 11;
  let blockIdx = 0;
  while (blockIdx < compressed.length) {
    const remaining = compressed.length - blockIdx;
    const blockSize = Math.min(255, remaining);
    result[pos] = blockSize;
    pos++;
    result.set(compressed.slice(blockIdx, blockIdx + blockSize), pos);
    pos += blockSize;
    blockIdx += blockSize;
  }
  result[pos] = 0;

  return result.slice(0, pos + 1);
}

function lzwCompress(data: number[], minCodeSize: number): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  let codeSize = minCodeSize + 1;

  const table = new Map<string, number>();
  for (let i = 0; i <= clearCode + 1; i++) {
    table.set(String.fromCharCode(i), i);
  }

  const output: number[] = [];
  const bitBuffer: number[] = [];
  let bitCount = 0;

  function writeCode(code: number) {
    for (let i = 0; i < codeSize; i++) {
      bitBuffer.push((code >> i) & 1);
      bitCount++;
      if (bitCount === 8) {
        let byte = 0;
        for (let j = 0; j < 8; j++) {
          byte |= (bitBuffer.shift()!) << j;
        }
        output.push(byte);
        bitCount = 0;
      }
    }
    if (table.size >= (1 << codeSize) && codeSize < 12) {
      codeSize++;
    }
  }

  writeCode(clearCode);

  let w = String.fromCharCode(data[0]);
  for (let i = 1; i < data.length; i++) {
    const k = String.fromCharCode(data[i]);
    const wk = w + k;
    if (table.has(wk)) {
      w = wk;
    } else {
      writeCode(table.get(w)!);
      if (table.size < 4096) {
        table.set(wk, table.size);
      }
      w = k;
    }
  }
  writeCode(table.get(w)!);
  writeCode(eoiCode);

  if (bitCount > 0) {
    let byte = 0;
    for (let j = 0; j < bitCount; j++) {
      byte |= (bitBuffer[j] || 0) << j;
    }
    output.push(byte);
  }

  return new Uint8Array(output);
}