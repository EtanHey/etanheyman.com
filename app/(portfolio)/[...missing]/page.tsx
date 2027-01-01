import { notFound } from "next/navigation";

export { metadata } from "../not-found";

// AIDEV-NOTE: The site has two root layouts, so an address no route matches gets
// Next's bare page instead of ../not-found.tsx. This route catches it. Keep it out
// of (pages): under a loading.tsx the response has started and the status stays 200.
export default function MissingPage() {
  notFound();
}
