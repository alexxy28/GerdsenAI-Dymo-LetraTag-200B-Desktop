import { useEffect, useRef, type PointerEvent } from "react";
import { paint } from "../raster";
import { useStore } from "../store";

const ZOOM = 8;

export function DrawingCanvas() {
  const { state, bitmap, startStroke, extendStroke } = useStore();
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointer = useRef<number | null>(null);
  useEffect(() => {
    if (!canvas.current) return;
    paint(canvas.current, bitmap, state, "drawing");
    canvas.current.style.width = `${bitmap.w * ZOOM}px`;
    canvas.current.style.height = `${bitmap.h * ZOOM}px`;
  }, [bitmap, state.tape, state.invert, state.mode]);

  const point = (e: PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(bitmap.w - 1, Math.floor((e.clientX - rect.left) * bitmap.w / rect.width))),
      y: Math.max(0, Math.min(bitmap.h - 1, Math.floor((e.clientY - rect.top) * bitmap.h / rect.height))),
    };
  };
  const finish = (e: PointerEvent<HTMLCanvasElement>) => {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };
  return (
    <div style={{ width: "100%", overflowX: "auto", padding: "8px 0" }}>
      <div style={{ position: "relative", width: bitmap.w * ZOOM, height: bitmap.h * ZOOM }}>
        <canvas ref={canvas} className="gcv" aria-label="Label drawing canvas"
          style={{ display: "block", touchAction: "none", cursor: state.drawTool === "pen" ? "crosshair" : "cell" }}
          onPointerDown={(e) => {
            if (e.button !== 0 || pointer.current !== null) return;
            e.preventDefault();
            pointer.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            startStroke(point(e));
          }}
          onPointerMove={(e) => {
            if (pointer.current === e.pointerId) extendStroke(point(e));
          }}
          onPointerUp={(e) => {
            if (pointer.current === e.pointerId) extendStroke(point(e));
            finish(e);
          }}
          onPointerCancel={finish}
          onLostPointerCapture={() => { pointer.current = null; }} />
        <div style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          backgroundImage: "linear-gradient(to right,rgba(80,80,80,.18) 1px,transparent 1px),linear-gradient(to bottom,rgba(80,80,80,.18) 1px,transparent 1px)",
          backgroundSize: `${ZOOM}px ${ZOOM}px`,
        }} />
      </div>
    </div>
  );
}
