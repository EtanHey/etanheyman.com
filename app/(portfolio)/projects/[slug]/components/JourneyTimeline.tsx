"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Maximize2 } from "lucide-react";
import type { ProjectJourneyStep } from "@/lib/projects";
import { JourneyViewer, type Selection } from "./JourneyViewer";

export function JourneyTimeline({
  steps,
  accentColor,
  accentColorRgb,
}: {
  steps: ProjectJourneyStep[];
  accentColor: string;
  accentColorRgb: string;
}) {
  const thumbnails = useRef(new Map<string, HTMLButtonElement>());
  const [selection, select] = useState<Selection | null>(null);
  const pictures = steps.filter((step) => step.imgUrl);

  return (
    <div className="relative">
      {/* Vertical line */}
      <div className="absolute top-0 bottom-0 left-[18px] w-px bg-white/[0.08] md:left-[22px]" />

      <div className="space-y-10 md:space-y-14">
        {steps.map((step, index) => (
          <TimelineItem
            key={step.id}
            step={step}
            index={index}
            accentColor={accentColor}
            accentColorRgb={accentColorRgb}
            thumbnail={(button) => {
              if (button) thumbnails.current.set(step.id, button);
              else thumbnails.current.delete(step.id);
            }}
            select={select}
          />
        ))}
      </div>
      {selection && pictures.some((step) => step.id === selection.id) && (
        <JourneyViewer
          selection={selection}
          pictures={pictures}
          thumbnails={thumbnails}
          dismiss={() => select(null)}
        />
      )}
    </div>
  );
}

function TimelineItem({
  step,
  index,
  accentColor,
  accentColorRgb,
  thumbnail,
  select,
}: {
  step: ProjectJourneyStep;
  index: number;
  accentColor: string;
  accentColorRgb: string;
  thumbnail: (button: HTMLButtonElement | null) => void;
  select: (selection: Selection) => void;
}) {
  return (
    <div className="flex gap-5 md:gap-9">
      {/* Numbered dot */}
      <div className="relative z-10 flex-shrink-0">
        <div
          className="flex h-[38px] w-[38px] items-center justify-center rounded-full md:h-[46px] md:w-[46px]"
          style={{
            backgroundColor: `rgba(${accentColorRgb}, 0.12)`,
            boxShadow: `0 0 20px rgba(${accentColorRgb}, 0.15)`,
          }}
        >
          <span
            className="font-mono text-[13px] font-bold md:text-[15px]"
            style={{ color: accentColor }}
          >
            {String(index + 1).padStart(2, "0")}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 pb-1">
        <h3 className="mb-2 font-[Nutmeg] text-[17px] font-semibold text-white md:text-[20px]">
          {step.title}
        </h3>
        <p className="max-w-[580px] font-[Nutmeg] text-[14px] leading-relaxed font-light text-white/55 md:text-[15px]">
          {step.description}
        </p>
        {step.imgUrl && (
          <button
            type="button"
            ref={thumbnail}
            aria-haspopup="dialog"
            aria-label={`View ${step.title}`}
            onClick={(event) =>
              select({
                id: step.id,
                opener: event.currentTarget,
                animate: event.detail > 0,
              })
            }
            className="relative mt-5 block h-[180px] w-full scroll-mt-24 cursor-zoom-in overflow-hidden rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:h-[280px] md:max-w-[540px]"
            style={{
              boxShadow: `0 0 30px rgba(${accentColorRgb}, 0.12)`,
            }}
          >
            <Image
              src={step.imgUrl}
              alt={step.title}
              fill
              sizes="100vw"
              className="object-cover"
            />
            <Maximize2
              aria-hidden
              size={26}
              className="pointer-events-none absolute right-2 bottom-2 rounded-full bg-background/70 p-1.5 text-white inset-ring inset-ring-white/70"
            />
          </button>
        )}
      </div>
    </div>
  );
}
