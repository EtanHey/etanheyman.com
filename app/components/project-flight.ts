type Box = Pick<DOMRect, "x" | "y" | "width" | "height">;

function textLayer(node: HTMLElement) {
  const box = node.getBoundingClientRect();
  const size = parseFloat(getComputedStyle(node).fontSize);
  return { node, box, size };
}

// Both endpoints use object-contain. Measure the centred square inside
// the padding so the mark can move with a uniform scale, even in a wide card.
function measureLogo(node: HTMLImageElement) {
  const box = node.getBoundingClientRect();
  const style = getComputedStyle(node);
  const width = Math.min(
    box.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
    box.height - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom),
  );
  if (width <= 0) return;
  return {
    node,
    opacity: Number(style.opacity),
    box: {
      x: box.x + (box.width - width) / 2,
      y: box.y + (box.height - width) / 2,
      width,
      height: width,
    },
  };
}

export function measureProject(panel: HTMLElement) {
  const heading = panel.querySelector<HTMLElement>("h3, h1");
  const summary = panel.querySelector<HTMLElement>("p");
  if (!heading || !summary) return;
  const title = textLayer(heading);
  if (title.box.bottom < 0 || title.box.y >= innerHeight || !title.box.width)
    return;
  const description = textLayer(summary);
  const anchor = panel.closest("a");
  const picture = anchor?.querySelector<HTMLElement>("[data-project-picture]");
  const root = anchor ?? panel.parentElement;
  const image = root?.querySelector<HTMLImageElement>("img[data-project-logo]");
  const logo = image && measureLogo(image);
  const line = document.createRange();
  line.selectNodeContents(heading);
  const baseline = line.getBoundingClientRect().y - title.box.y;
  return {
    title,
    description,
    anchor,
    picture: picture && { node: picture, box: picture.getBoundingClientRect() },
    logo,
    tile:
      !anchor && image?.parentElement
        ? {
            node: image.parentElement,
            box: image.parentElement.getBoundingClientRect(),
          }
        : undefined,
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
  if (!card.anchor || from.viewport !== innerWidth) return;
  const moveLogo = card.logo && hero.logo;

  const layer = document.createElement("div");
  layer.dataset.projectFlight = "";
  layer.inert = true;
  layer.setAttribute("aria-hidden", "true");
  layer.className = "pointer-events-none fixed inset-0 z-[9] overflow-hidden";
  document.body.append(layer);
  const phone = matchMedia("(max-width: 767px)").matches;
  const duration = phone ? 210 : 280;
  const direction = back ? "reverse" : "normal";
  const easing = back
    ? "cubic-bezier(0.68, 0, 0.77, 0)"
    : "cubic-bezier(0.77, 0, 0.175, 1)";
  const animations: Animation[] = [];
  const listeners = new AbortController();
  const { signal } = listeners;
  let reveal: Animation[] = [];
  let releaseFrame = 0;
  let backdrop: HTMLElement | undefined;
  let y = scrollY;
  function stop() {
    listeners.abort();
    layer.remove();
    cancelAnimationFrame(releaseFrame);
    for (const animation of reveal) animation.cancel();
    current = undefined;
  }
  function animate(node: HTMLElement, frames: Keyframe[], curve = easing) {
    const animation = node.animate(frames, {
      id: "project-panel",
      duration,
      direction,
      easing: curve,
      fill: "both",
    });
    animations.push(animation);
    return animation;
  }

  const heroFade = [
    { opacity: 0 },
    { opacity: 0, offset: 0.5 },
    { opacity: 1 },
  ];
  const returningCopy: { node: HTMLElement; frames: Keyframe[] }[] = [];

  function play(target: Panel, reverse: boolean) {
    y = scrollY;
    // Start both journeys at zero. Only a change of destination reverses
    // the running clock, so a fresh Back has no pending negative rate.
    const speed = reverse ? duration / (phone ? 160 : 210) : 1;
    const rate = reverse === back ? speed : -speed;
    const time = reveal.length ? animations[0].currentTime : 0;
    for (const animation of animations) {
      if (!reveal.length) animation.currentTime = time;
      animation.updatePlaybackRate(rate);
    }

    // Switch to the actual DOM for the last paint, including native text
    // rasterisation, the hover lift and the card's clipped corners.
    cancelAnimationFrame(releaseFrame);
    for (const animation of reveal) animation.cancel();
    reveal = [];
    // A Back turned towards the heading needs the opening copy fade.
    // Keep these effects on the same clock as the moving first word.
    for (const { node, frames } of returningCopy) {
      const fade = node.animate(reverse ? frames : heroFade, {
        id: "project-panel",
        duration,
        direction,
        fill: "both",
      });
      fade.currentTime = time;
      fade.updatePlaybackRate(rate);
      reveal.push(fade);
    }
    backdrop?.remove();
    if (!reverse && card.picture) {
      // Keep the picture at its source coordinates. Only the mark moves.
      const { node, box } = card.picture;
      backdrop = node.cloneNode(true) as HTMLElement;
      if (moveLogo) backdrop.querySelector("[data-project-logo]")?.remove();
      Object.assign(backdrop.style, {
        position: "absolute",
        left: box.x + "px",
        top: box.y + "px",
        width: box.width + "px",
        height: box.height + "px",
        borderRadius: "24px 24px 0 0",
      });
      layer.prepend(backdrop);
      const dissolve = backdrop.animate(
        [
          { opacity: 1 },
          { opacity: 0, offset: 120 / duration },
          { opacity: 0 },
        ],
        { id: "project-panel", duration, direction, fill: "both" },
      );
      dissolve.currentTime = time;
      dissolve.updatePlaybackRate(rate);
      reveal.push(dissolve);
    }
    const nodes = [layer, target.title.node, target.description.node];
    if (moveLogo && target.logo) nodes.push(target.logo.node);

    // Leave neighbouring projects readable throughout Back. Fade the returning
    // card and surrounding sections, keeping the shared elements independent.
    const main = target.title.node.closest("main");
    const surfaces: Element[] = [];
    if (reverse && target.anchor) {
      surfaces.push(target.anchor);
      let grid = target.anchor.parentElement;
      while (main && grid && grid !== main && grid.parentElement) {
        for (const sibling of grid.parentElement.children) {
          if (sibling !== grid) surfaces.push(sibling);
        }
        grid = grid.parentElement;
      }
    } else if (main) surfaces.push(main);
    const startFade = reverse ? (back ? 0.25 : 0.5) : 1 / 3;
    const span =
      ((reverse ? (phone ? 70 : 90) : phone ? 90 : 120) * Math.abs(rate)) /
      duration;
    const fades: Animation[] = [];
    for (const surface of surfaces) {
      const opacity = getComputedStyle(surface).opacity;
      // The card sits alongside already-visible neighbours on the first paint.
      const delay = surface === target.anchor ? 0 : startFade;
      const fade = surface.animate(
        reverse
          ? [
              { opacity },
              { opacity, offset: 1 - delay - span },
              { opacity: 0, offset: 1 - delay },
              { opacity: 0 },
            ]
          : [
              { opacity: 0 },
              { opacity: 0, offset: startFade },
              { opacity, offset: startFade + span },
              { opacity },
            ],
        { id: "project-panel", duration, direction, fill: "both" },
      );
      fade.currentTime = time;
      fade.updatePlaybackRate(rate);
      reveal.push(fade);
      fades.push(fade);
    }
    // Even at opacity 1 a paused compositor layer changes text and gradient
    // rasterisation. Drop it once the fade completes, before the DOM handoff.
    function releaseFade() {
      const progress = Number(animations[0].currentTime) / duration;
      if ((rate < 0 ? 1 - progress : progress) >= startFade + span) {
        for (const fade of fades) fade.cancel();
      } else {
        releaseFrame = requestAnimationFrame(releaseFade);
      }
    }
    releaseFade();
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
        { id: "project-panel", duration, direction, fill: "both" },
      );
      frame.currentTime = time;
      frame.updatePlaybackRate(rate);
      reveal.push(frame);
    }
  }

  try {
    if (card.logo && hero.logo) {
      // The hero unmounts before Back paints. Keep its tile at the source
      // behind both travelling elements while the mark lifts away.
      if (back && hero.tile) {
        const { node, box } = hero.tile;
        const tile = node.cloneNode(true) as HTMLElement;
        tile.querySelector("[data-project-logo]")?.remove();
        Object.assign(tile.style, {
          position: "absolute",
          zIndex: "auto",
          left: box.x + "px",
          top: box.y + "px",
          width: box.width + "px",
          height: box.height + "px",
        });
        layer.append(tile);
        animate(tile, [
          { transform: "scale(0.25)" },
          { transform: "scale(1)" },
        ]);
        const span = phone ? 40 / 160 : 50 / 210;
        animate(
          tile,
          [{ opacity: 0 }, { opacity: 0, offset: 1 - span }, { opacity: 1 }],
          "linear",
        );
      }
      const mark = document.createElement("img");
      mark.alt = "";
      mark.src = card.logo.node.currentSrc || card.logo.node.src;
      const size = card.logo.box.width;
      Object.assign(mark.style, {
        position: "absolute",
        width: size + "px",
        height: size + "px",
        objectFit: "contain",
        transformOrigin: "0 0",
      });
      layer.append(mark);
      animate(
        mark,
        [card.logo, hero.logo].map(({ box, opacity }) => ({
          transform: translate(box, box.width / size),
          opacity,
        })),
      );
    }

    // Keep the first word on one continuous baseline. Retire the rest before
    // revealing the new line breaks and unclamped description.
    for (const side of [card, hero]) {
      function fadeCopy(node: HTMLElement, summary: boolean) {
        if (side === card) {
          animate(
            node,
            [{ opacity: 1 }, { opacity: 0, offset: 0.45 }, { opacity: 0 }],
            "linear",
          );
        } else if (back) {
          returningCopy.push({
            node,
            frames: summary
              ? [{ opacity: 0 }, { opacity: 0 }]
              : [{ opacity: 0 }, { opacity: 0, offset: 0.94 }, { opacity: 1 }],
          });
        } else {
          animate(node, heroFade, "linear");
        }
      }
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
          fadeCopy(copy, true);
          continue;
        }
        copy.dataset.flightTitle = "";
        const label = copy.textContent ?? "";
        const first = label.match(/^\S+/)?.[0] ?? label;
        const rest = document.createElement("span");
        rest.textContent = label.slice(first.length);
        copy.replaceChildren(first, rest);
        fadeCopy(rest, false);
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
    const slide = animations[0];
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
