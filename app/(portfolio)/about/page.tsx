"use client";

import AboutIntro from "./AboutIntro";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import SendIcon from "@/app/components/navigation/about/SendIcon";
import TimelineParallax from "@/app/components/navigation/about/TimelineParallax";
import {
  techIconMap,
  TechIconName,
  TechIconWrapper,
} from "@/app/components/tech-icons/TechIconWrapper";

const AboutPage = () => {
  const careerSectionRef = useRef<HTMLDivElement>(null);
  const [careerSectionPosition, setCareerSectionPosition] = useState(0);
  const [isInitialized, setIsInitialized] = useState(false);
  const positionCalculatedRef = useRef(false);

  // Calculate the position only once after initial render
  const calculateInitialPosition = useCallback(() => {
    if (careerSectionRef.current && !positionCalculatedRef.current) {
      const rect = careerSectionRef.current.getBoundingClientRect();
      // Add a small offset to ensure the position is accurate
      const position = Math.round(window.scrollY + rect.top);
      setCareerSectionPosition(position);
      setIsInitialized(true);
      positionCalculatedRef.current = true;
    }
  }, []);

  useEffect(() => {
    // Calculate position on initial render
    calculateInitialPosition();

    // Recalculate on window resize
    window.addEventListener("resize", calculateInitialPosition);

    // Cleanup
    return () => {
      window.removeEventListener("resize", calculateInitialPosition);
    };
  }, [calculateInitialPosition]);

  // Debug log for career section position
  useEffect(() => {
    if (isInitialized) {
      console.log(`Career section position: ${careerSectionPosition}px`);
    }
  }, [isInitialized, careerSectionPosition]);

  return (
    <div className="z-20 flex min-h-screen w-full flex-col items-start justify-items-center gap-20 px-4.5 py-8 sm:p-20">
      <AboutIntro>
        {/* Tech Icons Section */}
        <div className="relative -left-7 flex h-fit max-w-max rotate-[10deg] items-center justify-center max-xl:w-screen xl:-mr-24 xl:min-w-[756px]">
          <div className="grid grid-cols-6 gap-[23.45px] xl:gap-11">
            {Object.keys(techIconMap).map((techName) => (
              <TechIconWrapper
                key={techName}
                name={techName as TechIconName}
              />
            ))}
          </div>
        </div>
      </AboutIntro>

      {/* Career Journey Section */}
      <div
        ref={careerSectionRef}
        className="flex w-full flex-col gap-2 pt-4"
        id="career-section"
      >
        <h2 className="text-2xl font-bold text-blue-200">My career journey</h2>
        <TimelineParallax />
      </div>
      <div className="flex w-full flex-col items-center justify-center gap-6 pb-12">
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-bold text-blue-200">
            Like what you see?
          </h2>
          <p className="pr-5 text-[22px] leading-5.5 font-light">
            Don’t hesitate to contact me right away!
          </p>
        </div>
        <Link
          href="/contact"
          className="flex w-full items-center justify-center gap-2 rounded-[80px] bg-blue-500 py-4 text-xl text-white transition-colors hover:bg-blue-600"
        >
          Let's talk now! <SendIcon />
        </Link>
      </div>
    </div>
  );
};

export default AboutPage;
