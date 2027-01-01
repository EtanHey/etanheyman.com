import { describe, expect, it } from "vitest";
import { flattenNav, getDocsNav } from "../docs-nav";
import { docHref, skillHref } from "../markdown-links";

describe("published Markdown destinations", () => {
  const published = new Set(flattenNav(getDocsNav()).map(({ slug }) => slug));

  it.each([
    ["architecture", "./deployment/railway.md", "/golems/docs/deployment/railway"],
    ["configuration/secrets", "./env-vars.md#gmail", "/golems/docs/configuration/env-vars#gmail"],
    ["deployment/railway", "../architecture.md", "/golems/docs/architecture"],
    ["architecture", "./_archived/cloud-worker.md", null],
    ["architecture", "./missing.md", null],
  ])("resolves %s → %s", (slug, href, expected) => {
    expect(docHref(slug, href, published)).toBe(expected);
  });

  it("preserves source directory, parent references and fragments", () => {
    const root = "https://github.com/EtanHey/golems/blob/master/";
    expect(skillHref("pr-loop", "references/full-stop.md")).toBe(root + "skills/golem-powers/pr-loop/references/full-stop.md");
    expect(skillHref("large-plan", "../pr-loop/SKILL.md#visual-proof")).toBe(root + "skills/golem-powers/pr-loop/SKILL.md#visual-proof");
    expect(skillHref("pr-loop", "../../../standards/vercel-deploys.md")).toBe(root + "standards/vercel-deploys.md");
    expect(skillHref("orc", "../audio-dashboard/workflows/creation-steps.md")).toBeNull();
    expect(skillHref("pr-loop", "adapters/")).toContain("/tree/master/skills/golem-powers/pr-loop/adapters/");
    expect(skillHref("pr-loop", "#pick-the-proof")).toBe("#pick-the-proof");
  });
});
