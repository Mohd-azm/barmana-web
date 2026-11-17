import { Fragment, type ReactNode } from "react";
import { OptimizedImage } from "@/components/ui/optimized-image";
import type { CmsMedia, ContentNode } from "@/lib/cms/types";
import { safeLink } from "@/lib/cms/document";
export function CmsDocument({
  document,
  media,
}: {
  document: ContentNode;
  media: Record<string, CmsMedia>;
}) {
  function render(node: ContentNode, index: number): ReactNode {
    const children = node.content?.map((child, i) => render(child, i));
    const style = {
      textAlign: node.attrs?.textAlign as
        "left" | "right" | "center" | "justify" | undefined,
    };
    const dir = node.attrs?.dir as "rtl" | "ltr" | "auto" | undefined;
    switch (node.type) {
      case "doc":
        return <Fragment key={index}>{children}</Fragment>;
      case "text":
        return (
          <Fragment key={index}>
            {(node.marks || []).reduce<ReactNode>((text, mark, i) => {
              if (mark.type === "bold") return <strong key={i}>{text}</strong>;
              if (mark.type === "italic") return <em key={i}>{text}</em>;
              if (mark.type === "underline") return <u key={i}>{text}</u>;
              if (mark.type === "strike") return <s key={i}>{text}</s>;
              if (mark.type === "link" && safeLink(mark.attrs?.href || "")) {
                const external = /^https?:/.test(mark.attrs!.href);
                return (
                  <a
                    key={i}
                    href={mark.attrs!.href}
                    {...(external
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                  >
                    {text}
                  </a>
                );
              }
              return text;
            }, node.text || "")}
          </Fragment>
        );
      case "paragraph":
        return (
          <p key={index} style={style} dir={dir}>
            {children?.length ? children : <br />}
          </p>
        );
      case "heading": {
        const H =
          Number(node.attrs?.level) === 4
            ? "h4"
            : Number(node.attrs?.level) === 3
              ? "h3"
              : "h2";
        return (
          <H key={index} id={`section-${index}`} style={style} dir={dir}>
            {children}
          </H>
        );
      }
      case "bulletList":
        return <ul key={index}>{children}</ul>;
      case "orderedList":
        return (
          <ol key={index} start={Number(node.attrs?.start) || 1}>
            {children}
          </ol>
        );
      case "listItem":
        return <li key={index}>{children}</li>;
      case "blockquote":
        return <blockquote key={index}>{children}</blockquote>;
      case "horizontalRule":
        return <hr key={index} />;
      case "hardBreak":
        return <br key={index} />;
      case "table":
        return (
          <div className="cms-table-scroll" key={index}>
            <table>
              <tbody>{children}</tbody>
            </table>
          </div>
        );
      case "tableRow":
        return <tr key={index}>{children}</tr>;
      case "tableHeader":
        return (
          <th
            key={index}
            colSpan={Number(node.attrs?.colspan) || 1}
            rowSpan={Number(node.attrs?.rowspan) || 1}
          >
            {children}
          </th>
        );
      case "tableCell":
        return (
          <td
            key={index}
            colSpan={Number(node.attrs?.colspan) || 1}
            rowSpan={Number(node.attrs?.rowspan) || 1}
          >
            {children}
          </td>
        );
      case "image": {
        const m = media[String(node.attrs?.mediaId)];
        if (!m) return null;
        const alt = String(node.attrs?.alt || m.alt);
        return (
          <figure key={index} style={style}>
            <OptimizedImage
              src={`/media/${m.id}/960`}
              srcSet={[480, 960, 1600]
                .map((w) => `/media/${m.id}/${w} ${Math.min(w, m.width)}w`)
                .filter(
                  (v, i, a) =>
                    a.findIndex((x) => x.split(" ")[1] === v.split(" ")[1]) ===
                    i,
                )
                .join(", ")}
              sizes="(max-width: 767px) 100vw, 860px"
              alt={alt}
              width={m.width}
              height={m.height}
            />
            {(node.attrs?.caption || m.caption) && (
              <figcaption>
                {String(node.attrs?.caption || m.caption)}
              </figcaption>
            )}
          </figure>
        );
      }
      default:
        return null;
    }
  }
  return <div className="prose cms-prose">{render(document, 0)}</div>;
}
