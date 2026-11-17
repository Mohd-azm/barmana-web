"use client";
import { useEditor, EditorContent, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import { TableKit } from "@tiptap/extension-table";
import { useState, useEffect, useRef } from "react";
import { GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { MediaLibrary } from "./media-library";
import { safeLink, documentText } from "@/lib/cms/document";
import type { ContentNode, ArticleLanguage } from "@/lib/cms/types";
const CmsImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      mediaId: { default: null },
      caption: { default: "" },
      textAlign: { default: null },
    };
  },
  renderHTML({ node, HTMLAttributes }) {
    const alignment = ["left", "right", "center", "justify"].includes(
      node.attrs.textAlign,
    )
      ? node.attrs.textAlign
      : null;
    return [
      "figure",
      {
        "data-media-id": HTMLAttributes.mediaId,
        ...(alignment ? { style: `text-align: ${alignment}` } : {}),
      },
      [
        "img",
        {
          src: `/media/${HTMLAttributes.mediaId}/960`,
          alt: HTMLAttributes.alt || "",
        },
      ],
      ["figcaption", {}, HTMLAttributes.caption || ""],
    ];
  },
});
export function BlockEditor({
  document,
  language,
  csrf,
  onChange,
}: {
  document: ContentNode;
  language: ArticleLanguage;
  csrf: string;
  onChange: (doc: ContentNode) => void;
}) {
  const [picker, setPicker] = useState(false),
    [link, setLink] = useState(""),
    [error, setError] = useState(""),
    [blocks, setBlocks] = useState<ContentNode[]>(document.content || []);
  const dragIndex = useRef<number | null>(null),
    onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4] },
        code: false,
        codeBlock: false,
        link: { openOnClick: false },
      }),
      CmsImage,
      TableKit.configure({ table: { resizable: false } }),
      TextAlign.configure({ types: ["heading", "paragraph", "image"] }),
    ],
    content: document as JSONContent,
    editorProps: {
      attributes: {
        class: "cms-tiptap",
        role: "textbox",
        "aria-label": "متن مقاله",
        "aria-multiline": "true",
        dir: language === "fa" ? "rtl" : "ltr",
      },
    },
    onUpdate: ({ editor }) => {
      const doc = editor.getJSON() as ContentNode;
      setBlocks(doc.content || []);
      onChangeRef.current(doc);
    },
  });
  useEffect(() => {
    editor?.setOptions({
      editorProps: {
        attributes: {
          class: "cms-tiptap",
          role: "textbox",
          "aria-label": "متن مقاله",
          "aria-multiline": "true",
          dir: language === "fa" ? "rtl" : "ltr",
        },
      },
    });
  }, [editor, language]);
  if (!editor) return <p role="status">در حال آماده‌سازی ویرایشگر…</p>;
  function replace(next: ContentNode[]) {
    editor!.commands.setContent({
      type: "doc",
      content: next.length ? next : [{ type: "paragraph" }],
    } as JSONContent);
  }
  function move(from: number, to: number) {
    if (to < 0 || to >= blocks.length) return;
    const next = [...blocks];
    next.splice(to, 0, next.splice(from, 1)[0]);
    replace(next);
  }
  const controls = [
    ["پاراگراف", () => editor.chain().focus().setParagraph().run()],
    ...([1, 2, 3, 4] as const).map(
      (level) =>
        [
          `تیتر ${level}`,
          () => editor.chain().focus().toggleHeading({ level }).run(),
        ] as const,
    ),
    ["پررنگ", () => editor.chain().focus().toggleBold().run()],
    ["مورب", () => editor.chain().focus().toggleItalic().run()],
    ["زیرخط", () => editor.chain().focus().toggleUnderline().run()],
    ["فهرست نشانه‌دار", () => editor.chain().focus().toggleBulletList().run()],
    ["فهرست شماره‌دار", () => editor.chain().focus().toggleOrderedList().run()],
    ["نقل‌قول", () => editor.chain().focus().toggleBlockquote().run()],
    ["جداکننده", () => editor.chain().focus().setHorizontalRule().run()],
    [
      "جدول",
      () =>
        editor
          .chain()
          .focus()
          .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
          .run(),
    ],
    ["راست‌چین", () => editor.chain().focus().setTextAlign("right").run()],
    ["وسط‌چین", () => editor.chain().focus().setTextAlign("center").run()],
    ["چپ‌چین", () => editor.chain().focus().setTextAlign("left").run()],
    ["واگرد", () => editor.chain().focus().undo().run()],
    ["ازنو", () => editor.chain().focus().redo().run()],
  ] as const;
  return (
    <div className="cms-block-editor">
      <div
        className="cms-editor-toolbar"
        role="toolbar"
        aria-label="ابزارهای ویرایش متن"
      >
        {controls.map(([label, action]) => (
          <button key={label} type="button" onClick={() => action()}>
            {label}
          </button>
        ))}
        <button type="button" onClick={() => setPicker(true)}>
          افزودن تصویر
        </button>
        {editor.isActive("table") && (
          <>
            <button
              type="button"
              onClick={() => editor.chain().focus().addRowAfter().run()}
            >
              افزودن ردیف
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().addColumnAfter().run()}
            >
              افزودن ستون
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().deleteTable().run()}
            >
              حذف جدول
            </button>
          </>
        )}
      </div>
      <div className="cms-link-editor">
        <label>
          نشانی پیوند
          <input
            type="text"
            dir="ltr"
            value={link}
            maxLength={1500}
            placeholder="https://… یا /services"
            onChange={(e) => setLink(e.target.value)}
          />
        </label>
        <Button
          variant="outline"
          onClick={() => {
            if (!safeLink(link)) {
              setError("نشانی پیوند معتبر نیست.");
              return;
            }
            editor
              .chain()
              .focus()
              .extendMarkRange("link")
              .setLink({ href: link })
              .run();
            setError("");
          }}
        >
          درج پیوند
        </Button>
        <Button
          variant="ghost"
          onClick={() => editor.chain().focus().unsetLink().run()}
        >
          حذف پیوند
        </Button>
      </div>
      {error && (
        <p role="alert" className="cms-error">
          {error}
        </p>
      )}
      <EditorContent editor={editor} />
      <details className="cms-block-outline">
        <summary>
          ترتیب و مدیریت بلوک‌ها (
          {new Intl.NumberFormat("fa-IR").format(blocks.length)})
        </summary>
        <p>
          بلوک‌ها را بکشید یا با دکمه‌های بالا و پایین جابه‌جا کنید. هر ردیف
          امکان افزودن متن در همان موقعیت را دارد.
        </p>
        <ol>
          {blocks.map((block, index) => (
            <li
              key={index}
              draggable
              onDragStart={(e) => {
                dragIndex.current = index;
                e.dataTransfer.setData("text/plain", String(index));
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (dragIndex.current !== null) move(dragIndex.current, index);
                dragIndex.current = null;
              }}
              onDragEnd={() => {
                dragIndex.current = null;
              }}
            >
              <GripVertical size={18} aria-hidden="true" />
              <span>
                {block.type === "image"
                  ? "تصویر"
                  : block.type === "table"
                    ? "جدول"
                    : documentText(block).slice(0, 45) || "بلوک متن"}
              </span>
              <button
                type="button"
                aria-label={`بلوک ${index + 1} به بالا`}
                disabled={index === 0}
                onClick={() => move(index, index - 1)}
              >
                بالا
              </button>
              <button
                type="button"
                aria-label={`بلوک ${index + 1} به پایین`}
                disabled={index === blocks.length - 1}
                onClick={() => move(index, index + 1)}
              >
                پایین
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = [...blocks];
                  next.splice(index + 1, 0, { type: "paragraph" });
                  replace(next);
                }}
              >
                متن بعد از این
              </button>
              <button
                type="button"
                aria-label={`حذف بلوک ${index + 1}`}
                onClick={() => replace(blocks.filter((_, i) => i !== index))}
              >
                حذف
              </button>
            </li>
          ))}
        </ol>
      </details>
      {picker && (
        <Dialog
          title="افزودن تصویر به متن"
          className="cms-media-dialog"
          onClose={() => setPicker(false)}
        >
          <MediaLibrary
            csrf={csrf}
            onSelect={(media) => {
              editor
                .chain()
                .focus()
                .insertContent({
                  type: "image",
                  attrs: {
                    mediaId: media.id,
                    src: `/media/${media.id}/960`,
                    alt: media.alt,
                    caption: media.caption,
                  },
                })
                .run();
              setPicker(false);
            }}
          />
        </Dialog>
      )}
    </div>
  );
}
