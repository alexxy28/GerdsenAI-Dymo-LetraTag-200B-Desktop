import type { Bitmap, DrawStroke } from "./types";

export const HEAD_PX = 30;
export const MM_PER_PIXEL = 0.127;
export const MIN_LABEL_MM = 10;
export const MAX_LABEL_MM = 500;
export const DEFAULT_DRAWING_MM = 60;

/** The engine stretches horizontally, so account for that before rasterizing. */
export function lengthPixels(mm: number, stretch: number): number {
  if (!Number.isFinite(mm) || mm <= 0) return 0;
  return Math.max(1, Math.round(Math.min(MAX_LABEL_MM, Math.max(MIN_LABEL_MM, mm)) / (MM_PER_PIXEL * stretch)));
}

/** Integer pixel strokes, with interpolation so fast pointer movement leaves no gaps. */
export function drawingBitmap(width: number, strokes: DrawStroke[]): Bitmap {
  const data = new Uint8Array(width * HEAD_PX);
  for (const stroke of strokes) {
    const stamp = (x: number, y: number) => {
      const start = -Math.floor(stroke.size / 2);
      for (let dy = start; dy < start + stroke.size; dy++) {
        for (let dx = start; dx < start + stroke.size; dx++) {
          const px = x + dx;
          const py = y + dy;
          if (px >= 0 && px < width && py >= 0 && py < HEAD_PX) {
            data[py * width + px] = stroke.erase ? 0 : 1;
          }
        }
      }
    };
    stroke.points.forEach((p, i) => {
      const prev = stroke.points[Math.max(0, i - 1)];
      const steps = Math.max(Math.abs(p.x - prev.x), Math.abs(p.y - prev.y));
      if (!steps) stamp(p.x, p.y);
      for (let n = 0; n <= steps; n++) {
        const t = steps ? n / steps : 0;
        stamp(Math.round(prev.x + (p.x - prev.x) * t), Math.round(prev.y + (p.y - prev.y) * t));
      }
    });
  }
  return { w: width, h: HEAD_PX, data };
}

/** Length is a minimum for text/barcodes: never silently cut off content. */
export function padBitmap(bitmap: Bitmap, width: number, align: "left" | "center" | "right"): Bitmap {
  if (width <= bitmap.w) return bitmap;
  const data = new Uint8Array(width * bitmap.h);
  const offset = align === "left" ? 0 : align === "right" ? width - bitmap.w : Math.floor((width - bitmap.w) / 2);
  for (let y = 0; y < bitmap.h; y++) {
    data.set(bitmap.data.subarray(y * bitmap.w, (y + 1) * bitmap.w), y * width + offset);
  }
  return { w: width, h: bitmap.h, data };
}
