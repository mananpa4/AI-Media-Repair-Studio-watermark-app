/**
 * Image Processing Module
 * Handles watermark removal from images using inpainting techniques
 */

export interface ImageProcessingOptions {
  inpaintIntensity?: number;
  detectionSensitivity?: number;
  preserveDetails?: boolean;
}

export interface WatermarkRegion {
  x: number;
  y: number;
  width: number;
  height: number;
  confidence: number;
}

/**
 * Detects potential watermark regions in an image
 */
export async function detectWatermarks(
  imageData: ImageData,
  sensitivity: number = 0.7
): Promise<WatermarkRegion[]> {
  const data = imageData.data;
  const width = imageData.width;
  const height = imageData.height;
  
  const regions: WatermarkRegion[] = [];
  const visited = new Uint8Array(width * height);
  
  for (let i = 0; i < data.length; i += 4) {
    const idx = i / 4;
    if (visited[idx]) continue;
    
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    
    const brightness = (r + g + b) / 3;
    const alpha = a / 255;
    
    if (brightness > 200 && alpha > 0.5) {
      const region = floodFill(
        imageData,
        idx,
        visited,
        brightness,
        sensitivity
      );
      
      if (region && region.width > 10 && region.height > 10) {
        regions.push(region);
      }
    }
  }
  
  return mergeOverlappingRegions(regions);
}

/**
 * Flood fill algorithm to find connected watermark regions
 */
function floodFill(
  imageData: ImageData,
  startIdx: number,
  visited: Uint8Array,
  targetBrightness: number,
  sensitivity: number
): WatermarkRegion | null {
  const data = imageData.data;
  const width = imageData.width;
  const height = imageData.height;
  
  const queue = [startIdx];
  visited[startIdx] = 1;
  
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  let count = 0;
  
  while (queue.length > 0) {
    const idx = queue.shift()!;
    const y = Math.floor(idx / width);
    const x = idx % width;
    
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
    count++;
    
    const neighbors = [
      idx - width,
      idx + width,
      idx - 1,
      idx + 1,
    ];
    
    for (const nIdx of neighbors) {
      if (nIdx < 0 || nIdx >= width * height || visited[nIdx]) continue;
      
      const r = data[nIdx * 4];
      const g = data[nIdx * 4 + 1];
      const b = data[nIdx * 4 + 2];
      const brightness = (r + g + b) / 3;
      
      if (Math.abs(brightness - targetBrightness) < 255 * (1 - sensitivity)) {
        visited[nIdx] = 1;
        queue.push(nIdx);
      }
    }
  }
  
  if (count < 100) return null;
  
  return {
    x: minX,
    y: minY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
    confidence: Math.min(1, count / 10000),
  };
}

/**
 * Merge overlapping or nearby regions
 */
function mergeOverlappingRegions(regions: WatermarkRegion[]): WatermarkRegion[] {
  if (regions.length === 0) return [];
  
  const merged: WatermarkRegion[] = [];
  const sorted = [...regions].sort((a, b) => a.x - b.x);
  
  let current = sorted[0];
  
  for (let i = 1; i < sorted.length; i++) {
    const next = sorted[i];
    const overlap = checkOverlap(current, next);
    
    if (overlap) {
      current = mergeRegions(current, next);
    } else {
      merged.push(current);
      current = next;
    }
  }
  
  merged.push(current);
  return merged;
}

/**
 * Check if two regions overlap or are close
 */
function checkOverlap(r1: WatermarkRegion, r2: WatermarkRegion): boolean {
  const threshold = 50;
  return (
    r2.x < r1.x + r1.width + threshold &&
    r2.y < r1.y + r1.height + threshold
  );
}

/**
 * Merge two regions
 */
function mergeRegions(r1: WatermarkRegion, r2: WatermarkRegion): WatermarkRegion {
  const x = Math.min(r1.x, r2.x);
  const y = Math.min(r1.y, r2.y);
  const width = Math.max(r1.x + r1.width, r2.x + r2.width) - x;
  const height = Math.max(r1.y + r1.height, r2.y + r2.height) - y;
  
  return {
    x,
    y,
    width,
    height,
    confidence: (r1.confidence + r2.confidence) / 2,
  };
}

/**
 * Remove watermarks using content-aware inpainting
 */
export async function removeWatermarks(
  canvas: HTMLCanvasElement,
  regions: WatermarkRegion[],
  options: ImageProcessingOptions = {}
): Promise<HTMLCanvasElement> {
  const { inpaintIntensity = 0.7, preserveDetails = true } = options;
  
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Cannot get canvas context");
  
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  
  for (const region of regions) {
    inpaintRegion(data, canvas.width, canvas.height, region, inpaintIntensity);
  }
  
  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

/**
 * Inpaint a single region using surrounding pixels
 */
function inpaintRegion(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  region: WatermarkRegion,
  intensity: number
): void {
  const { x, y, width: w, height: h } = region;
  
  for (let py = y; py < y + h; py++) {
    for (let px = x; px < x + w; px++) {
      if (px < 0 || px >= width || py < 0 || py >= height) continue;
      
      const idx = (py * width + px) * 4;
      
      const neighbors = getNeighborColors(data, width, height, px, py);
      if (neighbors.length === 0) continue;
      
      const avgR = neighbors.reduce((sum, c) => sum + c.r, 0) / neighbors.length;
      const avgG = neighbors.reduce((sum, c) => sum + c.g, 0) / neighbors.length;
      const avgB = neighbors.reduce((sum, c) => sum + c.b, 0) / neighbors.length;
      
      data[idx] = Math.round(avgR * intensity + data[idx] * (1 - intensity));
      data[idx + 1] = Math.round(avgG * intensity + data[idx + 1] * (1 - intensity));
      data[idx + 2] = Math.round(avgB * intensity + data[idx + 2] * (1 - intensity));
    }
  }
}

/**
 * Get average color of neighboring pixels
 */
function getNeighborColors(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  x: number,
  y: number
): Array<{ r: number; g: number; b: number }> {
  const colors: Array<{ r: number; g: number; b: number }> = [];
  const radius = 15;
  
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx === 0 && dy === 0) continue;
      
      const nx = x + dx;
      const ny = y + dy;
      
      if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
      
      const nIdx = (ny * width + nx) * 4;
      colors.push({
        r: data[nIdx],
        g: data[nIdx + 1],
        b: data[nIdx + 2],
      });
    }
  }
  
  return colors;
}

/**
 * Convert canvas to blob
 */
export async function canvasToBlob(canvas: HTMLCanvasElement, type: string = "image/png"): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Failed to convert canvas to blob"));
      },
      type,
      0.95
    );
  });
}
