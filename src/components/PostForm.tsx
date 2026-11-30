"use client";

import "@/app/articles/articles.css";
import { useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { EditorContent } from "@tiptap/react";
import type { Post } from "@/lib/posts";
import { uploadImageAction } from "@/app/admin/actions";
import { prepareImage } from "@/lib/prepare-image";
import {
  EditorToolbar,
  imagesIn,
  insertImages,
  useArticleEditor,
} from "@/components/ArticleEditor";

type Props = {
  post?: Post;
  action: (formData: FormData) => Promise<void>;
};

const field =
  "w-full rounded-lg border border-line bg-background px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-accent";
const quietButton =
  "rounded-lg border border-line px-3 py-1.5 text-sm text-muted transition-colors hover:bg-white/5 hover:text-foreground disabled:opacity-50";

async function uploadImage(file: File): Promise<string> {
  const { blob, width, height } = await prepareImage(file);
  const data = new FormData();
  data.set("file", blob, "image");
  data.set("width", String(width));
  data.set("height", String(height));
  const result = await uploadImageAction(data);
  if ("error" in result) throw new Error(result.error);
  return result.url;
}

export default function PostForm({ post, action }: Props) {
  const [cover, setCover] = useState(post?.cover_image ?? "");
  const [uploads, setUploads] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const coverPicker = useRef<HTMLInputElement>(null);
  const bodyPicker = useRef<HTMLInputElement>(null);

  async function track<T>(work: Promise<T>): Promise<T | undefined> {
    setError("");
    setUploads((count) => count + 1);
    try {
      return await work;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Upload failed.");
    } finally {
      setUploads((count) => count - 1);
    }
  }

  const upload = (file: File) => track(uploadImage(file));
  const { editor, output } = useArticleEditor(post?.content ?? "", upload);

  async function addCover(files: File[]) {
    if (files.length === 0) return;
    const url = await upload(files[0]);
    if (url) setCover(url);
  }

  function onCoverDrop(event: DragEvent) {
    const files = imagesIn(event.dataTransfer.files);
    setDragging(false);
    if (files.length === 0) return;
    event.preventDefault();
    addCover(files);
  }

  // Enter in the title moves on to the text, as in a document.
  function onTitleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    editor?.commands.focus("start");
  }

  const busy = uploads > 0 || !editor;
  const published = post?.published === 1;

  return (
    <form action={action}>
      {post && <input type="hidden" name="id" value={post.id} />}
      <input type="hidden" name="cover_image" value={cover} />
      <input
        ref={output}
        type="hidden"
        name="content"
        defaultValue={post?.content ?? ""}
      />

      <EditorToolbar
        editor={editor}
        onAddImage={() => bodyPicker.current?.click()}
      >
        <p
          role={error ? "alert" : "status"}
          className={`text-sm ${error ? "text-red-400" : "text-muted"}`}
        >
          {error ||
            (uploads > 0 &&
              `Uploading ${uploads} image${uploads === 1 ? "" : "s"}…`)}
        </p>
        {/* The button pressed decides whether the article is public. */}
        <button type="submit" disabled={busy} className={quietButton}>
          {published ? "Unpublish" : "Save draft"}
        </button>
        <button
          type="submit"
          name="published"
          value="on"
          disabled={busy}
          className="rounded-lg bg-accent px-4 py-1.5 text-sm font-medium text-black transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {published ? "Save changes" : "Publish"}
        </button>
      </EditorToolbar>
      <input
        ref={bodyPicker}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          if (editor) insertImages(editor, imagesIn(event.target.files), upload);
          event.target.value = "";
        }}
      />

      <label htmlFor="title" className="sr-only">
        Title
      </label>
      <textarea
        id="title"
        name="title"
        required
        rows={1}
        defaultValue={post?.title}
        placeholder="Title"
        onKeyDown={onTitleKeyDown}
        className="editor-title mt-10"
      />

      <div className="mt-8 min-h-[50vh]">
        <EditorContent editor={editor} />
      </div>
      <p className="mt-6 text-sm text-muted">
        Select text to style it with the toolbar. To add a picture, use Image
        or drop or paste it into the text, then type its caption underneath.
      </p>

      <section
        aria-labelledby="details-heading"
        className="mt-14 space-y-6 border-t border-line pt-8"
      >
        <h2 id="details-heading" className="text-lg font-semibold">
          Article details
        </h2>

        <div>
          <p className="mb-1.5 text-sm text-muted">
            Cover image{" "}
            <span className="opacity-60">(optional, shown on cards and above the text)</span>
          </p>
          <div
            onDragOver={(event) => {
              if (![...event.dataTransfer.types].includes("Files")) return;
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onCoverDrop}
            className={`overflow-hidden rounded-lg border bg-background transition-colors ${
              dragging ? "border-accent" : "border-line"
            }`}
          >
            {cover ? (
              <div className="flex flex-wrap items-center gap-4 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of the stored URL */}
                <img
                  src={cover}
                  alt="Cover preview"
                  className="aspect-[3/2] w-48 rounded-md bg-card object-cover"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    className={quietButton}
                    onClick={() => coverPicker.current?.click()}
                    disabled={uploads > 0}
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    className={quietButton}
                    onClick={() => setCover("")}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => coverPicker.current?.click()}
                disabled={uploads > 0}
                className="flex w-full flex-col items-center gap-1 px-4 py-8 text-sm text-muted transition-colors hover:bg-white/5 hover:text-foreground"
              >
                <span className="font-medium text-foreground">
                  Add a cover image
                </span>
                <span>Click to choose, or drop an image here</span>
              </button>
            )}
          </div>
          <input
            ref={coverPicker}
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => {
              addCover(imagesIn(event.target.files));
              event.target.value = "";
            }}
          />
        </div>

        <div>
          <label htmlFor="excerpt" className="mb-1.5 block text-sm text-muted">
            Short description{" "}
            <span className="opacity-60">(optional, shown on cards and under the title)</span>
          </label>
          <textarea
            id="excerpt"
            name="excerpt"
            rows={2}
            defaultValue={post?.excerpt}
            placeholder="One or two sentences that make people want to read on."
            className={`${field} resize-y`}
          />
        </div>

        <div>
          <label htmlFor="tags" className="mb-1.5 block text-sm text-muted">
            Tags <span className="opacity-60">(comma separated)</span>
          </label>
          <input
            id="tags"
            name="tags"
            defaultValue={post?.tags}
            placeholder="web3, support, notes"
            className={field}
          />
        </div>

        {post && (
          <p className="text-sm text-muted">
            Address:{" "}
            <span className="font-mono text-foreground">/articles/{post.slug}</span>
            {" "}(stays the same when the title changes)
          </p>
        )}
      </section>
    </form>
  );
}
