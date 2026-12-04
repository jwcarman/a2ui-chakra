import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {z} from 'zod';
import {act, cleanup, fireEvent, screen} from '@testing-library/react';
import {createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {defineCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {renderMessages, surface} from '@jwcarman/a2ui-chakra/testing';
import {content} from '../src/catalog';
import {contentUi} from '../src';

afterEach(cleanup);

const def = defineCatalog({id: 'https://example.test/content/v1', collections: [content]});
const catalog = createChakraCatalog(def, [contentUi]);
const mount = (components: Parameters<typeof surface>[0], model: Record<string, unknown> = {}, theme = {}) =>
  renderMessages(surface(components, model, def.id), {catalog, theme});

// What a model could send despite the catalog. The processor rejects it against the schemas, so to reach the
// components with malformed data the same implementations are mounted under permissive schemas. They must still
// render, never throw.
const loose = {schema: z.object({}).passthrough()};
const laxDef = defineCatalog({id: 'https://example.test/lax/v1', collections: [{...content, apis: content.apis.map(a => ({name: a.name, ...loose}))}]});
const laxCatalog = createChakraCatalog(laxDef, [{...contentUi, implementations: contentUi.implementations.map(i => ({...i, schema: loose.schema}))}]);
const mountLax = (components: Parameters<typeof surface>[0]) => renderMessages(surface(components, {}, laxDef.id), {catalog: laxCatalog});

const link = (url: unknown, text = 'Go') => mountLax([{id: 'root', component: 'Link', text, url}]);

describe('Avatar', () => {
  it('shows initials from the name when there is no image', () => {
    mount([{id: 'root', component: 'Avatar', name: 'Maria Lopez'}]);
    expect(screen.getByText('ML')).toBeTruthy();
  });

  it('shows a single initial for a one-word name', () => {
    mount([{id: 'root', component: 'Avatar', name: 'Acme'}]);
    expect(screen.getByText('A')).toBeTruthy();
  });

  it('accepts an image source and keeps the initials as the fallback', () => {
    const {container} = mount([{id: 'root', component: 'Avatar', name: 'Maria Lopez', src: 'https://example.com/m.png', size: 'sm'}]);
    expect(screen.getByText('ML')).toBeTruthy();
    expect(container.querySelector('.chakra-avatar__root')).not.toBeNull();
  });

  it('sizes sm, md and lg differently, and reads an unknown size as md', () => {
    const look = (size: string) => {
      const {container} = mountLax([{id: 'root', component: 'Avatar', name: 'A B', size}]);
      const html = container.innerHTML.replace(/_r_\w+_/g, 'id');
      cleanup();
      return html;
    };
    expect(look('sm')).not.toBe(look('lg'));
    expect(look('md')).not.toBe(look('lg'));
    expect(look('huge')).toBe(look('md'));
  });

  it('ignores a src that is not a string', () => {
    mountLax([{id: 'root', component: 'Avatar', name: 'Maria Lopez', src: 7}]);
    expect(screen.getByText('ML')).toBeTruthy();
  });
});

describe('Blockquote', () => {
  it('shows the quote and its attribution', () => {
    const {container} = mount([{id: 'root', component: 'Blockquote', text: 'Arrived early.', cite: 'Maria Lopez'}]);
    expect(screen.getByText('Arrived early.')).toBeTruthy();
    expect(container.querySelector('.chakra-blockquote__caption')?.textContent).toBe('Maria Lopez');
  });

  it('shows no caption without a cite', () => {
    const {container} = mount([{id: 'root', component: 'Blockquote', text: 'Measure twice.'}]);
    expect(container.querySelector('.chakra-blockquote__caption')).toBeNull();
  });
});

describe('CodeBlock', () => {
  const sample = '{\n  "theme": "dark"\n}';
  const writeText = vi.fn<(text: string) => Promise<void>>();
  const setClipboard = (clipboard: unknown) => Object.defineProperty(navigator, 'clipboard', {value: clipboard, configurable: true});
  afterEach(() => {
    writeText.mockReset();
    setClipboard(undefined);
  });

  it('shows the code in a scrollable monospace pre, with title and language', () => {
    const {container} = mount([{id: 'root', component: 'CodeBlock', code: sample, title: 'settings.json', language: 'json'}]);
    const pre = container.querySelector('pre');
    expect(pre?.textContent).toBe(sample);
    expect(getComputedStyle(pre as Element).overflowX).toBe('auto');
    expect(screen.getByText('settings.json')).toBeTruthy();
    expect(screen.getByText('json')).toBeTruthy();
  });

  it('shows neither title nor language when they are not given', () => {
    mount([{id: 'root', component: 'CodeBlock', code: 'ls'}]);
    expect(screen.queryByText('json')).toBeNull();
    expect(screen.getByRole('button', {name: 'Copy code'})).toBeTruthy();
  });

  it('copies the code through the clipboard and says so', async () => {
    writeText.mockResolvedValue(undefined);
    setClipboard({writeText});
    mount([{id: 'root', component: 'CodeBlock', code: sample}]);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', {name: 'Copy code'}));
    });
    expect(writeText).toHaveBeenCalledWith(sample);
    expect(screen.getByText('Copied')).toBeTruthy();
    expect(screen.getByRole('button', {name: 'Copied'})).toBeTruthy();
  });

  describe('after copying', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      writeText.mockResolvedValue(undefined);
      setClipboard({writeText});
    });
    afterEach(() => {
      vi.useRealTimers();
    });
    const copy = async () => {
      await act(async () => {
        fireEvent.click(screen.getByRole('button', {name: 'Copy code'}));
      });
      expect(screen.getByRole('button', {name: 'Copied'})).toBeTruthy();
    };

    it('goes back to Copy after two seconds', async () => {
      mount([{id: 'root', component: 'CodeBlock', code: sample}]);
      await copy();
      act(() => {
        vi.advanceTimersByTime(1900);
      });
      expect(screen.getByRole('button', {name: 'Copied'})).toBeTruthy();
      act(() => {
        vi.advanceTimersByTime(200);
      });
      expect(screen.getByRole('button', {name: 'Copy code'})).toBeTruthy();
      expect(screen.queryByText('Copied')).toBeNull();
    });

    it('goes back to Copy as soon as the code changes', async () => {
      const {processor} = mount([{id: 'root', component: 'CodeBlock', code: {'@path': '/code'}}], {code: 'ls'});
      await copy();
      act(() => {
        processor.processMessages([{version: '1.0', updateDataModel: {surfaceId: 's1', path: '/code', value: 'pwd'}}] as never);
      });
      expect(screen.getByRole('button', {name: 'Copy code'})).toBeTruthy();
    });

    it('leaves no timer behind when it is removed', async () => {
      const set = vi.spyOn(globalThis, 'setTimeout');
      const clear = vi.spyOn(globalThis, 'clearTimeout');
      const {unmount} = mount([{id: 'root', component: 'CodeBlock', code: sample}]);
      await copy();
      const reset = set.mock.results[set.mock.calls.findIndex(([, ms]) => ms === 2000)]?.value as unknown;
      expect(reset).toBeDefined();
      expect(clear).not.toHaveBeenCalledWith(reset);
      unmount();
      expect(clear).toHaveBeenCalledWith(reset);
      set.mockRestore();
      clear.mockRestore();
    });
  });

  it('does not say copied when the clipboard refuses', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    setClipboard({writeText});
    mount([{id: 'root', component: 'CodeBlock', code: sample}]);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', {name: 'Copy code'}));
    });
    expect(writeText).toHaveBeenCalled();
    expect(screen.queryByText('Copied')).toBeNull();
  });

  it('does nothing, and does not throw, when there is no clipboard', async () => {
    setClipboard(undefined);
    mount([{id: 'root', component: 'CodeBlock', code: sample}]);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', {name: 'Copy code'}));
    });
    expect(screen.queryByText('Copied')).toBeNull();
  });
});

