import { createServer } from "node:http";
import type {
  Project,
  ProjectDB,
  ProjectJourneyStepDB,
} from "../../lib/projects";
import snapshot from "../fixtures/projects.json";

// The inherited RSC snapshot serialized absent journey data as "$undefined".
const projects = snapshot satisfies Omit<Project, "projectJourney">[];
export const rows = projects.map(
  (p): ProjectDB => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    description: p.description,
    short_description: p.shortDescription,
    logo_path: p.logoPath,
    logo_url: p.logoUrl,
    preview_image: p.previewImage,
    technologies: p.technologies,
    git_url: p.gitUrl,
    live_url: p.liveUrl,
    docs_url: p.docsUrl,
    framework: p.framework,
    featured: p.featured,
    order_index: p.orderIndex,
    created_at: p.createdAt,
    updated_at: p.updatedAt,
  }),
);

// Keep the raw snapshot empty unless the caller supplies a journey.
export function createFixtureServer(journey: ProjectJourneyStepDB[] = []) {
  return createServer((req, res) => {
    res.setHeader("Content-Type", "application/json");
    if (req.method !== "GET") {
      res.writeHead(405, { Allow: "GET" }).end();
      return;
    }
    const url = new URL(req.url || "/", "http://127.0.0.1");
    if (
      !["/rest/v1/projects", "/rest/v1/project_journey_steps"].includes(
        url.pathname,
      )
    ) {
      res.writeHead(404).end();
      return;
    }
    if (url.pathname.endsWith("/project_journey_steps")) {
      const filter = url.searchParams.get("project_id");
      const steps = journey
        .filter((step) => !filter || filter === `eq.${step.project_id}`)
        .sort((a, b) => a.step_order - b.step_order);
      res.end(JSON.stringify(steps));
      return;
    }
    // One slug stands in for a database that cannot answer.
    if (url.searchParams.get("slug") === "eq.e2e-unavailable") {
      res.writeHead(500).end(JSON.stringify({ message: "Unavailable" }));
      return;
    }
    let data = [...rows];
    for (const key of ["id", "slug"] as const) {
      const filter = url.searchParams.get(key);
      if (filter?.startsWith("eq."))
        data = data.filter((p) => p[key] === filter.slice(3));
    }
    data.sort(
      (a, b) => (a.order_index ?? Infinity) - (b.order_index ?? Infinity),
    );
    const single = req.headers.accept?.includes("vnd.pgrst.object");
    if (single && data.length !== 1) {
      res
        .writeHead(406)
        .end(JSON.stringify({ code: "PGRST116", message: "Expected one row" }));
      return;
    }
    res.end(JSON.stringify(single ? data[0] : data));
  });
}

export function gallerySteps(pictures: 0 | 1 | 3 = 3): ProjectJourneyStepDB[] {
  const project = rows.find((row) => row.slug === "beili-photographer")!;
  const shots = [
    [
      "Studio portrait",
      "Start with a square portrait and check the crop on a narrow screen.",
      "/images/me/Me1.png",
    ],
    [
      "Choosing a sequence",
      "Leave space between the two portraits for a short note.",
      null,
    ],
    [
      "A change of light",
      "Keep the framing steady as the light and wardrobe change.",
      "/images/me/Me2.png",
    ],
    [
      "Wide artwork",
      "Check that the entire wordmark fits, from the first letter to the last.",
      "/img/projects/domica-logo.png",
    ],
  ] as const;
  return shots.map(([title, description, image], i) => ({
    id: `gallery-step-${i + 1}`,
    project_id: project.id,
    title,
    description,
    img_url: pictures === 3 || (pictures === 1 && i === 0) ? image : null,
    step_order: i + 1,
    created_at: project.created_at,
  }));
}
