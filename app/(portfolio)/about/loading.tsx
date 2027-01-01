import { techIconMap } from "@/app/components/tech-icons/TechIconWrapper";
import AboutIntro from "./AboutIntro";

// Count on the server so the loading screen only needs the grid dimensions.
const rows = Math.ceil(Object.keys(techIconMap).length / 6);

export default function Loading() {
  return (
    <div
      data-page-loading
      className="z-20 flex min-h-screen w-full flex-col items-start justify-items-center gap-20 px-4.5 py-8 sm:p-20"
    >
      <AboutIntro>
        {/* At xl the intro is centered beside 10 rows of 6 icons today.
            Match TechWrapper's height and gap-11. e2e/about-reveal.spec.ts
            checks alignment when the icon count or grid dimensions change. */}
        <div className="flex justify-center xl:-mr-24 xl:min-w-[756px] xl:items-center">
          <div
            aria-hidden="true"
            className="hidden xl:block"
            style={{ height: `calc(${rows} * 74.71px + ${rows - 1} * 2.75rem)` }}
          />
          <p role="status" className="text-sm text-blue-200">
            Loading...
          </p>
        </div>
      </AboutIntro>
    </div>
  );
}