describe('Link', () => {
  it('opens http and https links in a new tab safely', () => {
    for (const url of ['https://example.com/a', 'http://example.com/b']) {
      link(url);
      const a = screen.getByRole('link', {name: 'Go'});
      expect(a.getAttribute('href')).toBe(url);
      expect(a.getAttribute('target')).toBe('_blank');
      expect(a.getAttribute('rel')).toBe('noopener noreferrer');
      cleanup();
    }
  });

  it('treats the protocol case-insensitively', () => {
    link('HTTPS://example.com/x');
    expect(screen.getByRole('link', {name: 'Go'}).getAttribute('target')).toBe('_blank');
  });

  it('renders mailto as a link without a new tab', () => {
    link('mailto:support@example.com');
    const a = screen.getByRole('link', {name: 'Go'});
    expect(a.getAttribute('href')).toBe('mailto:support@example.com');
    expect(a.getAttribute('target')).toBeNull();
    expect(a.getAttribute('rel')).toBeNull();
  });

  it.each(['javascript:alert(1)', 'JAVASCRIPT:alert(1)', ' javascript:alert(1)', 'data:text/html,<b>x</b>', 'vbscript:x', 'file:///etc/passwd', '/orders/1', 'orders/1', '//evil.example', 'not a url', ''])(
    'renders %j as plain text, not a link',
    url => {
      const {container} = link(url, 'Risky');
      expect(screen.queryByRole('link')).toBeNull();
      expect(container.querySelector('[href]')).toBeNull();
      expect(screen.getByText('Risky')).toBeTruthy();
    },
  );

  it('renders a non-string url as plain text', () => {
    link({nope: true}, 'Odd');
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText('Odd')).toBeTruthy();
  });
});

