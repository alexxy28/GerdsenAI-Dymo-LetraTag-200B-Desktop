/** Resolve only block shortcuts; never consume native copy/paste in form fields. */
export function layoutClipboardAction(
  event: Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey" | "defaultPrevented">,
  context: { enabled: boolean; editing: boolean; hasSelection: boolean; canPaste: boolean },
): "copy" | "paste" | null {
  if (!context.enabled || context.editing || event.defaultPrevented ||
    !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return null;
  const key = event.key.toLowerCase();
  if (key === "c" && context.hasSelection) return "copy";
  if (key === "v" && context.canPaste) return "paste";
  return null;
}
