import { describe, expect, it, vi } from 'vitest';
import { prerenderToNodeStream } from 'react-dom/static';
import { text } from 'node:stream/consumers';

vi.mock('../../components/MermaidDiagram', () => ({ default: () => null }));
vi.mock('../../components/Breadcrumbs', () => ({ default: () => null }));
vi.mock('../../components/ArchitectureDiagram', () => ({ default: () => null }));
vi.mock('../../components/TableOfContents', () => ({ default: () => null }));

import DocsPage from '../../docs/[...slug]/page';

describe('docs page title', () => {
  it.each([
    ['architecture', 'Architecture'],
    ['getting-started', 'Getting Started'],
    ['golems/coach', 'CoachGolem'],
    ['packages/content', 'ContentGolem'],
  ])('renders one heading for %s', async (slug, title) => {
    const page = await DocsPage({ params: Promise.resolve({ slug: slug.split('/') }) });
    const { prelude } = await prerenderToNodeStream(page);
    const html = await text(prelude);
    if (slug === 'architecture') {
      expect(html).toContain('href="/golems/docs/deployment/railway"');
      expect(html).not.toContain('railway.md"');
    }
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain(`<h1 class="sr-only">${title}</h1>`);
  });
});
