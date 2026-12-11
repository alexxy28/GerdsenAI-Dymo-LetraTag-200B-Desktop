import { afterEach, describe, expect, it, vi } from "vitest";
import { fontStack } from "../src/data";
import { lengthPixels } from "../src/drawing";
import { buildBitmap, buildPrintBitmap } from "../src/raster";
import type { LabelState } from "../src/types";

function label(overrides: Partial<LabelState> = {}): LabelState {
  return {
    mode: "text", line1: "Hello", line2: "", twoLines: false, font: "M",
    fontFamily: "condensed", bold: false, underline: false, invert: false,
    align: "center", icon: "", date: false, padding: 1,
    barcode: "123", labelLength: 0, stretch: 2, drawing: [], textBlocks: [],
    ...overrides,
  } as LabelState;
}

function mockCanvas() {
  const contexts: Array<{ font: string; measureText: ReturnType<typeof vi.fn>; fillText: ReturnType<typeof vi.fn> }> = [];
  vi.stubGlobal("document", {
    createElement: () => {
      const canvas = {
        width: 0, height: 0,
        getContext: () => {
          const ctx = {
            font: "", fillStyle: "", textBaseline: "", textAlign: "",
            measureText: vi.fn((text: string) => ({ width: text.length * 10 })),
            fillRect: vi.fn(), fillText: vi.fn(),
            getImageData: () => ({ data: new Uint8ClampedArray(canvas.width * canvas.height * 4).fill(255) }),
          };
          contexts.push(ctx);
          return ctx;
        },
      };
      return canvas;
    },
  });
  return contexts;
}

afterEach(() => vi.unstubAllGlobals());

describe("shared preview / print raster", () => {
  it("uses imported font families in canvas measurement and rendering", () => {
    const contexts = mockCanvas();
    buildBitmap(label({ fontFamily: "custom_example" }));
    expect(contexts).toHaveLength(2);
    contexts.forEach((ctx) => expect(ctx.font).toContain('"custom_example"'));
  });
  it("supports all additional system font stacks", () => {
    expect(fontStack("serif")).toContain("Georgia");
    expect(fontStack("sans")).toContain("Arial");
    expect(fontStack("slab")).toContain("Courier");
  });
  it("expands text labels to the requested length but never crops longer text", () => {
    mockCanvas();
    expect(buildBitmap(label({ labelLength: 100 })).w).toBe(lengthPixels(100, 2));
    const long = label({ line1: "A".repeat(100), labelLength: 10 });
    expect(buildBitmap(long).w).toBeGreaterThan(lengthPixels(10, 2));
  });
  it("pads barcode labels without changing any bars", () => {
    mockCanvas();
    const original = buildBitmap(label({ mode: "barcode" }));
    const padded = buildBitmap(label({ mode: "barcode", labelLength: 100 }));
    expect(padded.w).toBeGreaterThan(original.w);
    expect(padded.data.filter(Boolean)).toHaveLength(original.data.filter(Boolean).length);
  });
  it("prints the exact drawing preview, even with text inversion enabled", () => {
    const state = label({
      mode: "drawing", labelLength: 75, invert: true,
      drawing: [{ points: [{ x: 5, y: 10 }], size: 2, erase: false }],
    });
    const preview = buildBitmap(state);
    expect(preview.w).toBe(lengthPixels(75, 2));
    expect(preview.data.filter(Boolean)).toHaveLength(4);
    expect(buildPrintBitmap(state)).toEqual(preview);
  });
  it("composes separate text blocks at their own positions and prints the same bitmap", () => {
    const contexts = mockCanvas();
    const state = label({
      mode: "layout", invert: true, labelLength: 100,
      textBlocks: [
        { id: "a", text: "Name", fontFamily: "serif", size: 10, bold: true, x: 5, y: 0 },
        { id: "b", text: "Date", fontFamily: "custom_example", size: 10, bold: false, x: 100, y: 18 },
      ],
    });
    const bitmap = buildBitmap(state);
    expect(bitmap.w).toBe(lengthPixels(100, 2));
    expect(contexts[1].fillText.mock.calls).toEqual([["Name", 5, 8], ["Date", 100, 26]]);
    expect(contexts[1].font).toContain('"custom_example"');
    expect(buildPrintBitmap(state)).toEqual(bitmap);
  });
});
