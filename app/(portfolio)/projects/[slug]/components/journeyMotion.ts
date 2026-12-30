type Bounds = Pick<DOMRect, "left" | "top" | "width" | "height">;

export function swipeDirection(dx: number, dy: number) {
  if (Math.abs(dx) < 48 || Math.abs(dx) <= Math.abs(dy) * 1.5) return 0;
  return dx < 0 ? 1 : -1;
}

// AIDEV-NOTE: scale the whole photograph uniformly, then crop in its own
// coordinate system. Scaling the crop rectangle itself would stretch faces.
export function croppedFrame(thumb: Bounds, full: Bounds, radius: number) {
  const scale = Math.max(thumb.width / full.width, thumb.height / full.height);
  const x = thumb.left + thumb.width / 2 - full.left - full.width / 2;
  const y = thumb.top + thumb.height / 2 - full.top - full.height / 2;
  const vertical = Math.max(0, (full.height - thumb.height / scale) / 2);
  const horizontal = Math.max(0, (full.width - thumb.width / scale) / 2);
  return {
    transform: `translate(${x}px, ${y}px) scale(${scale})`,
    clipPath: `inset(${vertical}px ${horizontal}px round ${radius / scale}px)`,
  };
}

export function journeyMotion(
  button: HTMLButtonElement | undefined,
  image: HTMLImageElement,
  surround: HTMLElement,
  closing: boolean,
) {
  const thumb = button?.querySelector("img");
  if (
    !button?.isConnected ||
    !thumb?.naturalWidth ||
    !image.animate ||
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    (image.currentSrc && thumb.currentSrc !== image.currentSrc)
  )
    return;

  const start = thumb.getBoundingClientRect();
  const end = image.getBoundingClientRect();
  if (
    !start.width ||
    !start.height ||
    !end.width ||
    !end.height ||
    start.bottom <= 0 ||
    start.top >= innerHeight ||
    start.right <= 0 ||
    start.left >= innerWidth
  )
    return;

  const phone = matchMedia("(max-width: 767px)").matches;
  const enter = phone ? 210 : 260;
  const exit = phone ? 160 : 190;
  const timing: KeyframeAnimationOptions = {
    duration: closing ? exit : enter,
    direction: closing ? "reverse" : "normal",
    easing: "cubic-bezier(0.77, 0, 0.175, 1)",
    fill: "both",
  };
  const crop = croppedFrame(
    start,
    end,
    parseFloat(getComputedStyle(button).borderRadius),
  );
  // At the exact boundary show the real thumbnail, including its native
  // rounded-edge rasterization. Hand off before the first pixel of movement.
  const animations = [
    image.animate(
      [
        { ...crop, opacity: 0, easing: "steps(1, end)" },
        { ...crop, opacity: 1, offset: 0.00001 },
        { transform: "none", clipPath: "inset(0px 0px round 0px)", opacity: 1 },
      ],
      timing,
    ),
    // Visibility keeps the resting thumbnail on its original paint layer.
    thumb.animate(
      [
        { visibility: "visible", easing: "steps(1, end)" },
        { visibility: "hidden", offset: 0.00001 },
        { visibility: "hidden" },
      ],
      timing,
    ),
    surround.animate([{ opacity: 0 }, { opacity: 1 }], timing),
  ];
  return {
    finished(callback: () => void) {
      animations[0].onfinish = callback;
    },
    reverse() {
      for (const animation of animations)
        animation.updatePlaybackRate(-enter / exit);
    },
    cancel() {
      for (const animation of animations) {
        animation.onfinish = null;
        animation.cancel();
      }
    },
  };
}
