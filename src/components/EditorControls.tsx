import { useEffect, useState } from "react";
import { FONTS, FONT_ORDER } from "../data";
import { DEFAULT_DRAWING_MM, MAX_LABEL_MM, MIN_LABEL_MM } from "../drawing";
import { useStore } from "../store";
import { css, SEC_LABEL, seg } from "../ui";
import type { FontFamily } from "../types";

const hint = css("font-size:11px;color:#8a8a92;line-height:1.5;margin-top:8px;");
const field = css("width:100%;padding:9px;border-radius:8px;border:1px solid rgba(255,255,255,.15);background:#161619;color:#f2f2f4;");

export function FontPicker({ value, onChange }: { value?: FontFamily; onChange?: (font: FontFamily) => void } = {}) {
  const s = useStore();
  const selectedFont = value ?? s.state.fontFamily;
  const selectFont = onChange ?? s.setFontFamily;
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  return (
    <div>
      <div style={css(SEC_LABEL)}>Typeface</div>
      <div style={css("display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;")}>
        {FONT_ORDER.map((id) => (
          <button key={id} onClick={() => selectFont(id)}
            style={{ ...css(seg(selectedFont === id)), fontFamily: FONTS[id].stack }}>
            {FONTS[id].label}
          </button>
        ))}
        {s.state.customFonts.map((font) => (
          <button key={font.id} title={font.label} onClick={() => selectFont(font.id)}
            style={{ ...css(seg(selectedFont === font.id)), fontFamily: `"${font.id}"`, maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis" }}>
            {font.label}
          </button>
        ))}
      </div>
      <label style={hint}>
        Import fonts (TTF / OTF / WOFF)
        <input aria-label="Import font files" type="file" accept=".ttf,.otf,.woff,.woff2" multiple disabled={loading}
          style={{ ...field, marginTop: 6, fontSize: 11 }}
          onChange={async (e) => {
            const files = Array.from(e.target.files || []);
            e.target.value = "";
            setLoading(true);
            setError("");
            const errors: string[] = [];
            for (const file of files) {
              try { await s.importFont(file); }
              catch { errors.push(`Could not load ${file.name}. Choose a valid font under 20 MB.`); }
            }
            setError(errors.join(" "));
            setLoading(false);
          }} />
      </label>
      <div style={hint}>{loading ? "Loading fonts…" : "Imported fonts stay available for this session. System font choices vary by computer."}</div>
      {error && <div role="alert" style={{ ...hint, color: "#ff8a7e" }}>{error}</div>}
    </div>
  );
}

export function LabelLength() {
  const { state, patch } = useStore();
  const [draft, setDraft] = useState(String(state.labelLength || DEFAULT_DRAWING_MM));
  useEffect(() => setDraft(String(state.labelLength || DEFAULT_DRAWING_MM)), [state.labelLength]);
  const commit = () => {
    const n = Number(draft);
    const value = Number.isFinite(n) ? Math.min(MAX_LABEL_MM, Math.max(MIN_LABEL_MM, Math.round(n))) : DEFAULT_DRAWING_MM;
    setDraft(String(value));
    patch({ labelLength: value, print: null });
  };
  return (
    <div>
      <div style={css(SEC_LABEL)}>Label length</div>
      <div style={css("display:flex;gap:6px;margin-bottom:8px;")}>
        <button style={css(seg(!state.labelLength))} onClick={() => patch({ labelLength: 0 })}>
          {state.mode === "drawing" || state.mode === "layout" ? "Default (60 mm)" : "Auto"}
        </button>
        <button style={css(seg(!!state.labelLength))} onClick={() => patch({ labelLength: DEFAULT_DRAWING_MM })}>Custom</button>
      </div>
      {!!state.labelLength && (
        <label style={hint}>
          Content length (mm)
          <input aria-label="Label length in millimetres" type="number" min={MIN_LABEL_MM} max={MAX_LABEL_MM} step={1}
            value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={commit}
            onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
            style={field} />
        </label>
      )}
      <div style={hint}>
        {MIN_LABEL_MM}–{MAX_LABEL_MM} mm, approximate; printer feed/cut margins add extra tape.
        {state.mode === "drawing"
          ? " Shortening hides drawing outside the canvas without deleting it."
          : state.mode === "layout"
            ? " Blocks stay within the canvas; long text expands the label. Positions are in printer pixels."
            : " Text and barcodes expand the label if needed, so content is never cropped."}
      </div>
    </div>
  );
}

export function DrawingTools() {
  const { state, patch } = useStore();
  return (
    <div>
      <div style={css(SEC_LABEL)}>Drawing tools</div>
      <div style={css("display:flex;gap:6px;flex-wrap:wrap;")}>
        <button onClick={() => patch({ drawTool: "pen" })} style={css(seg(state.drawTool === "pen"))}>Pen</button>
        <button onClick={() => patch({ drawTool: "eraser" })} style={css(seg(state.drawTool === "eraser"))}>Eraser</button>
        <button disabled={!state.drawing.length} onClick={() => patch({ drawing: state.drawing.slice(0, -1) })} style={css(seg(false))}>Undo</button>
        <button disabled={!state.drawing.length} onClick={() => patch({ drawing: [] })} style={css(seg(false))}>Clear</button>
      </div>
      <label style={{ ...hint, display: "block" }}>
        Brush size: {state.brushSize} px
        <input aria-label="Brush size" type="range" min={1} max={8} value={state.brushSize}
          onChange={(e) => patch({ brushSize: +e.target.value })} style={{ width: "100%", accentColor: "#2fc46a" }} />
      </label>
      <div style={hint}>Draw directly on the label with a mouse, pen or touch. Each square is one printed pixel. Scroll horizontally for long labels.</div>
    </div>
  );
}
