import { useEffect, useRef } from "react";
import { HEAD_PX } from "../drawing";
import { textLayout } from "../layout";
import { paint } from "../raster";
import { useStore } from "../store";

const ZOOM = 6;

export function LayoutCanvas() {
  const { state, bitmap, patch, updateTextBlock } = useStore();
  const canvas = useRef<HTMLCanvasElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; pointer: number; clientX: number; clientY: number; x: number; y: number; scrollX: number } | null>(null);
  const layout = textLayout(state.textBlocks, state.labelLength, state.stretch);
  useEffect(() => {
    // After keyboard paste, keep keyboard nudging on the newly selected block.
    // Never steal focus from the sidebar's text/style inputs.
    if (!(document.activeElement instanceof HTMLElement) || !document.activeElement.hasAttribute("data-layout-block")) return;
    const selected = Array.from(scroll.current?.querySelectorAll<HTMLButtonElement>("[data-layout-block]") || [])
      .find((button) => button.dataset.layoutBlock === state.selectedBlockId);
    if (selected !== document.activeElement) selected?.focus();
  }, [state.selectedBlockId]);
  useEffect(() => {
    if (!canvas.current) return;
    paint(canvas.current, bitmap, state, "drawing");
    canvas.current.style.width = `${bitmap.w * ZOOM}px`;
    canvas.current.style.height = `${HEAD_PX * ZOOM}px`;
  }, [bitmap, state.tape, state.mode]);

  return (
    <div ref={scroll} style={{ width: "100%", overflowX: "auto", padding: "12px 0" }}>
      <div style={{ position: "relative", width: bitmap.w * ZOOM, height: HEAD_PX * ZOOM }}>
        <canvas ref={canvas} className="gcv" aria-label="Text block layout preview" style={{ display: "block" }}
          onPointerDown={() => patch({ selectedBlockId: null })} />
        {layout.blocks.map((item, i) => {
          const selected = state.selectedBlockId === item.block.id;
          return (
            <button key={item.block.id} data-layout-block={item.block.id} aria-label={`Move text block ${i + 1}: ${item.block.text || "empty"}`}
              title="Drag to move; arrow keys nudge the selected block"
              style={{
                position: "absolute", left: item.x * ZOOM, top: item.y * ZOOM,
                width: item.width * ZOOM, height: item.height * ZOOM,
                padding: 0, border: `1px ${selected ? "solid #2fc46a" : "dashed rgba(40,100,60,.6)"}`,
                outlineOffset: 2, background: selected ? "rgba(47,196,106,.08)" : "transparent",
                cursor: "move", touchAction: "none", zIndex: selected ? 2 : 1,
              }}
              onFocus={() => patch({ selectedBlockId: item.block.id })}
              onPointerDown={(e) => {
                if (e.button !== 0 || drag.current) return;
                e.stopPropagation();
                e.currentTarget.focus();
                e.currentTarget.setPointerCapture(e.pointerId);
                patch({ selectedBlockId: item.block.id });
                drag.current = {
                  id: item.block.id, pointer: e.pointerId, clientX: e.clientX, clientY: e.clientY,
                  x: item.x, y: item.y, scrollX: scroll.current?.scrollLeft || 0,
                };
              }}
              onPointerMove={(e) => {
                const d = drag.current;
                if (!d || d.id !== item.block.id || d.pointer !== e.pointerId) return;
                updateTextBlock(d.id, {
                  x: Math.round(Math.max(0, Math.min(layout.width - item.width,
                    d.x + (e.clientX - d.clientX + (scroll.current?.scrollLeft || 0) - d.scrollX) / ZOOM))),
                  y: Math.round(Math.max(0, Math.min(HEAD_PX - item.height, d.y + (e.clientY - d.clientY) / ZOOM))),
                });
              }}
              onPointerUp={(e) => {
                if (drag.current?.pointer !== e.pointerId) return;
                drag.current = null;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
              }}
              onPointerCancel={() => { drag.current = null; }}
              onLostPointerCapture={() => { drag.current = null; }}
              onKeyDown={(e) => {
                const delta = e.shiftKey ? 10 : 1;
                const offsets: Record<string, [number, number]> = {
                  ArrowLeft: [-delta, 0], ArrowRight: [delta, 0], ArrowUp: [0, -delta], ArrowDown: [0, delta],
                };
                const offset = offsets[e.key];
                if (!offset) return;
                e.preventDefault();
                updateTextBlock(item.block.id, {
                  x: Math.max(0, Math.min(layout.width - item.width, item.x + offset[0])),
                  y: Math.max(0, Math.min(HEAD_PX - item.height, item.y + offset[1])),
                });
              }} />
          );
        })}
      </div>
    </div>
  );
}
