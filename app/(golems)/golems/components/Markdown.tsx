import Link from "next/link";
import type { ReactNode } from "react";

export function markdownLink(resolve: (href: string) => string | null) {
  return function MarkdownLink({ href, children }: { href?: string; children?: ReactNode }) {
    const url = href && resolve(href);
    if (!url) return <>{children}</>;
    const style = "text-[#2dd4a8] underline underline-offset-2 hover:text-[#71e7c9]";
    return url.startsWith("/") ? (
      <Link className={style} href={url}>{children}</Link>
    ) : (
      <a className={style} href={url}>{children}</a>
    );
  };
}
