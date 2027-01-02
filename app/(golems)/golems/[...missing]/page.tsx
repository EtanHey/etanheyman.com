import { notFound } from "next/navigation";

export { metadata } from "../not-found";

// AIDEV-NOTE: Catches every unknown /golems address, so it gets ../not-found.tsx
// inside the Golems layout. Do not add a loading.tsx above it: the status would be 200.
export default function MissingGolemsPage() {
  notFound();
}
