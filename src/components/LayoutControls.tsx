import { HEAD_PX } from "../drawing";
import { textLayout } from "../layout";
import { useStore } from "../store";
import { css, SEC_LABEL, seg } from "../ui";
import { FontPicker } from "./EditorControls";

const field = css("width:100%;padding:9px;border-radius:8px;border:1px solid rgba(255,255,255,.15);background:#161619;color:#f2f2f4;");
const hint = css("font-size:11px;color:#8a8a92;line-height:1.5;");

export function LayoutControls() {
  const { state, patch, addTextBlock, updateTextBlock, removeTextBlock, copyTextBlock, pasteTextBlock, canPasteTextBlock } = useStore();
  const layout = textLayout(state.textBlocks, state.labelLength, state.stretch);
  const selected = layout.blocks.find((b) => b.block.id === state.selectedBlockId);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <button onClick={addTextBlock} style={css(seg(false))}>+ Add text block</button>
      <div style={{ display: "flex", gap: 6 }}>
        <button disabled={!selected} onClick={copyTextBlock} title="Copy selected block (Ctrl+C / Cmd+C)"
          style={css(seg(false))}>Copy block</button>
        <button disabled={!canPasteTextBlock} onClick={pasteTextBlock} title="Paste copied block (Ctrl+V / Cmd+V)"
          style={css(seg(false))}>Paste block</button>
      </div>
      <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
        {state.textBlocks.map((b, i) => (
          <button key={b.id} title={b.text} aria-label={`Select text block ${i + 1}`}
            onClick={() => patch({ selectedBlockId: b.id })}
            style={{ ...css(seg(b.id === state.selectedBlockId)), maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis" }}>
            {i + 1}. {b.text || "(empty)"}
          </button>
        ))}
      </div>
      {selected ? (
        <>
          <label style={hint}>Block text
            <input aria-label="Block text" style={field} value={selected.block.text}
              onChange={(e) => updateTextBlock(selected.block.id, { text: e.target.value })} />
          </label>
          <FontPicker value={selected.block.fontFamily}
            onChange={(fontFamily) => updateTextBlock(selected.block.id, { fontFamily })} />
          <label style={hint}>Font size: {selected.block.size} px
            <input aria-label="Block font size" type="range" min={6} max={28} step={1} value={selected.block.size}
              onChange={(e) => updateTextBlock(selected.block.id, { size: +e.target.value })}
              style={{ width: "100%", accentColor: "#2fc46a" }} />
          </label>
          <button onClick={() => updateTextBlock(selected.block.id, { bold: !selected.block.bold })}
            style={css(seg(selected.block.bold))}>Bold block</button>
          <div style={css(SEC_LABEL)}>Position / align block</div>
          <div style={{ display: "flex", gap: 8 }}>
            <label style={hint}>X (px)
              <input aria-label="Block X position" type="number" min={0} max={layout.width - selected.width}
                value={selected.x} style={field}
                onChange={(e) => updateTextBlock(selected.block.id, { x: Math.max(0, Math.min(layout.width - selected.width, +e.target.value)) })} />
            </label>
            <label style={hint}>Y (px)
              <input aria-label="Block Y position" type="number" min={0} max={HEAD_PX - selected.height}
                value={selected.y} style={field}
                onChange={(e) => updateTextBlock(selected.block.id, { y: Math.max(0, Math.min(HEAD_PX - selected.height, +e.target.value)) })} />
            </label>
          </div>
          <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
            {(["Left", "Centre", "Right"] as const).map((label, i) => (
              <button key={label} onClick={() => updateTextBlock(selected.block.id, { x: Math.round((layout.width - selected.width) * i / 2) })}
                style={css(seg(false))}>{label}</button>
            ))}
            {(["Top", "Middle", "Bottom"] as const).map((label, i) => (
              <button key={label} onClick={() => updateTextBlock(selected.block.id, { y: Math.round((HEAD_PX - selected.height) * i / 2) })}
                style={css(seg(false))}>{label}</button>
            ))}
          </div>
          <button onClick={() => removeTextBlock(selected.block.id)} style={css(seg(false))}>Delete block</button>
        </>
      ) : <div style={hint}>Add a block, or select one on the label to edit it.</div>}
      <div style={hint}>Drag blocks on the label. Use arrow keys on a focused block to move 1 px (Shift: 10 px). Ctrl+C / Ctrl+V (Mac: Cmd+C / Cmd+V) copies and pastes the selected block with its font, size and style. The block clipboard lasts for this app session. Selection outlines do not print. All blocks print together.</div>
    </div>
  );
}
