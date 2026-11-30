"use client";

import { useRef, type ReactNode } from "react";
import {
  NodeViewWrapper,
  ReactNodeViewRenderer,
  useEditor,
  useEditorState,
  type ChainedCommands,
  type Editor,
  type ReactNodeViewProps,
} from "@tiptap/react";
import type { TiptapEditorHTMLElement } from "@tiptap/core";
import type { EditorView } from "@tiptap/pm/view";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { Placeholder } from "@tiptap/extensions";
import { Markdown } from "@tiptap/markdown";
import {
  ImageSquare,
  LinkSimple,
  ListBullets,
  ListNumbers,
  Quotes,
  TextB,
  TextHThree,
  TextHTwo,
  TextItalic,
  type Icon,
} from "@phosphor-icons/react";
import { splitParagraphs } from "@/lib/markdown";
import { readingFont } from "@/lib/reading-font";

type Upload = (file: File) => Promise<string | undefined>;

// Backslash-escape characters that would end the Markdown field early.
const escape = (text: string, chars: RegExp) => text.replace(chars, "\\$&");

// Images show as they will on the page, with the caption typed beneath.
// The caption is stored as the Markdown image title: ![alt](src "Caption").
function FigureView({ node, updateAttributes }: ReactNodeViewProps) {
  const { src, alt, title } = node.attrs;
  return (
    <NodeViewWrapper as="figure" className="article-figure">
      {/* eslint-disable-next-line @next/next/no-img-element -- editor preview of an upload */}
      <img src={src} alt={alt ?? ""} data-drag-handle />
      <input
        value={title ?? ""}
        onChange={(event) => updateAttributes({ title: event.target.value || null })}
        placeholder="Add a caption (optional)"
        aria-label="Image caption"
        className="article-caption-input"
      />
    </NodeViewWrapper>
  );
}

const Figure = Image.extend({
  addNodeView: () => ReactNodeViewRenderer(FigureView),
  renderMarkdown: (node) => {
    const { src, alt, title } = node.attrs ?? {};
    const caption = title ? ` "${escape(title, /["\\]/g)}"` : "";
    return `![${escape(alt ?? "", /[[\]\\]/g)}](${src}${caption})`;
  },
});

// "team-call_2.png" becomes "team call 2"; generic names give an empty alt.
function altFromName(file: File): string {
  const name = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();
  return /^(image|img|screenshot|untitled)?\s*\d*$/i.test(name) ? "" : name;
}

// Tiptap keeps its editor on the editable element.
const editorOf = (view: EditorView) => (view.dom as TiptapEditorHTMLElement).editor;

export const imagesIn = (files: FileList | null | undefined) =>
  [...(files ?? [])].filter((file) => file.type.startsWith("image/"));

// Each image shows at once from the file itself; the stored address replaces
// it when the upload finishes, or the image is taken out if it fails.
export function insertImages(
  editor: Editor,
  files: File[],
  upload: Upload,
  at?: number
) {
  const previews = files.map((file) => URL.createObjectURL(file));
  const nodes = files.map((file, index) => ({
    type: "image",
    attrs: { src: previews[index], alt: altFromName(file) },
  }));
  const chain = editor.chain().focus();
  (at === undefined ? chain.insertContent(nodes) : chain.insertContentAt(at, nodes)).run();

  files.forEach(async (file, index) => {
    const url = await upload(file);
    URL.revokeObjectURL(previews[index]);
    if (editor.isDestroyed) return;
    const { tr, doc } = editor.state;
    doc.descendants((node, pos) => {
      if (node.type.name !== "image" || node.attrs.src !== previews[index]) return;
      if (url) tr.setNodeMarkup(pos, undefined, { ...node.attrs, src: url });
      else tr.delete(pos, pos + node.nodeSize);
    });
    editor.view.dispatch(tr.setMeta("addToHistory", false));
  });
}

// The article is edited in its published styles and stored as Markdown,
// which `output` (a hidden form field) always holds.
export function useArticleEditor(markdown: string, upload: Upload) {
  const output = useRef<HTMLInputElement>(null);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        underline: false,
        link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
      }),
      Figure,
      Placeholder.configure({ placeholder: "Start writing…" }),
      Markdown,
    ],
    content: splitParagraphs(markdown),
    contentType: "markdown",
    editorProps: {
      attributes: {
        class: `article-body article-editor ${readingFont.variable}`,
        "aria-label": "Article text",
      },
      handlePaste: (view, event) => {
        const files = imagesIn(event.clipboardData?.files);
        const editor = editorOf(view);
        if (files.length === 0 || !editor) return false;
        insertImages(editor, files, upload);
        return true;
      },
      handleDrop: (view, event, _slice, moved) => {
        const files = imagesIn(event.dataTransfer?.files);
        const editor = editorOf(view);
        if (moved || files.length === 0 || !editor) return false;
        const at = view.posAtCoords({ left: event.clientX, top: event.clientY });
        insertImages(editor, files, upload, at?.pos);
        return true;
      },
    },
    onUpdate: ({ editor }) => {
      if (output.current) output.current.value = editor.getMarkdown();
    },
  });
  return { editor, output };
}

