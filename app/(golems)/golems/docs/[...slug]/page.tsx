import { readFileSync } from 'fs';
import { join } from 'path';
import matter from 'gray-matter';
import { MDXRemote } from 'next-mdx-remote/rsc';
import remarkGfm from 'remark-gfm';
import rehypePrettyCode from 'rehype-pretty-code';
import rehypeSlug from 'rehype-slug';
import { notFound, permanentRedirect } from 'next/navigation';
import Link from 'next/link';
import { useMDXComponents } from '@/mdx-components';
import MermaidDiagram from '../../components/MermaidDiagram';
import CopyButton from '../../components/CopyButton';
import TableOfContents from '../../components/TableOfContents';
import ArchitectureDiagram from '../../components/ArchitectureDiagram';
import Breadcrumbs from '../../components/Breadcrumbs';
import { markdownLink } from '../../components/Markdown';
import { docHref } from '../../lib/markdown-links';
import { getDocsNav, flattenNav } from '../../lib/docs-nav';

const CONTENT_DIR = join(process.cwd(), 'content', 'golems');

function publishedSlug(parts: string[], published: Set<string>) {
  const requested = parts.join('/');
  const slug = requested.replace(/\.md$/, '');
  const canonical = slug === 'packages/brainlayer' ? 'packages/zikaron' : slug;
  if (!published.has(canonical)) return null;
  return canonical;
}

// Resolve against the published document inventory on each request.
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const canonical = publishedSlug(slug, new Set(flattenNav(getDocsNav()).map(d => d.slug)));
  if (!canonical) notFound();
  const filePath = join(CONTENT_DIR, canonical) + '.md';
  const raw = readFileSync(filePath, 'utf-8');
  const { data, content } = matter(raw);
  const title = data.title || content.match(/^#\s+(.+)/m)?.[1] || slug[slug.length - 1];
  return {
    title,
    description: data.description || `Golems documentation — ${title}`,
  };
}

function extractTextContent(node: React.ReactNode): string {
  if (typeof node === 'string') return node;
  if (typeof node === 'number') return String(node);
  if (!node) return '';
  if (Array.isArray(node)) return node.map(extractTextContent).join('');
  if (typeof node === 'object' && 'props' in node) {
    const el = node as React.ReactElement<{ children?: React.ReactNode }>;
    return extractTextContent(el.props.children);
  }
  return '';
}

export default async function DocsPage({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const docOrder = flattenNav(getDocsNav());
  const published = new Set(docOrder.map(d => d.slug));
  const slugStr = publishedSlug(slug, published);
  if (!slugStr) notFound();
  if (slugStr !== slug.join('/')) permanentRedirect(`/golems/docs/${slugStr}`);
  const filePath = join(CONTENT_DIR, slugStr) + '.md';
  const raw = readFileSync(filePath, 'utf-8');
  const { data, content } = matter(raw);
  const pageTitle = data.title || content.match(/^#\s+(.+)/m)?.[1] || slug[slug.length - 1];
  const headingTitle = content.match(/^#\s+(.+)/m)?.[1] || pageTitle;
  const badges = [
    typeof data.type === 'string' ? data.type : null,
    data.retired ? 'retired' : null,
    typeof data.status === 'string' ? data.status : null,
  ].filter((badge): badge is string => Boolean(badge));

  // Strip first H1 from content to avoid duplicate title rendering (matches dashboard)
  const strippedContent = content.replace(/^#\s+.+\n?/m, '');

  // Prev/next navigation from auto-generated nav (matches sidebar order)
  const currentIndex = docOrder.findIndex((d) => d.slug === slugStr);
  const prevDoc = currentIndex > 0 ? docOrder[currentIndex - 1] : null;
  const nextDoc = currentIndex >= 0 && currentIndex < docOrder.length - 1 ? docOrder[currentIndex + 1] : null;

  const baseComponents = useMDXComponents({});
  const components = {
    ...baseComponents,
    a: markdownLink(href => docHref(slugStr, href, published)),
    pre: ({ children, ...props }: React.ComponentPropsWithoutRef<'pre'> & { children?: React.ReactNode; 'data-language'?: string }) => {
      const child = children as React.ReactElement<{ className?: string; children?: React.ReactNode }> | undefined;
      const lang = props['data-language'] || child?.props?.className?.replace('language-', '');
      // Mermaid blocks → render as diagram
      if (lang === 'mermaid') {
        const chart = extractTextContent(children);
        return <MermaidDiagram chart={chart} />;
      }
      // Regular code blocks → styled with copy button
      const codeText = extractTextContent(children);
      return (
        <div className="group relative mb-4 rounded-lg border border-[#e5950026] bg-[#0d0d0d] pr-10">
          <pre
            className="py-4 pl-4 overflow-x-auto text-sm scrollbar-none [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-[inherit]"
            style={{ fontFamily: "var(--font-golems-mono), 'JetBrains Mono', 'Fira Code', monospace" }}
            {...props}
          >
            {children}
          </pre>
          {codeText.trim() && <CopyButton text={codeText} />}
        </div>
      );
    },
  };

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 pt-4 md:pt-8 pb-12 flex gap-8">
      <article className="flex-1 min-w-0 max-w-3xl">
        <Breadcrumbs title={pageTitle} />
        <h1 className="sr-only">{headingTitle}</h1>
        {badges.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-2">
            {badges.map((badge) => (
              <span
                key={badge}
                className="rounded-sm border border-[#e5950026] bg-[#e595000a] px-2 py-1 text-[0.65rem] font-semibold tracking-wide text-[#b09a7a] uppercase"
              >
                {badge}
              </span>
            ))}
          </div>
        )}
        {slugStr === 'architecture' && <ArchitectureDiagram />}
        <MDXRemote
          source={strippedContent}
          components={components}
          options={{
            mdxOptions: {
              format: 'md',
              remarkPlugins: [remarkGfm],
              rehypePlugins: [
                rehypeSlug,
                [rehypePrettyCode, {
                  theme: 'github-dark-dimmed',
                  keepBackground: false,
                }],
              ],
            },
          }}
        />

        {/* Prev/Next Navigation */}
        {(prevDoc || nextDoc) && (
          <nav aria-label="Adjacent articles" className="flex justify-between items-center mt-12 pt-6 border-t border-[#e5950026]">
            {prevDoc ? (
              <Link
                href={`/golems/docs/${prevDoc.slug}`}
                className="flex flex-col gap-1 text-left group"
              >
                <span className="text-xs text-[#b09a7a]">Previous</span>
                <span className="text-[#c0b8a8] group-hover:text-[#e59500] transition-colors">
                  &larr; {prevDoc.title}
                </span>
              </Link>
            ) : <div />}
            {nextDoc ? (
              <Link
                href={`/golems/docs/${nextDoc.slug}`}
                className="flex flex-col gap-1 text-right group"
              >
                <span className="text-xs text-[#b09a7a]">Next</span>
                <span className="text-[#c0b8a8] group-hover:text-[#e59500] transition-colors">
                  {nextDoc.title} &rarr;
                </span>
              </Link>
            ) : <div />}
          </nav>
        )}
      </article>

      {/* Table of Contents — discovers headings from DOM, hides itself if too few */}
      <TableOfContents />
    </div>
  );
}
