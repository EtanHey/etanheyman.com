import type { Metadata } from "next";
import Link from "next/link";
import GolemMascot from "./components/GolemMascot";

export const metadata: Metadata = { title: "Page not found" };

const action =
  "flex min-h-11 items-center justify-center rounded-lg px-6 py-2 text-sm no-underline transition-[transform,border-color,color] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e59500] active:scale-[0.97]";

export default function GolemsNotFound() {
  return (
    <div className="mx-auto flex max-w-[900px] flex-col items-center gap-8 px-4 py-12 lg:min-h-[calc(100dvh-3rem)] lg:flex-row lg:justify-center lg:gap-14 lg:pb-28">
      <div aria-hidden="true" className="shrink-0">
        <GolemMascot size="lg" animated={false} />
      </div>
      <div className="w-full max-w-[380px] text-center lg:text-left">
        <h1 className="m-0 text-3xl leading-tight font-black tracking-tight text-[#f0ebe0] md:text-4xl">
          Page not found
        </h1>
        <p className="mt-3 mb-7 text-base leading-relaxed text-balance text-[#b0a89c]">
          There is no Golems page at this address. Check it for a typo, or pick
          up from one of these.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center lg:justify-start">
          <Link
            href="/golems/docs/getting-started"
            className={`${action} bg-gradient-to-br from-[#e59500] to-[#c46d3c] font-bold text-[#0c0b0a]`}
          >
            Getting started
          </Link>
          <Link
            href="/golems/skills"
            className={`${action} border border-[#a6998766] font-medium text-[#c0b8a8] hover:border-[#a69987] hover:text-[#f0ebe0]`}
          >
            All skills
          </Link>
        </div>
      </div>
    </div>
  );
}
