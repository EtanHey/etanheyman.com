import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { ProjectJourneyStep } from "@/lib/projects";
import { journeyMotion, swipeDirection } from "./journeyMotion";
import styles from "./JourneyViewer.module.css";

export type Selection = {
  id: string;
  opener: HTMLButtonElement;
  animate: boolean;
};

type Props = {
  selection: Selection;
  pictures: ProjectJourneyStep[];
  thumbnails: RefObject<Map<string, HTMLButtonElement>>;
  dismiss: () => void;
};

function setPhotoRatio(image: HTMLImageElement, source: HTMLImageElement) {
  if (source.naturalHeight) {
    image.style.removeProperty("min-width");
    image.style.setProperty(
      "--photo-ratio",
      String(source.naturalWidth / source.naturalHeight),
    );
  }
}

export function JourneyViewer({
  selection,
  pictures,
  thumbnails,
  dismiss,
}: Props) {
  const [id, setId] = useState(selection.id);
  const index = Math.max(
    0,
    pictures.findIndex((step) => step.id === id),
  );
  const picture = pictures[index];
  const multiple = pictures.length > 1;
  const captionId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const surround = useRef<HTMLDivElement>(null);
  const motion = useRef<ReturnType<typeof journeyMotion>>(undefined);
  const closing = useRef(false);
  const returnFocus = useRef(selection.opener);
  const swiped = useRef(false);
  const lastWidth = useRef("");
  const touch = useRef<{ x: number; y: number } | null>(null);

  function cancelMotion() {
    motion.current?.cancel();
    motion.current = undefined;
  }

  // Each keyed image needs its own ratio before the first paint or measurement.
  useLayoutEffect(() => {
    const thumb = thumbnails.current.get(picture.id)?.querySelector("img");
    // Lazy thumbnails can still be pending. Reserve the previous layout width
    // until the viewer image supplies its own dimensions.
    if (thumb?.naturalHeight) setPhotoRatio(image.current!, thumb);
    else image.current!.style.minWidth = lastWidth.current;
  }, [picture.id, thumbnails]);

  useLayoutEffect(() => {
    const modal = dialog.current!;
    const root = document.documentElement;
    const { overflow, scrollbarGutter } = root.style;
    if (innerWidth > root.clientWidth) root.style.scrollbarGutter = "stable";
    root.style.overflow = "hidden";
    modal.showModal();

    if (selection.animate) {
      motion.current = journeyMotion(
        selection.opener,
        image.current!,
        surround.current!,
        false,
      );
      motion.current?.finished(cancelMotion);
    }

    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    function settle() {
      cancelMotion();
      if (closing.current) modal.close();
    }
    window.addEventListener("resize", settle);
    reduce.addEventListener("change", settle);
    return () => {
      window.removeEventListener("resize", settle);
      reduce.removeEventListener("change", settle);
      cancelMotion();
      modal.close();
      root.style.overflow = overflow;
      root.style.scrollbarGutter = scrollbarGutter;
      const destination = returnFocus.current.isConnected
        ? returnFocus.current
        : selection.opener;
      destination.focus({ preventScroll: true });
    };
  }, [selection]);

  function close(animate: boolean) {
    const target = thumbnails.current.get(picture.id);
    returnFocus.current = target ?? selection.opener;
    const bounds = returnFocus.current.getBoundingClientRect();
    if (
      bounds.bottom <= 0 ||
      bounds.top >= innerHeight ||
      bounds.right <= 0 ||
      bounds.left >= innerWidth
    ) {
      returnFocus.current.scrollIntoView({
        behavior: "instant",
        block: "nearest",
        inline: "nearest",
      });
    }
    if (!animate) {
      dismiss();
      return;
    }
    if (closing.current) return;
    closing.current = true;
    if (motion.current && target === selection.opener && target.isConnected) {
      motion.current.reverse();
    } else {
      cancelMotion();
      motion.current = journeyMotion(
        target,
        image.current!,
        surround.current!,
        true,
      );
    }
    if (motion.current) motion.current.finished(dismiss);
    else dismiss();
  }

  function change(direction: number) {
    if (!multiple) return;
    cancelMotion();
    closing.current = false;
    lastWidth.current = `min(100%, ${getComputedStyle(image.current!).width})`;
    setId((current) => {
      const position = pictures.findIndex((step) => step.id === current);
      return pictures[
        (position + direction + pictures.length) % pictures.length
      ].id;
    });
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Journey photos"
      aria-describedby={captionId}
      className={styles.viewer}
      onClose={(event) => {
        if (!event.currentTarget.open) dismiss();
      }}
      onCancel={(event) => {
        event.preventDefault();
        close(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          change(event.key === "ArrowLeft" ? -1 : 1);
        } else if (event.key === "Tab") {
          const buttons = Array.from(
            event.currentTarget.querySelectorAll("button"),
          );
          const first = buttons[0];
          const last = buttons[buttons.length - 1];
          if (document.activeElement === (event.shiftKey ? first : last)) {
            event.preventDefault();
            (event.shiftKey ? last : first).focus();
          }
        }
      }}
    >
      <div
        ref={surround}
        className={styles.surround}
        onClick={(event) => {
          if (event.target === event.currentTarget) close(event.detail > 0);
        }}
      >
        <button
          type="button"
          className={styles.close}
          aria-label="Close photos"
          onClick={(event) => close(event.detail > 0)}
        >
          <X aria-hidden size={22} />
        </button>
        <div className={styles.caption}>
          {multiple && (
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => change(-1)}
            >
              <ChevronLeft aria-hidden />
            </button>
          )}
          <div id={captionId} aria-live="polite" aria-atomic="true">
            {multiple && (
              <span>
                {index + 1} / {pictures.length}
              </span>
            )}
            {picture.title}
          </div>
          {multiple && (
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => change(1)}
            >
              <ChevronRight aria-hidden />
            </button>
          )}
        </div>
      </div>
      <div
        className={styles.stage}
        onPointerDown={() => {
          swiped.current = false;
        }}
        onClick={(event) => {
          if (!swiped.current && event.target === event.currentTarget)
            close(event.detail > 0);
        }}
        onTouchStart={({ touches }) => {
          swiped.current = false;
          touch.current =
            touches.length === 1 && (window.visualViewport?.scale ?? 1) <= 1
              ? { x: touches[0].clientX, y: touches[0].clientY }
              : null;
        }}
        onTouchCancel={() => {
          touch.current = null;
        }}
        onTouchEnd={({ changedTouches }) => {
          const start = touch.current;
          touch.current = null;
          if (!start || (window.visualViewport?.scale ?? 1) > 1) return;
          const dx = changedTouches[0].clientX - start.x;
          const dy = changedTouches[0].clientY - start.y;
          const direction = swipeDirection(dx, dy);
          if (direction) {
            swiped.current = true;
            change(direction);
          }
        }}
      >
        <Image
          key={picture.id}
          ref={image}
          src={picture.imgUrl!}
          alt={picture.title}
          fill
          sizes="100vw"
          loading="eager"
          onLoad={({ currentTarget }) =>
            setPhotoRatio(currentTarget, currentTarget)
          }
          draggable={false}
        />
      </div>
    </dialog>
  );
}
