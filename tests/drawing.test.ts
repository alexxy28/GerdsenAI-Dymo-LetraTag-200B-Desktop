import { describe, expect, it } from "vitest";
import { drawingBitmap, HEAD_PX, lengthPixels, padBitmap } from "../src/drawing";
import type { DrawStroke } from "../src/types";

const stroke = (points: Array<[number, number]>, size = 1, erase = false): DrawStroke => ({
  points: points.map(([x, y]) => ({ x, y })), size, erase,
});

describe("label lengths", () => {
  it("supports automatic length and accounts for horizontal stretch", () => {
    expect(lengthPixels(0, 2)).toBe(0);
    expect(lengthPixels(60, 2)).toBe(236);
    expect(lengthPixels(60, 1)).toBe(472);
    expect(lengthPixels(60, 4)).toBe(118);
  });
  it("clamps requested lengths to safe bounds", () => {
    expect(lengthPixels(1, 2)).toBe(lengthPixels(10, 2));
    expect(lengthPixels(10000, 2)).toBe(lengthPixels(500, 2));
    expect(lengthPixels(NaN, 2)).toBe(0);
    for (const stretch of [1, 2, 3, 4]) {
      expect(lengthPixels(500, stretch) * stretch).toBeLessThanOrEqual(8000);
    }
  });
});

describe("drawing raster", () => {
  it("starts with a blank 30-pixel-high label", () => {
    const bitmap = drawingBitmap(100, []);
    expect(bitmap.h).toBe(HEAD_PX);
    expect(bitmap.data).toHaveLength(3000);
    expect(bitmap.data.some(Boolean)).toBe(false);
  });
  it("paints single clicks and continuous fast strokes", () => {
    expect(drawingBitmap(10, [stroke([[3, 4]])]).data[43]).toBe(1);
    const b = drawingBitmap(10, [stroke([[0, 0], [9, 9]])]);
    for (let n = 0; n < 10; n++) expect(b.data[n * 10 + n]).toBe(1);
    expect(b.data.filter(Boolean)).toHaveLength(10);
  });
  it("clips brushes safely at all canvas edges", () => {
    const b = drawingBitmap(10, [stroke([[0, 0]], 3), stroke([[9, 29]], 3)]);
    expect(b.data.filter(Boolean)).toHaveLength(8);
    expect(b.data[0]).toBe(1);
    expect(b.data[299]).toBe(1);
  });
  it("erases ink, and undo restores it without mutating strokes", () => {
    const strokes = [stroke([[1, 1], [8, 1]]), stroke([[4, 1]], 3, true)];
    const original = JSON.stringify(strokes);
    const erased = drawingBitmap(10, strokes);
    expect(erased.data[14]).toBe(0);
    expect(erased.data[11]).toBe(1);
    expect(drawingBitmap(10, strokes.slice(0, -1)).data[14]).toBe(1);
    expect(JSON.stringify(strokes)).toBe(original);
  });
  it("preserves hidden strokes when a label is shortened and expanded again", () => {
    const strokes = [stroke([[75, 10]])];
    expect(drawingBitmap(50, strokes).data.some(Boolean)).toBe(false);
    expect(drawingBitmap(100, strokes).data[1075]).toBe(1);
  });
});

describe("content padding", () => {
  const b = { w: 2, h: 2, data: new Uint8Array([1, 0, 0, 1]) };
  it.each([["left", 0], ["center", 2], ["right", 4]] as const)("pads %s without changing content", (align, offset) => {
    const padded = padBitmap(b, 6, align);
    expect(padded.w).toBe(6);
    expect(padded.data[offset]).toBe(1);
    expect(padded.data[6 + offset + 1]).toBe(1);
    expect(padded.data.filter(Boolean)).toHaveLength(2);
  });
  it("never truncates text or barcode data", () => {
    expect(padBitmap(b, 1, "center")).toBe(b);
  });
});
