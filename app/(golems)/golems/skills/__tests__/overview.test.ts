import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import Overview from "../[name]/OverviewCollapsible";

test("the server announces the initial disclosure only for expandable skills", () => {
  const render = (hasMore: boolean) =>
    renderToStaticMarkup(
      createElement(Overview, { summary: "Intro", rest: "Details", hasMore }),
    );
  expect(render(true)).toContain('aria-expanded="false"');
  expect(render(false)).not.toContain("<button");
});
