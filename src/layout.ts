import { fontStack } from "./data";
import { DEFAULT_DRAWING_MM, HEAD_PX, lengthPixels } from "./drawing";
import type { TextBlock } from "./types";

export function blockFont(block: TextBlock): string {
  return `${block.fontFamily === "display" ? 400 : block.bold ? 700 : 500} ${block.size}px ${fontStack(block.fontFamily)}`;
}

/** Ink bounds are shared by rendering, selection handles and alignment. */
export function textLayout(blocks: TextBlock[], length: number, stretch: number) {
  const ctx = document.createElement("canvas").getContext("2d")!;
  const measured = blocks.map((block) => {
    ctx.font = blockFont(block);
    const m = ctx.measureText(block.text || " ");
    const ascent = Math.ceil(m.actualBoundingBoxAscent ?? block.size * 0.8);
    const descent = Math.ceil(m.actualBoundingBoxDescent ?? block.size * 0.2);
    const left = m.actualBoundingBoxLeft ?? 0;
    const right = m.actualBoundingBoxRight ?? m.width;
    return {
      block, ascent, left,
      width: Math.max(1, Math.ceil(Math.max(m.width, left + right))),
      height: Math.max(1, Math.min(HEAD_PX, ascent + descent)),
    };
  });
  // Keep custom lengths as a minimum, just like text mode, rather than clipping text.
  const width = Math.max(
    lengthPixels(length || DEFAULT_DRAWING_MM, stretch),
    ...measured.map((item) => item.width + 2),
  );
  return {
    width,
    blocks: measured.map((item) => ({
      ...item,
      x: Math.round(Math.max(0, Math.min(width - item.width, item.block.x))),
      y: Math.round(Math.max(0, Math.min(HEAD_PX - item.height, item.block.y))),
    })),
  };
}
