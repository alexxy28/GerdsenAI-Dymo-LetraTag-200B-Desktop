import { afterEach, describe, expect, it, vi } from "vitest";
import { blockFont, pastedTextBlock, textLayout } from "../src/layout";
import { lengthPixels } from "../src/drawing";
import type { TextBlock } from "../src/types";

const block = (changes: Partial<TextBlock> = {}): TextBlock => ({
  id: "one", text: "Hello", fontFamily: "condensed", size: 18, bold: false, x: 5, y: 4, ...changes,
});

function mockMetrics() {
  vi.stubGlobal("document", {
    createElement: () => ({
      getContext: () => ({
        font: "",
        measureText: (text: string) => ({
          width: text.length * 10, actualBoundingBoxLeft: 2,
          actualBoundingBoxRight: text.length * 10 + 1,
          actualBoundingBoxAscent: 12, actualBoundingBoxDescent: 3,
        }),
      }),
    }),
  });
}

afterEach(() => vi.unstubAllGlobals());

describe("text block layout", () => {
  it("keeps independent font, size and bold settings", () => {
    expect(blockFont(block({ fontFamily: "serif", size: 14, bold: true }))).toContain("700 14px Georgia");
    expect(blockFont(block({ fontFamily: "custom_one", size: 9 }))).toContain('500 9px "custom_one"');
    expect(blockFont(block({ fontFamily: "display", bold: true }))).toContain("400 18px");
  });
  it("uses the default canvas even without any blocks", () => {
    mockMetrics();
    const layout = textLayout([], 0, 2);
    expect(layout.width).toBe(lengthPixels(60, 2));
    expect(layout.blocks).toEqual([]);
  });
  it("measures actual ink bounds including glyph overhang", () => {
    mockMetrics();
    const layout = textLayout([block()], 100, 2);
    expect(layout.width).toBe(lengthPixels(100, 2));
    expect(layout.blocks[0]).toMatchObject({ x: 5, y: 4, width: 53, height: 15, ascent: 12, left: 2 });
  });
  it("clamps positions into the printable area without mutating stored blocks", () => {
    mockMetrics();
    const blocks = [block({ x: -20, y: -10 }), block({ id: "two", x: 999, y: 99 })];
    const original = JSON.stringify(blocks);
    const layout = textLayout(blocks, 60, 2);
    expect(layout.blocks[0]).toMatchObject({ x: 0, y: 0 });
    expect(layout.blocks[1]).toMatchObject({ x: layout.width - 53, y: 15 });
    expect(JSON.stringify(blocks)).toBe(original);
  });
  it("expands the canvas for long text instead of cutting it off", () => {
    mockMetrics();
    const layout = textLayout([block({ text: "A".repeat(100) })], 10, 2);
    expect(layout.width).toBe(1005);
    expect(layout.blocks[0].width).toBe(1003);
    expect(layout.blocks[0].x).toBe(2);
  });
  it("pastes an independent block with all styles preserved and a fresh ID", () => {
    mockMetrics();
    const original = block({ fontFamily: "custom_imported", size: 13, bold: true });
    const pasted = pastedTextBlock(original, "two", 4, 60, 2);
    expect(pasted).toEqual({ ...original, id: "two", x: 9, y: 8 });
    pasted.text = "Changed";
    expect(original.text).toBe("Hello");
    expect(original.x).toBe(5);
  });
  it("offsets repeated pastes and keeps them within the canvas", () => {
    mockMetrics();
    const original = block();
    expect(pastedTextBlock(original, "two", 4, 60, 2).x).toBe(9);
    expect(pastedTextBlock(original, "three", 8, 60, 2).x).toBe(13);
    const edge = pastedTextBlock(block({ x: 999, y: 999 }), "edge-copy", 4, 60, 2);
    expect(edge.x).toBe(lengthPixels(60, 2) - 53 - 4);
    expect(edge.y).toBe(11);
  });
  it("uses the whole layout width when another block has expanded the label", () => {
    mockMetrics();
    const pasted = pastedTextBlock(block({ x: 400 }), "copy", 4, 60, 2, [block({ id: "wide", text: "A".repeat(60) })]);
    expect(pasted.x).toBe(404);
  });
});
