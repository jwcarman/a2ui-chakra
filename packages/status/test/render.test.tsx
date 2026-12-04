import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {z} from 'zod';
import {act, cleanup, screen} from '@testing-library/react';
import {createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {defineCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {renderMessages, surface} from '@jwcarman/a2ui-chakra/testing';
import {status} from '../src/catalog';
import {statusUi} from '../src';

afterEach(cleanup);

const def = defineCatalog({id: 'https://example.test/status/v1', collections: [status]});
const catalog = createChakraCatalog(def, [statusUi]);
const mount = (components: Parameters<typeof surface>[0], model: Record<string, unknown> = {}, theme = {}) =>
  renderMessages(surface(components, model, def.id), {catalog, theme});

// What a model could send despite the catalog. The processor rejects it against the schemas, so to reach the
// components with malformed data the same implementations are mounted under permissive schemas. They must still
// render, never throw.
const loose = {schema: z.object({}).passthrough()};
const laxDef = defineCatalog({id: 'https://example.test/lax/v1', collections: [{...status, apis: status.apis.map(a => ({name: a.name, ...loose}))}]});
const laxCatalog = createChakraCatalog(laxDef, [{...statusUi, implementations: statusUi.implementations.map(i => ({...i, schema: loose.schema}))}]);
const mountLax = (components: Parameters<typeof surface>[0]) => renderMessages(surface(components, {}, laxDef.id), {catalog: laxCatalog});

describe('Badge', () => {
  it('shows its text', () => {
    mount([{id: 'root', component: 'Badge', text: 'Shipped', tone: 'good'}]);
    expect(screen.getByText('Shipped')).toBeTruthy();
  });

  it('colors by tone, and reads an unknown tone as neutral', () => {
    const look = (tone: string) => {
      const {container} = mountLax([{id: 'root', component: 'Badge', text: 'x', tone}]);
      const html = container.innerHTML;
      cleanup();
      return html;
    };
    expect(look('good')).not.toBe(look('bad'));
    expect(look('mauve')).toBe(look('neutral'));
  });
});

describe('Progress', () => {
  it('shows the percentage of max through the formatter', () => {
    mount([{id: 'root', component: 'Progress', label: 'Upload', value: 50, max: 200, showValue: true}]);
    expect(screen.getByText('25%')).toBeTruthy();
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('50');
  });

  it('uses the provider locale for the percentage', () => {
    mount([{id: 'root', component: 'Progress', value: 25, showValue: true}], {}, {locale: 'de-DE'});
    expect(screen.getByText(/^25\s%$/)).toBeTruthy();
  });

  it('shows no value text unless asked', () => {
    mount([{id: 'root', component: 'Progress', label: 'Upload', value: 50}]);
    expect(screen.queryByText('50%')).toBeNull();
  });

  it('is indeterminate when the value is unset or bound to nothing', () => {
    const {container} = mount([{id: 'root', component: 'Progress', label: 'Waiting', value: {'@path': '/missing'}, showValue: true}]);
    expect(container.querySelector('[data-state="indeterminate"]')).not.toBeNull();
    expect(screen.queryByText(/%/)).toBeNull();
    cleanup();
    const bare = mount([{id: 'root', component: 'Progress'}]);
    expect(bare.container.querySelector('[data-state="indeterminate"]')).not.toBeNull();
  });

  it('follows its binding as the data changes', async () => {
    const {processor} = mount([{id: 'root', component: 'Progress', value: {'@path': '/done'}, showValue: true}], {done: 10});
    expect(screen.getByText('10%')).toBeTruthy();
    await act(async () => {
      processor.processMessages([{version: '1.0', updateDataModel: {surfaceId: 's1', path: '/done', value: 60}}] as never);
    });
    expect(screen.getByText('60%')).toBeTruthy();
  });

  it('clamps out-of-range values and ignores a bad max', () => {
    mount([{id: 'root', component: 'Progress', value: 500, max: -3, showValue: true}]);
    expect(screen.getByText('100%')).toBeTruthy();
  });

  it('draws a circle with its value inside', () => {
    const {container} = mount([{id: 'root', component: 'Progress', value: 75, shape: 'circle', showValue: true, label: 'Tasks'}]);
    expect(container.querySelector('svg circle')).not.toBeNull();
    expect(screen.getByText('75%')).toBeTruthy();
  });

  it.each(['bar', 'circle'])('names the progressbar after its label as a %s', shape => {
    mount([{id: 'root', component: 'Progress', label: 'Uploading order history', value: 40, shape}]);
    const bar = screen.getByRole('progressbar', {name: 'Uploading order history'});
    expect(bar.getAttribute('aria-valuenow')).toBe('40');
  });

  it('draws an indeterminate circle without value text', () => {
    const {container} = mount([{id: 'root', component: 'Progress', shape: 'circle', showValue: true}]);
    expect(container.querySelector('[data-state="indeterminate"]')).not.toBeNull();
  });
});

describe('Steps', () => {
  const steps = [{title: 'Cart'}, {title: 'Shipping', description: 'Where to deliver'}, {title: 'Payment'}];
  const items = (container: HTMLElement) => Array.from(container.querySelectorAll('[data-part="item"]'));

  it('marks steps before current complete and the current step current', () => {
    const {container} = mount([{id: 'root', component: 'Steps', steps, current: 1}]);
    const [first, second, third] = items(container);
    expect(first?.hasAttribute('data-complete')).toBe(true);
    expect(second?.hasAttribute('data-current')).toBe(true);
    expect(second?.hasAttribute('data-complete')).toBe(false);
    expect(third?.hasAttribute('data-incomplete')).toBe(true);
    expect(screen.getByText('Where to deliver')).toBeTruthy();
  });

  it('completes every step when current equals the count, and clamps beyond it', () => {
    const {container} = mount([{id: 'root', component: 'Steps', steps, current: 99}]);
    expect(items(container).every(i => i.hasAttribute('data-complete'))).toBe(true);
  });

  it('starts at the first step when current is unset, negative or not a number', () => {
    const {container} = mount([{id: 'root', component: 'Steps', steps, current: {'@path': '/missing'}}]);
    expect(items(container)[0]?.hasAttribute('data-current')).toBe(true);
    cleanup();
    const negative = mount([{id: 'root', component: 'Steps', steps, current: -4}]);
    expect(items(negative.container)[0]?.hasAttribute('data-current')).toBe(true);
  });

  it('skips malformed steps', () => {
    const {container} = mountLax([{id: 'root', component: 'Steps', steps: [null, 'x', {title: 7}, {title: 'Only'}, {description: 'no title'}], current: 0}]);
    expect(items(container)).toHaveLength(1);
    expect(screen.getByText('Only')).toBeTruthy();
  });

  it('renders nothing but the container when steps is not a list', () => {
    const {container} = mountLax([{id: 'root', component: 'Steps', steps: 'oops', current: 0}]);
    expect(items(container)).toHaveLength(0);
  });

  it('keeps repeated step titles', () => {
    const {container} = mount([{id: 'root', component: 'Steps', steps: [{title: 'Review'}, {title: 'Review'}], current: 0}]);
    expect(items(container)).toHaveLength(2);
  });
});

describe('Timeline', () => {
  it('renders items in order with time and text', () => {
    const {container} = mount([
      {
        id: 'root',
        component: 'Timeline',
        items: [
          {title: 'Order placed', time: 'Mar 5', tone: 'info'},
          {title: 'Shipped', text: 'Left the warehouse.', tone: 'good'},
          {title: 'Delivered'},
        ],
      },
    ]);
    const titles = Array.from(container.querySelectorAll('.chakra-timeline__title')).map(t => t.textContent);
    expect(titles).toEqual(['Order placed', 'Shipped', 'Delivered']);
    expect(screen.getByText('Mar 5')).toBeTruthy();
    expect(screen.getByText('Left the warehouse.')).toBeTruthy();
  });

  it('skips malformed items and tolerates an unknown tone', () => {
    const {container} = mountLax([
      {id: 'root', component: 'Timeline', items: [null, 4, 'x', {text: 'no title'}, {title: 'Ok', tone: 'mauve'}, {title: 'Ok', tone: 'mauve'}]},
    ]);
    expect(Array.from(container.querySelectorAll('.chakra-timeline__title')).map(t => t.textContent)).toEqual(['Ok', 'Ok']);
  });

  it('renders empty when items is not a list', () => {
    const {container} = mountLax([{id: 'root', component: 'Timeline', items: {}}]);
    expect(container.querySelectorAll('.chakra-timeline__title')).toHaveLength(0);
  });
});

describe('EmptyState', () => {
  it('shows title, text and the named icon', () => {
    const {container} = mount([{id: 'root', component: 'EmptyState', title: 'No orders yet', text: 'They appear here.', icon: 'shoppingCart'}]);
    expect(screen.getByText('No orders yet')).toBeTruthy();
    expect(screen.getByText('They appear here.')).toBeTruthy();
    expect(container.querySelector('.chakra-empty-state__indicator svg')).not.toBeNull();
  });

  it('shows no icon or text when none is given', () => {
    const {container} = mount([{id: 'root', component: 'EmptyState', title: 'Nothing here'}]);
    expect(screen.getByText('Nothing here')).toBeTruthy();
    expect(container.querySelector('.chakra-empty-state__indicator')).toBeNull();
    expect(container.querySelector('.chakra-empty-state__description')).toBeNull();
  });

  it('falls back to the fallback icon for an unknown name, and for inherited property names', () => {
    for (const icon of ['nonsense', 'constructor']) {
      const {container} = mountLax([{id: 'root', component: 'EmptyState', title: 'x', icon}]);
      expect(container.querySelector('.chakra-empty-state__indicator svg')).not.toBeNull();
      cleanup();
    }
  });

  it('uses the provider icon set', () => {
    const Custom = () => <svg data-testid="custom" />;
    mount([{id: 'root', component: 'EmptyState', title: 'x', icon: 'folder'}], {}, {icons: {folder: Custom}});
    expect(screen.getByTestId('custom')).toBeTruthy();
  });
});

describe('Alert', () => {
  it('shows its title and text as a status message', () => {
    mount([{id: 'root', component: 'Alert', title: 'Your changes were saved.', text: 'They apply to new orders.', tone: 'good'}]);
    expect(screen.getByText('Your changes were saved.')).toBeTruthy();
    expect(screen.getByText('They apply to new orders.')).toBeTruthy();
    expect(screen.getByRole('status')).toBeTruthy();
  });

  it('shows no description when there is no text', () => {
    const {container} = mount([{id: 'root', component: 'Alert', title: 'Saved.'}]);
    expect(container.querySelector('.chakra-alert__description')).toBeNull();
  });

  it('colors by tone, and reads an unknown tone or none as info', () => {
    const look = (tone?: string) => {
      const {container} = mountLax([{id: 'root', component: 'Alert', title: 'x', ...(tone ? {tone} : {})}]);
      const html = container.innerHTML;
      cleanup();
      return html;
    };
    expect(look('good')).not.toBe(look('bad'));
    expect(look('warning')).not.toBe(look('info'));
    expect(look('mauve')).toBe(look('info'));
    expect(look()).toBe(look('info'));
  });

  it('renders without a title rather than throwing', () => {
    expect(() => mountLax([{id: 'root', component: 'Alert'}])).not.toThrow();
  });
});

describe('statusUi', () => {
  it('has an implementation for every API and vice versa', () => {
    expect(statusUi.name).toBe(status.name);
    expect(statusUi.implementations.map(i => i.name).sort()).toEqual(status.apis.map(a => a.name).sort());
  });
});

describe('samples', () => {
  const dir = join(import.meta.dirname, '../samples');
  const files = readdirSync(dir).filter(f => f.endsWith('.json')).sort();
  it('has one sample file per component', () => {
    expect(files.map(f => f.replace(/\.json$/, ''))).toEqual(status.apis.map(a => a.name).sort());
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
