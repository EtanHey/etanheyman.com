"use client";

import { notFound, useSelectedLayoutSegment } from "next/navigation";

// AIDEV-NOTE: docs, features and architecture exist only for some projects. Their
// pages sit under ../loading.tsx, where notFound() is too late to set the status,
// so the layout asks here, before anything is sent.
export function SectionGuard({ missing }: { missing: string[] }) {
  const section = useSelectedLayoutSegment();
  if (section && missing.includes(section)) notFound();
  return null;
}
