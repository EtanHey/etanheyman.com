import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { gallerySteps } from "@/e2e/support/rest";
import { JourneyTimeline } from "../components/JourneyTimeline";
import { croppedFrame, swipeDirection } from "../components/journeyMotion";

function timeline(count: 0 | 1 | 3) {
  const steps = gallerySteps(count).map((row) => ({
    id: row.id,
    title: row.title,
    projectId: row.project_id,
    imgUrl: row.img_url,
    stepOrder: row.step_order,
    description: row.description,
    createdAt: row.created_at,
  }));
  return renderToStaticMarkup(
    createElement(JourneyTimeline, {
      steps,
      accentColor: "#ffffff",
      accentColorRgb: "255,255,255",
    }),
  );
}

describe("journey pictures", () => {
  it("centers and clips a portrait vertically without stretching it", () => {
    expect(
      croppedFrame(
        { left: 100, top: 80, width: 400, height: 200 },
        { left: 320, top: 40, width: 800, height: 800 },
        12,
      ),
    ).toEqual({
      transform: "translate(-420px, -260px) scale(0.5)",
      clipPath: "inset(200px 0px round 24px)",
    });
  });

  it("clips a wide image on the sides in its own coordinates", () => {
    expect(
      croppedFrame(
        { left: 80, top: 100, width: 300, height: 180 },
        { left: 20, top: 200, width: 1080, height: 360 },
        12,
      ),
    ).toEqual({
      transform: "translate(-330px, -190px) scale(0.5)",
      clipPath: "inset(0px 240px round 24px)",
    });
  });

  it("only accepts intentional horizontal swipes", () => {
    expect(swipeDirection(-47, 0)).toBe(0);
    expect(swipeDirection(48, 32)).toBe(0);
    expect(swipeDirection(-80, 170)).toBe(0);
    expect(swipeDirection(-65, 10)).toBe(1);
    expect(swipeDirection(65, -10)).toBe(-1);
  });

  it("renders every step immediately, including text-only journeys", () => {
    const html = timeline(0);
    expect(html).toContain("Wide artwork");
    expect(html).not.toContain("<button");
    expect(html).not.toContain("opacity:0");
  });

  it.each([1, 3] as const)("provides %i named viewer triggers", (count) => {
    const html = timeline(count);
    expect(html.match(/<img /g)).toHaveLength(count);
    expect(
      html.match(/<button [^>]*aria-haspopup="dialog"/g) ?? [],
    ).toHaveLength(count);
    expect(html).toContain('aria-label="View Studio portrait"');
    expect(html).not.toContain('aria-label="View Choosing a sequence"');
  });
});