describe('DataList', () => {
  const labels = (container: HTMLElement) => Array.from(container.querySelectorAll('.chakra-data-list__itemLabel')).map(t => t.textContent);
  const values = (container: HTMLElement) => Array.from(container.querySelectorAll('.chakra-data-list__itemValue')).map(t => t.textContent);

  it('lists literal items in order', () => {
    const {container} = mount([{id: 'root', component: 'DataList', items: [{label: 'Order', value: '#1042'}, {label: 'Status', value: 'Shipped'}]}]);
    expect(labels(container)).toEqual(['Order', 'Status']);
    expect(values(container)).toEqual(['#1042', 'Shipped']);
  });

  it('reads bound items, and follows the data as it changes', async () => {
    const {container, processor} = mount([{id: 'root', component: 'DataList', items: {'@path': '/facts'}}], {facts: [{label: 'Team', value: 'Fulfilment'}]});
    expect(values(container)).toEqual(['Fulfilment']);
    await act(async () => {
      processor.processMessages([{version: '1.0', updateDataModel: {surfaceId: 's1', path: '/facts', value: [{label: 'Team', value: 'Support'}]}}] as never);
    });
    expect(values(container)).toEqual(['Support']);
  });

  it('shows numbers, booleans and objects as text, never [object Object]', () => {
    const {container} = mount([{id: 'root', component: 'DataList', items: {'@path': '/facts'}}], {
      facts: [{label: 'Tasks', value: 3}, {label: 'Active', value: false}, {label: 'Box', value: {a: 1}}, {label: 'Empty', value: null}],
    });
    expect(values(container)).toEqual(['3', 'false', '{"a":1}']);
    expect(labels(container)).toEqual(['Tasks', 'Active', 'Box']);
  });

  it('skips malformed items', () => {
    const {container} = mountLax([{id: 'root', component: 'DataList', items: [null, 4, 'x', ['a'], {label: 'No value'}, {value: 'No label'}, {label: 7, value: 'x'}, {label: '', value: 'x'}, {label: 'Ok', value: 'yes'}]}]);
    expect(labels(container)).toEqual(['Ok']);
  });

  it('keeps repeated items', () => {
    const {container} = mount([{id: 'root', component: 'DataList', items: [{label: 'A', value: '1'}, {label: 'A', value: '1'}]}]);
    expect(labels(container)).toEqual(['A', 'A']);
  });

  it('renders nothing when items is unset, unbound or not a list', () => {
    for (const items of [{'@path': '/missing'}, 'oops', 5]) {
      const {container} = mountLax([{id: 'root', component: 'DataList', items}]);
      expect(labels(container)).toEqual([]);
      cleanup();
    }
  });

  it('stacks vertically on request and reads an unknown orientation as horizontal', () => {
    const orient = (orientation: string) => {
      const {container} = mountLax([{id: 'root', component: 'DataList', items: [{label: 'A', value: 'b'}], orientation}]);
      const html = container.innerHTML.replace(/_r_\w+_/g, 'id');
      cleanup();
      return html;
    };
    expect(orient('vertical')).not.toBe(orient('horizontal'));
    expect(orient('diagonal')).toBe(orient('horizontal'));
  });
});

describe('QrCode', () => {
  it('draws a code for the value', () => {
    const {container} = mount([{id: 'root', component: 'QrCode', value: 'https://example.com/orders/1042'}]);
    expect(container.querySelector('svg path')).not.toBeNull();
  });

  it('sizes sm, md and lg differently, and reads an unknown size as md', () => {
    const look = (size: string) => {
      const {container} = mountLax([{id: 'root', component: 'QrCode', value: 'x', size}]);
      const html = container.innerHTML.replace(/_r_\w+_/g, 'id');
      cleanup();
      return html;
    };
    expect(look('sm')).not.toBe(look('lg'));
    expect(look('md')).not.toBe(look('lg'));
    expect(look('huge')).toBe(look('md'));
  });

  it('draws different patterns for different values', () => {
    const path = (value: string) => {
      const {container} = mount([{id: 'root', component: 'QrCode', value}]);
      const d = container.querySelector('svg path')?.getAttribute('d');
      cleanup();
      return d;
    };
    expect(path('ORDER-1')).not.toBe(path('ORDER-2'));
  });
});

describe('contentUi', () => {
  it('has an implementation for every API and vice versa', () => {
    expect(contentUi.name).toBe(content.name);
    expect(contentUi.implementations.map(i => i.name).sort()).toEqual(content.apis.map(a => a.name).sort());
  });
});

describe('samples', () => {
  const dir = join(import.meta.dirname, '../samples');
  const files = readdirSync(dir).filter(f => f.endsWith('.json')).sort();
  it('has one sample file per component', () => {
    expect(files.map(f => f.replace(/\.json$/, ''))).toEqual(content.apis.map(a => a.name).sort());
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
