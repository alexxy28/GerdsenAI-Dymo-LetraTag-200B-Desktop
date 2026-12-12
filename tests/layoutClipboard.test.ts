import { describe, expect, it } from "vitest";
import { layoutClipboardAction } from "../src/layoutClipboard";

const event = (changes = {}) => ({
  key: "c", ctrlKey: true, metaKey: false, altKey: false, shiftKey: false, defaultPrevented: false,
  ...changes,
});
const context = { enabled: true, editing: false, hasSelection: true, canPaste: true };

describe("layout block clipboard shortcuts", () => {
  it("supports Ctrl+C / Ctrl+V and Cmd+C / Cmd+V", () => {
    expect(layoutClipboardAction(event(), context)).toBe("copy");
    expect(layoutClipboardAction(event({ key: "v" }), context)).toBe("paste");
    expect(layoutClipboardAction(event({ ctrlKey: false, metaKey: true, key: "C" }), context)).toBe("copy");
    expect(layoutClipboardAction(event({ ctrlKey: false, metaKey: true, key: "V" }), context)).toBe("paste");
  });
  it("leaves native text-field copy and paste alone", () => {
    expect(layoutClipboardAction(event(), { ...context, editing: true })).toBeNull();
    expect(layoutClipboardAction(event({ key: "v" }), { ...context, editing: true })).toBeNull();
  });
  it("does not handle shortcuts outside layout or behind dialogs", () => {
    expect(layoutClipboardAction(event(), { ...context, enabled: false })).toBeNull();
  });
  it("requires a selected block to copy, and copied data to paste", () => {
    expect(layoutClipboardAction(event(), { ...context, hasSelection: false })).toBeNull();
    expect(layoutClipboardAction(event({ key: "v" }), { ...context, canPaste: false })).toBeNull();
    expect(layoutClipboardAction(event({ key: "v" }), { ...context, hasSelection: false })).toBe("paste");
  });
  it("leaves unrelated or already handled shortcuts alone", () => {
    for (const changes of [{ ctrlKey: false }, { altKey: true }, { shiftKey: true }, { defaultPrevented: true }, { key: "p" }]) {
      expect(layoutClipboardAction(event(changes), context)).toBeNull();
    }
  });
});
