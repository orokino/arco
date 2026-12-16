import { getMarkRange, Mark } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { markAsClipboardEdit } from "~/composer-undo-grouping";

// A display-only mark. The editor document, clipboard, undo history, and T3 all carry literal text.
// Entering the chip opens it for editing, without inserting a second undo step.
export const ArcoComposerLink = Mark.create({
  name: "arcoPastedUrl",
  inclusive: false,
  addAttributes() {
    return { title: { default: null } };
  },
  renderHTML({ HTMLAttributes }) {
    return ["span", { class: "arco-pasted-url", dir: "ltr", title: HTMLAttributes.title }, 0];
  },
  addProseMirrorPlugins() {
    const type = this.type;
    return [
      new Plugin({
        appendTransaction(transactions, _previous, next) {
          if (!transactions.some((tr) => tr.docChanged || tr.selectionSet || tr.storedMarksSet)) {
            return null;
          }
          const { $from, empty } = next.selection;
          if (!empty) return null;
          // The host's first arrow at a styled boundary changes stored marks, not the caret offset.
          const mark = type.isInSet(next.storedMarks ?? $from.marks());
          const left = $from.nodeBefore;
          const justEdited = left && type.isInSet(left.marks);
          if (!mark && (!justEdited || justEdited.attrs.title === left?.text)) return null;
          const range = getMarkRange($from, type, (mark || justEdited)?.attrs);
          if (!range) return null;
          return next.tr
            .removeMark(range.from, range.to, type)
            .removeStoredMark(type)
            .setMeta("addToHistory", false);
        },
      }),
    ];
  },
});

export function pasteArcoLink(view: EditorView, text: string): boolean {
  if (
    text.length > 2_048 ||
    !/^https?:\/\/[^\s<>\\]+$/i.test(text) ||
    /[\p{Control}\p{Format}]/u.test(text)
  ) {
    return false;
  }
  const link = URL.parse(text);
  if (!link || link.username || link.password) return false;
  const { schema, selection, tr } = view.state;
  const type = schema.marks.arcoPastedUrl;
  if (!type || !selection.$from.parent.type.allowsMarkType(type)) return false;
  const textNode = schema.text(text, [type.create({ title: text })]);
  view.dispatch(
    markAsClipboardEdit(tr.replaceSelectionWith(textNode, false), "paste").scrollIntoView(),
  );
  return true;
}
