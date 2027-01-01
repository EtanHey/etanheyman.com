import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { rows } from "@/e2e/support/rest";
import { getAllProjects } from "@/lib/projects";

vi.mock("@/lib/supabase/server", () => ({
  createClient: () => ({
    from: () => ({
      select: () => ({
        order: () => ({ data: rows, error: null }),
      }),
    }),
  }),
}));

describe("project logos", () => {
  const local = ["cantaloupe-ai", "ofektive-fitness", "gvi-mvp", "sharon-fitness"];

  it.each(local)("serves a local SVG for both images of %s", async (slug) => {
    const projects = await getAllProjects();
    const path = `/images/projects/${slug}.svg`;
    expect(projects.find((project) => project.slug === slug)).toMatchObject({
      logoUrl: path,
      previewImage: path,
    });
    expect(readFileSync(`public${path}`, "utf8")).toMatch(/<svg\b/);
  });

  it("preserves both database images for all other projects", async () => {
    const projects = await getAllProjects();
    for (const row of rows) {
      if (row.slug && local.includes(row.slug)) continue;
      expect(projects.find((project) => project.id === row.id)).toMatchObject({
        logoUrl: row.logo_url,
        previewImage: row.preview_image,
      });
    }
  });
});
