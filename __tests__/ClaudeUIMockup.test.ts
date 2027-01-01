import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ClaudeUIMockup } from "@/app/(portfolio)/projects/[slug]/components/ClaudeUIMockup";

describe("ClaudeUIMockup", () => {
  it("highlights the selected result without drawing a gutter trace", () => {
    const html = renderToStaticMarkup(createElement(ClaudeUIMockup));
    expect(html).not.toContain("data-trace");
    const rows = html.match(
      /<div[^>]*style="[^"]*opacity:0\.55[^"]*"[^>]*>.*?<\/div>/g,
    );
    expect(rows).toHaveLength(2);
    expect(rows![0]).toContain("#2  RLS");
    expect(rows![1]).toContain("Project: golems");
  });

  it("renders the whole exchange and links both code samples to source lines before hydration", () => {
    const html = renderToStaticMarkup(createElement(ClaudeUIMockup));
    expect(html).toContain("How did I implement the auth middleware?");
    expect(html).toContain("auth middleware implementation");
    expect(html).toContain("extracts the user ID for downstream handlers.");
    const buttons = html.match(/<button[^>]+aria-pressed[^>]*>.*?<\/button>/g);
    expect(buttons).toHaveLength(2);
    for (const [index, term] of ["shared/auth.ts", "verifyToken()"].entries()) {
      const button = buttons![index];
      expect(button).toContain(term);
      expect(button).toContain(`aria-pressed="${index === 1}"`);
      const id = button.match(/aria-describedby="([^"]+)"/)?.[1];
      expect(id).toBeTruthy();
      const line = html.split(`id="${id}"`)[1]?.split("</div>")[0];
      expect(line).toContain(term);
      expect(line).toContain(index === 0 ? "#1  JWT" : "RS256 + refresh");
    }
  });

  it.each([
    ["unmatched", ["nothing here"]],
    ["substring", ["other/one.tsx", "src/one.ts"]],
    ["ambiguous", ["#1 one.ts", "#2 one.ts"]],
    ["repeated within one line", ["one.ts and one.ts"]],
  ] as const)("leaves %s code readable without a citation", (_, lines) => {
    const html = renderToStaticMarkup(
      createElement(ClaudeUIMockup, {
        autoplay: false,
        messages: [
          { type: "tool_result", lines: [...lines] },
          { type: "assistant", text: "Read `one.ts` today." },
        ],
      }),
    );
    expect(html).toContain("today.");
    expect(html).toContain(">one.ts</code>");
    expect(html).not.toContain("aria-pressed");
    expect(html).not.toContain("aria-describedby");
  });

  it("only uses a unique source from the answer's own exchange", () => {
    const html = renderToStaticMarkup(
      createElement(ClaudeUIMockup, {
        messages: [
          { type: "tool_result", lines: ["before.ts"] },
          { type: "user", text: "Which file?" },
          { type: "tool_result", lines: ["See one.ts here"] },
          { type: "assistant", text: "`before.ts` `one.ts` `later.ts`" },
          { type: "tool_result", lines: ["later.ts"] },
        ],
      }),
    );
    expect(html.match(/aria-pressed/g)).toHaveLength(1);
    expect(html).not.toContain("opacity:0.55");
    expect(html).toMatch(
      /<button[^>]+aria-pressed[^>]*>[^<]*<code[^>]*>one\.ts<\/code><\/button>/,
    );
  });
});