function addLink(editor: Editor) {
  const current: string | undefined = editor.getAttributes("link").href;
  const url = window.prompt(
    "Link address (leave empty to remove the link)",
    current ?? "https://"
  );
  if (url === null) return;
  const chain = editor.chain().focus().extendMarkRange("link");
  // "example.com" would otherwise link to a page on this site.
  const typed = url.trim();
  const href = /^([a-z][a-z\d+.-]*:|\/|#)/i.test(typed) ? typed : `https://${typed}`;
  if (!typed || typed === "https://") chain.unsetLink().run();
  else if (editor.state.selection.empty && !current)
    chain
      .insertContent({ type: "text", text: href, marks: [{ type: "link", attrs: { href } }] })
      .run();
  else chain.setLink({ href }).run();
}

const TOOLS: {
  label: string;
  icon: Icon;
  is: [string, Record<string, unknown>?];
  run: (chain: ChainedCommands) => ChainedCommands;
}[] = [
  { label: "Heading", icon: TextHTwo, is: ["heading", { level: 2 }], run: (c) => c.toggleHeading({ level: 2 }) },
  { label: "Subheading", icon: TextHThree, is: ["heading", { level: 3 }], run: (c) => c.toggleHeading({ level: 3 }) },
  { label: "Bold", icon: TextB, is: ["bold"], run: (c) => c.toggleBold() },
  { label: "Italic", icon: TextItalic, is: ["italic"], run: (c) => c.toggleItalic() },
  { label: "Quote", icon: Quotes, is: ["blockquote"], run: (c) => c.toggleBlockquote() },
  { label: "Bulleted list", icon: ListBullets, is: ["bulletList"], run: (c) => c.toggleBulletList() },
  { label: "Numbered list", icon: ListNumbers, is: ["orderedList"], run: (c) => c.toggleOrderedList() },
];

const tool =
  "grid size-8 place-items-center rounded-md sm:size-9 text-muted transition-colors hover:bg-white/5 hover:text-foreground aria-pressed:bg-white/10 aria-pressed:text-foreground disabled:opacity-40";

export function EditorToolbar({
  editor,
  onAddImage,
  children,
}: {
  editor: Editor | null;
  onAddImage: () => void;
  children: ReactNode;
}) {
  const active = useEditorState({
    editor,
    selector: ({ editor }) =>
      editor
        ? [...TOOLS.map(({ is }) => editor.isActive(...is)), editor.isActive("link")]
        : [],
  });

  return (
    <div className="sticky top-0 z-10 -mx-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line bg-background px-3 py-2">
      {/* Buttons keep focus in the text, so the selection and scroll stay put. */}
      <div
        role="toolbar"
        aria-label="Formatting"
        className="flex flex-wrap items-center gap-0.5"
        onMouseDown={(event) => event.preventDefault()}
      >
        {TOOLS.map(({ label, icon: Icon, run }, index) => (
          <button
            key={label}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={active?.[index] ?? false}
            disabled={!editor}
            onClick={() => editor && run(editor.chain().focus()).run()}
            className={tool}
          >
            <Icon size={20} aria-hidden="true" />
          </button>
        ))}
        <button
          type="button"
          title="Link"
          aria-label="Link"
          aria-pressed={active?.[TOOLS.length] ?? false}
          disabled={!editor}
          onClick={() => editor && addLink(editor)}
          className={tool}
        >
          <LinkSimple size={20} aria-hidden="true" />
        </button>
        <span className="mx-1.5 hidden h-5 w-px bg-line sm:block" aria-hidden="true" />
        <button
          type="button"
          title="Add an image"
          disabled={!editor}
          onClick={onAddImage}
          className="flex h-8 items-center gap-2 rounded-md px-1.5 text-sm sm:h-9 text-muted transition-colors hover:bg-white/5 hover:text-foreground disabled:opacity-40 sm:px-2.5"
        >
          <ImageSquare size={20} aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Image</span>
        </button>
      </div>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  );
}
