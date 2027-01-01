import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import GolemsEcosystem from "../GolemsEcosystem";

describe("GolemsEcosystem", () => {
  it("names the servers without counting their tools", () => {
    const html = renderToStaticMarkup(createElement(GolemsEcosystem));
    expect(html).toContain("3 open-source MCP servers. Persistent memory");
    expect(html).not.toMatch(/\d+ (?:MCP )?tools/);
  });
});
