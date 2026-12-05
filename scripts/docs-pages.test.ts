import {existsSync, readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {describe, expect, it} from 'vitest';
import {COMPONENT_PAGES, renderComponentPage} from './docs-components';

// The docs site's component pages (docs/components/<family>.md) are generated from the catalog. These tests fail
// when a page no longer matches the catalog; `npx vitest run scripts/docs-pages.test.ts -u` rewrites them.

const root = resolve(import.meta.dirname, '..');

const hasSample = (name: string): boolean =>
  existsSync(resolve(root, 'packages/core/samples/chakra', `${name}.json`)) ||
  existsSync(resolve(root, 'packages/charts/samples', `${name}.json`));

describe.each(COMPONENT_PAGES.map(p => [p.file, p] as const))('docs/components/%s.md', (file, page) => {
  const rendered = renderComponentPage(page);

  it('matches the catalog', async () => {
    await expect(rendered).toMatchFileSnapshot(resolve(root, 'docs/components', `${file}.md`));
  });

  it.each(page.apis.map(a => a.name))('has a section for %s', name => {
    const committed = readFileSync(resolve(root, 'docs/components', `${file}.md`), 'utf8');
    expect(committed.split('\n')).toContain(`## ${name}`);
  });

  it('links only to gallery samples that exist', () => {
    const linked = [...rendered.matchAll(/\]\(\.\.\/\.\.\/gallery\/#\/([^)]+)\)/g)].map(m => m[1]);
    expect(linked.filter(name => !hasSample(name))).toEqual([]);
  });
});
