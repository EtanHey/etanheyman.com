import Link from "next/link";

export default function GolemsNotFound() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-4 text-3xl font-bold text-[#f0ebe0]">Golems page not found</h1>
      <p>
        Browse the <Link className="text-[#2dd4a8] underline" href="/golems/docs/getting-started">documentation</Link>
        {" "}or find a skill in the <Link className="text-[#2dd4a8] underline" href="/golems/skills">Skills Library</Link>.
      </p>
    </article>
  );
}
