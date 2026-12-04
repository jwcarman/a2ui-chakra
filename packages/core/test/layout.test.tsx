import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {z} from 'zod';
import {act, cleanup, screen} from '@testing-library/react';
import {basicCatalog} from '@a2ui/web_core/v1_0';
import {defineCatalog, layout} from '../src/catalog/index';
import {createChakraCatalog, layoutUi} from '../src/index';
import {renderMessages, surface} from '../src/testing';

afterEach(cleanup);

const def = defineCatalog({id: 'https://example.test/layout/v1', collections: [layout]});
const catalog = createChakraCatalog(def, [layoutUi]);
const mount = (components: Parameters<typeof surface>[0], model: Record<string, unknown> = {}) => renderMessages(surface(components, model, def.id), {catalog});

// The implementation under a permissive schema, to reach it with data the catalog would reject.
const loose = z.object({}).passthrough();
const laxDef = defineCatalog({id: 'https://example.test/lax-layout/v1', collections: [{...layout, apis: layout.apis.map(a => ({name: a.name, schema: loose}))}]});
const laxCatalog = createChakraCatalog(laxDef, [{...layoutUi, implementations: layoutUi.implementations.map(i => ({...i, schema: loose}))}]);
const mountLax = (components: Parameters<typeof surface>[0]) => renderMessages(surface(components, {}, laxDef.id), {catalog: laxCatalog});

const texts = (n: number) => Array.from({length: n}, (_, i) => ({id: `t${i}`, component: 'Text', text: `Item ${i}`}));
/** Every CSS rule Emotion inserted into the document. */
const css = () => [...document.styleSheets].flatMap(sheet => [...sheet.cssRules].map(rule => rule.cssText)).join('\n');
const gridOf = (container: HTMLElement) => container.querySelector<HTMLElement>('[data-a2ui-grid]');

describe('Grid', () => {
  it('renders every child', async () => {
    mount([{id: 'root', component: 'Grid', columns: 3, children: ['t0', 't1', 't2', 't3']}, ...texts(4)]);
    await act(async () => {}); // Text renders its markdown asynchronously
    for (let i = 0; i < 4; i++) expect(screen.getByText(`Item ${i}`)).toBeTruthy();
  });

  it('caps the columns with a container-sized auto-fill template', () => {
    const {container} = mount([{id: 'root', component: 'Grid', columns: 4, children: ['t0']}, ...texts(1)]);
    expect(gridOf(container)?.dataset.columns).toBe('4');
    expect(css()).toContain('repeat(auto-fill, minmax(max(14rem, calc((100% - 3 * var(--chakra-spacing-3)) / 4)), 1fr))');
  });

  it('defaults to two columns', () => {
    const {container} = mount([{id: 'root', component: 'Grid', children: ['t0', 't1']}, ...texts(2)]);
    expect(gridOf(container)?.dataset.columns).toBe('2');
  });

  it('renders a templated child list, one per data item', async () => {
    mount(
      [
        {id: 'root', component: 'Grid', columns: 2, children: {componentId: 'tile', path: '/people'}},
        {id: 'tile', component: 'Text', text: {'@path': 'name'}},
      ],
      {people: [{name: 'Ada'}, {name: 'Grace'}, {name: 'Linus'}]},
    );
    await act(async () => {});
    for (const name of ['Ada', 'Grace', 'Linus']) expect(screen.getByText(name)).toBeTruthy();
  });

  it('reads a column count outside 2-4 as the default, without throwing', () => {
    for (const columns of [7, 0, 'three']) {
      const {container} = mountLax([{id: 'root', component: 'Grid', columns, children: []}]);
      expect(gridOf(container)?.dataset.columns).toBe('2');
      cleanup();
    }
  });

  it('rejects columns outside 2-4 in the schema', () => {
    const schema = layout.apis[0]!.schema;
    expect(schema.safeParse({children: [], columns: 3}).success).toBe(true);
    expect(schema.safeParse({children: [], columns: 5}).success).toBe(false);
    expect(schema.safeParse({children: [], columns: 1}).success).toBe(false);
  });
});

describe('layout collection', () => {
  it('has an implementation for every API and vice versa', () => {
    expect(layoutUi.name).toBe(layout.name);
    expect(layoutUi.implementations.map(i => i.name)).toEqual(layout.apis.map(a => a.name));
  });

  it('is opt-in: a catalog without it has only the basic components', () => {
    expect([...createChakraCatalog().components.keys()].sort()).toEqual([...basicCatalog.components.keys()].sort());
    expect([...catalog.components.keys()]).toContain('Grid');
  });

  it('ships neutral instructions that name Grid', () => {
    expect(layout.instructions).toContain('Grid');
    expect(layout.instructions).not.toMatch(/sql|@result|revenue|analytics|query/i);
  });
});

describe('layout samples', () => {
  const dir = join(import.meta.dirname, '../samples/layout');
  const files = readdirSync(dir).filter(f => f.endsWith('.json')).sort();
  it('has one sample file per layout component', () => {
    expect(files.map(f => f.replace(/\.json$/, ''))).toEqual(layout.apis.map(a => a.name).sort());
  });
  const cases = files.flatMap(f => (JSON.parse(readFileSync(join(dir, f), 'utf8')) as {title: string; messages: unknown[]}[]).map(s => [`${f} / ${s.title}`, s.messages] as const));
  it.each(cases)('%s renders', async (_n, messages) => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => renderMessages(messages, {catalog})).not.toThrow();
    await act(async () => {});
    expect(spy.mock.calls).toEqual([]);
    spy.mockRestore();
  });
});
