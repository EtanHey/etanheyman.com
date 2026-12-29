type Box = Pick<DOMRect, "x" | "y" | "width" | "height">;

function textLayer(node: HTMLElement) {
  const box = node.getBoundingClientRect();
  const size = parseFloat(getComputedStyle(node).fontSize);
  return { node, box, size };
}

export function measureProject(panel: HTMLElement) {
  const heading = panel.querySelector<HTMLElement>("h3, h1");
  const summary = panel.querySelector<HTMLElement>("p");
  if (!heading || !summary) return;
  const title = textLayer(heading);
  if (title.box.bottom < 0 || title.box.y >= innerHeight || !title.box.width)
    return;
  const description = textLayer(summary);
  const accent = panel.querySelector<HTMLElement>("[data-project-accent]");
  const box = panel.getBoundingClientRect();
  // Only the copy travels. The logo and the card preview have different roles.
  const surface: Box = accent
    ? box
    : {
        x: box.x - 12,
        y: box.y - 12,
        width: box.width + 24,
        height: description.box.bottom - box.y + 24,
      };
  const rail = accent && {
    node: accent,
    box: accent.getBoundingClientRect(),
    color: getComputedStyle(accent).backgroundColor,
    opacity: getComputedStyle(accent).opacity,
  };
  const line = document.createRange();
  line.selectNodeContents(heading);
  const baseline = line.getBoundingClientRect().y - title.box.y;
  return {
    title,
    description,
    surface,
    rail,
    baseline,
    viewport: innerWidth,
    scroll: scrollY,
  };
}

type Panel = NonNullable<ReturnType<typeof measureProject>>;

function translate(box: Box, scale = 1, dy = 0) {
  return `translate(${box.x}px, ${box.y + dy}px) scale(${scale})`;
}

let current:
  | { url: string; play: (to: Panel, back: boolean) => void; stop: () => void }
  | undefined;

export function animateProject(
  url: string,
  from: Panel,
  to: Panel,
  back: boolean,
) {
  if (current?.url === url) return current.play(to, back);
  current?.stop();
  const [card, hero] = back ? [to, from] : [from, to];
  if (!card.rail || from.viewport !== innerWidth) return;

  const layer = document.createElement("div");
  layer.dataset.projectFlight = "";
  layer.inert = true;
  layer.setAttribute("aria-hidden", "true");
  layer.className = "pointer-events-none fixed inset-0 z-[9] overflow-hidden";
  document.body.append(layer);
  const phone = matchMedia("(max-width: 767px)").matches;
  const duration = phone ? 210 : 280;
  const easing = "cubic-bezier(0.77, 0, 0.175, 1)";
  const animations: Animation[] = [];
  const listeners = new AbortController();
  const { signal } = listeners;
  let reveal: Animation[] = [];
  let y = scrollY;
  function stop() {
    listeners.abort();
    layer.remove();
    for (const animation of reveal) animation.cancel();
    current = undefined;
  }
  function animate(node: HTMLElement, frames: Keyframe[], curve = easing) {
    const animation = node.animate(frames, {
      id: "project-panel",
      duration,
      easing: curve,
      fill: "both",
    });
    animations.push(animation);
    return animation;
  }

  function play(target: Panel, reverse: boolean) {
    y = scrollY;
    const rate = reverse ? -duration / (phone ? 160 : 210) : 1;
    const time = reveal.length
      ? animations[0].currentTime
      : reverse
        ? duration
        : 0;
    for (const animation of animations) {
      if (!reveal.length) animation.currentTime = time;
      animation.updatePlaybackRate(rate);
    }

    // Switch to the actual DOM for the last paint, including native text
    // rasterisation, the hover lift and the card's clipped corners.
    for (const animation of reveal) animation.cancel();
    reveal = [];
    const nodes = [layer, target.title.node, target.description.node];
    if (target.rail) nodes.push(target.rail.node);
    for (const node of nodes) {
      const start = (node === layer) !== reverse ? "visible" : "hidden";
      const end = start === "visible" ? "hidden" : "visible";
      const offset = reverse ? 0.02 : 0.98;
      const frame = node.animate(
        [
          { visibility: start },
          { visibility: start, offset },
          { visibility: end, offset },
          { visibility: end },
        ],
        { id: "project-panel", duration, fill: "both" },
      );
      frame.currentTime = time;
      frame.updatePlaybackRate(rate);
      reveal.push(frame);
    }
  }

  try {
    const surface = document.createElement("div");
    surface.className = "absolute origin-top-left rounded-3xl bg-background";
    const a = card.surface,
      b = hero.surface;
    surface.style.width = a.width + "px";
    surface.style.height = a.height + "px";
    layer.append(surface);
    const slide = animate(surface, [
      { transform: translate(a) },
      {
        transform: `translate(${b.x}px, ${b.y}px) scale(${b.width / a.width}, ${b.height / a.height})`,
      },
    ]);
    const rail = document.createElement("div");
    const { box, color, opacity } = card.rail;
    rail.className = "absolute origin-top-left rounded-r-full";
    Object.assign(rail.style, {
      width: box.width + "px",
      height: box.height + "px",
      backgroundColor: color,
    });
    layer.append(rail);
    animate(rail, [
      { transform: translate(box) },
      {
        transform: `translate(${b.x}px, ${hero.title.box.y}px) scaleY(${(b.height - 24) / box.height})`,
      },
    ]);
    animate(
      rail,
      [{ opacity }, { opacity, offset: 0.65 }, { opacity: 0 }],
      "linear",
    );

    // Keep the first word on one continuous baseline. Retire the rest before
    // revealing the new line breaks and unclamped description.
    for (const side of [card, hero]) {
      const fade =
        side === card
          ? [{ opacity: 1 }, { opacity: 0, offset: 0.45 }, { opacity: 0 }]
          : [{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }];
      for (const key of ["title", "description"] as const) {
        const part = side[key];
        const copy = part.node.cloneNode(true) as HTMLElement;
        Object.assign(copy.style, {
          position: "absolute",
          margin: "0",
          left: "0",
          top: "0",
          width: part.box.width + "px",
          transformOrigin: "0 0",
        });
        layer.append(copy);
        animate(
          copy,
          [card, hero].map((end) => {
            const scale = end[key].size / part.size;
            const dy =
              key === "title" ? end.baseline - side.baseline * scale : 0;
            return { transform: translate(end[key].box, scale, dy) };
          }),
        );
        if (key === "description") {
          animate(copy, fade, "linear");
          continue;
        }
        copy.dataset.flightTitle = "";
        const label = copy.textContent ?? "";
        const first = label.match(/^\S+/)?.[0] ?? label;
        const rest = document.createElement("span");
        rest.textContent = label.slice(first.length);
        copy.replaceChildren(first, rest);
        animate(rest, fade, "linear");
        const value = side === card ? 1 : 0;
        animate(
          copy,
          [{ opacity: value }, { opacity: 1 - value }],
          "steps(2, jump-none)",
        );
      }
    }

    current = { url, play, stop };
    play(to, back);
    slide.onfinish = () => {
      if (slide.playState === "finished" && !signal.aborted) stop();
    };
    window.addEventListener(
      "scroll",
      () => {
        if (scrollY !== y) stop();
      },
      { signal },
    );
    for (const event of ["resize", "pagehide", "keydown"])
      window.addEventListener(event, stop, { signal });
    matchMedia("(prefers-reduced-motion: reduce)").addEventListener(
      "change",
      stop,
      { signal },
    );
  } catch {
    // A partial WAAPI implementation must never leave the real copy hidden.
    stop();
  }
}
