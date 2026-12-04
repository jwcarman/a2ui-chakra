import './setup';
import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {z} from 'zod';
import {act, cleanup, screen, waitFor, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {defineCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {renderMessages, surface} from '@jwcarman/a2ui-chakra/testing';
import {DrawerApi, navigation} from '../src/catalog';
import {ChakraDrawer, navigationUi} from '../src';

afterEach(cleanup);

const def = defineCatalog({id: 'https://example.test/navigation/v1', collections: [navigation]});
const catalog = createChakraCatalog(def, [navigationUi]);
const mount = (components: Parameters<typeof surface>[0], model: Record<string, unknown> = {}) => renderMessages(surface(components, model, def.id), {catalog});

// What a model could send despite the catalog. The processor rejects it against the schemas, so to reach the
// components with malformed data the same implementations are mounted under permissive schemas. They must still
// render, never throw.
const loose = {schema: z.object({}).passthrough()};
const laxDef = defineCatalog({id: 'https://example.test/lax/v1', collections: [{...navigation, apis: navigation.apis.map(a => ({name: a.name, ...loose}))}]});
const laxCatalog = createChakraCatalog(laxDef, [{...navigationUi, implementations: navigationUi.implementations.map(i => ({...i, schema: loose.schema}))}]);
const mountLax = (components: Parameters<typeof surface>[0], model: Record<string, unknown> = {}) =>
  renderMessages(surface(components, model, laxDef.id), {catalog: laxCatalog});

/** The value of `path` in surface s1's data model, read through the processor. */
function modelValue(processor: ReturnType<typeof renderMessages>['processor'], path: string): unknown {
  const s = processor.model.surfacesMap.get('s1');
  if (!s) throw new Error('surface s1 missing');
  return s.dataModel.get(path);
}

const event = (name: string, context?: Record<string, unknown>) => ({event: context ? {name, context} : {name}});

describe('Accordion', () => {
  const texts = [
    {id: 'a', component: 'Text', text: 'Change it until the order ships.'},
    {id: 'b', component: 'Text', text: 'Most orders arrive in 3 to 5 days.'},
    {id: 'c', component: 'Text', text: 'Start a return within 30 days.'},
  ];
  const items = [
    {title: 'Shipping address', child: 'a'},
    {title: 'Delivery', child: 'b'},
    {title: 'Returns', child: 'c'},
  ];
  const trigger = (name: string) => screen.getByRole('button', {name});
  const expanded = (name: string) => trigger(name).getAttribute('aria-expanded');

  it('opens the defaultOpen section, and opening another closes it', async () => {
    mount([{id: 'root', component: 'Accordion', items, defaultOpen: [1]}, ...texts]);
    expect(expanded('Delivery')).toBe('true');
    expect(expanded('Shipping address')).toBe('false');
    await userEvent.click(trigger('Returns'));
    await waitFor(() => expect(expanded('Returns')).toBe('true'));
    expect(expanded('Delivery')).toBe('false');
    expect(screen.getByText('Start a return within 30 days.')).toBeTruthy();
  });

  it('closes an open section again when its title is clicked', async () => {
    mount([{id: 'root', component: 'Accordion', items, defaultOpen: [0]}, ...texts]);
    await userEvent.click(trigger('Shipping address'));
    await waitFor(() => expect(expanded('Shipping address')).toBe('false'));
  });

  it('starts closed, and keeps several open when multiple', async () => {
    mount([{id: 'root', component: 'Accordion', items, multiple: true}, ...texts]);
    expect(['Shipping address', 'Delivery', 'Returns'].map(expanded)).toEqual(['false', 'false', 'false']);
    await userEvent.click(trigger('Shipping address'));
    await userEvent.click(trigger('Returns'));
    await waitFor(() => expect(['Shipping address', 'Delivery', 'Returns'].map(expanded)).toEqual(['true', 'false', 'true']));
  });

  it('opens every defaultOpen section when multiple, and only the first otherwise; out-of-range positions are ignored', () => {
    mount([{id: 'root', component: 'Accordion', items, multiple: true, defaultOpen: [2, 0, 9]}, ...texts]);
    expect(['Shipping address', 'Delivery', 'Returns'].map(expanded)).toEqual(['true', 'false', 'true']);
    cleanup();
    mount([{id: 'root', component: 'Accordion', items, defaultOpen: [9, 2, 0]}, ...texts]);
    expect(['Shipping address', 'Delivery', 'Returns'].map(expanded)).toEqual(['true', 'false', 'false']);
  });

  it('skips malformed sections and repeated children', () => {
    mountLax([
      {id: 'root', component: 'Accordion', items: [null, 'x', {title: 'No child'}, {title: 'Kept', child: 'a'}, {title: 'Repeat', child: 'a'}, {title: 'Object ref', child: {id: 'b'}}], defaultOpen: 'all'},
      ...texts,
    ]);
    expect(screen.getAllByRole('button').map(b => b.textContent)).toEqual(['Kept', 'Object ref']);
  });

  it('renders nothing when items is not a list', () => {
    const {container} = mountLax([{id: 'root', component: 'Accordion', items: 'nope'}]);
    expect(container.querySelectorAll('button')).toHaveLength(0);
  });
});

describe('Breadcrumb', () => {
  it('sends an earlier item\'s action with its context, and shows the last item as the current page', async () => {
    const {actions} = mount([
      {
        id: 'root',
        component: 'Breadcrumb',
        items: [
          {label: 'Orders', action: event('navigate', {screen: 'orders'})},
          {label: 'Help'},
          {label: 'Order 1042', action: event('never')},
        ],
      },
    ]);
    await userEvent.click(screen.getByRole('button', {name: 'Orders'}));
    expect(actions).toHaveLength(1);
    expect(actions[0]).toMatchObject({name: 'navigate', context: {screen: 'orders'}});

    expect(screen.queryByRole('button', {name: 'Help'})).toBeNull();
    expect(screen.getByText('Help')).toBeTruthy();

    const current = screen.getByText('Order 1042');
    expect(current.getAttribute('aria-current')).toBe('page');
    expect(screen.queryByRole('button', {name: 'Order 1042'})).toBeNull();
    await userEvent.click(current);
    expect(actions).toHaveLength(1);
  });

  it('skips items without a label and keeps repeated labels apart', () => {
    mountLax([{id: 'root', component: 'Breadcrumb', items: [null, {label: ''}, {label: 'Home'}, {label: 'Home'}, 'x']}]);
    expect(screen.getAllByText('Home')).toHaveLength(2);
    expect(screen.getAllByText('Home')[1]?.getAttribute('aria-current')).toBe('page');
  });

  it('renders an empty trail when items is not a list', () => {
    mountLax([{id: 'root', component: 'Breadcrumb', items: 7}]);
    expect(screen.getByRole('navigation').textContent).toBe('');
  });
});

describe('Pagination', () => {
  const pager = (extra: Record<string, unknown> = {}) => ({id: 'root', component: 'Pagination', count: {'@path': '/total'}, pageSize: 10, page: {'@path': '/page'}, ...extra});

  it('writes the chosen page, then sends the action whose context reads the new page', async () => {
    const {processor, actions} = mount([pager({action: event('loadOrders', {page: {'@path': '/page'}})})], {total: 45, page: 2});
    expect(screen.getByRole('button', {name: 'Page 2'}).getAttribute('aria-current')).toBe('page');
    await userEvent.click(screen.getByRole('button', {name: 'Page 4'}));
    expect(modelValue(processor, '/page')).toBe(4);
    expect(actions).toHaveLength(1);
    expect(actions[0]).toMatchObject({name: 'loadOrders', context: {page: 4}});
    await waitFor(() => expect(screen.getByRole('button', {name: 'Page 4'}).getAttribute('aria-current')).toBe('page'));

    await userEvent.click(screen.getByRole('button', {name: 'Next page'}));
    expect(modelValue(processor, '/page')).toBe(5);
    expect(actions[1]).toMatchObject({context: {page: 5}});
  });

  it('has written the page before the action is dispatched', async () => {
    const seen: unknown[] = [];
    const {processor} = mount([pager({action: event('loadOrders')})], {total: 30, page: 1});
    // Read the model at the moment the action leaves, through the processor's own listener.
    const s = processor.model.surfacesMap.get('s1');
    if (!s) throw new Error('surface s1 missing');
    s.onAction.subscribe(() => {
      seen.push(s.dataModel.get('/page'));
    });
    await userEvent.click(screen.getByRole('button', {name: 'Page 3'}));
    expect(seen).toEqual([3]);
  });

  it('writes the page without an action, and goes back with Previous', async () => {
    const {processor, actions} = mount([pager()], {total: 30, page: 3});
    await userEvent.click(screen.getByRole('button', {name: 'Previous page'}));
    expect(modelValue(processor, '/page')).toBe(2);
    expect(actions).toHaveLength(0);
  });

  it('clamps the page to the pages there are', () => {
    mount([pager()], {total: 30, page: 99});
    expect(screen.getByRole('button', {name: 'Page 3'}).getAttribute('aria-current')).toBe('page');
    cleanup();
    mount([pager()], {total: 30, page: -4});
    expect(screen.getByRole('button', {name: 'Page 1'}).getAttribute('aria-current')).toBe('page');
  });

  it('reads numeric text and falls back to page 1 for garbage', () => {
    mount([pager()], {total: '30', page: '2'});
    expect(screen.getByRole('button', {name: 'Page 2'}).getAttribute('aria-current')).toBe('page');
    cleanup();
    mount([pager()], {total: 30, page: {x: 1}});
    expect(screen.getByRole('button', {name: 'Page 1'}).getAttribute('aria-current')).toBe('page');
  });

  it('defaults the page size to 10', () => {
    mount([{id: 'root', component: 'Pagination', count: 25, page: 1}]);
    expect(screen.getByRole('button', {name: 'Page 3'})).toBeTruthy();
    expect(screen.queryByRole('button', {name: 'Page 4'})).toBeNull();
  });

  it.each([
    ['one page', 10],
    ['no items', 0],
    ['a count that is not a number', 'many'],
  ])('is hidden with %s', (_n, total) => {
    const {container} = mount([pager()], {total, page: 1});
    expect(container.querySelectorAll('button')).toHaveLength(0);
  });

  it('keeps the chosen page itself when page is not bound, and still sends the action', async () => {
    const {actions} = mount([{id: 'root', component: 'Pagination', count: 30, page: 1, action: event('loadTickets')}]);
    await userEvent.click(screen.getByRole('button', {name: 'Page 2'}));
    await waitFor(() => expect(screen.getByRole('button', {name: 'Page 2'}).getAttribute('aria-current')).toBe('page'));
    expect(actions).toHaveLength(1);
  });

  it('falls back to the default page size for a bad one', () => {
    mountLax([{id: 'root', component: 'Pagination', count: 25, page: 1, pageSize: 0}]);
    expect(screen.getByRole('button', {name: 'Page 3'})).toBeTruthy();
  });
});

describe('Menu', () => {
  const items = [
    {label: 'Duplicate order', action: event('duplicateOrder', {orderId: '1042'})},
    {label: 'Cancel order', tone: 'danger', action: event('cancelOrder', {orderId: '1042'})},
  ];

  it('opens from its button and sends the chosen item\'s action with its context', async () => {
    const {actions} = mount([{id: 'root', component: 'Menu', label: 'Actions', items}]);
    await userEvent.click(screen.getByRole('button', {name: 'Actions'}));
    await userEvent.click(await screen.findByRole('menuitem', {name: 'Cancel order'}));
    expect(actions).toHaveLength(1);
    expect(actions[0]).toMatchObject({name: 'cancelOrder', context: {orderId: '1042'}});

    await userEvent.click(screen.getByRole('button', {name: 'Actions'}));
    await userEvent.click(await screen.findByRole('menuitem', {name: 'Duplicate order'}));
    expect(actions).toHaveLength(2);
    expect(actions[1]).toMatchObject({name: 'duplicateOrder', context: {orderId: '1042'}});
  });

  it('marks danger items and styles them apart from the rest', async () => {
    mount([{id: 'root', component: 'Menu', label: 'Actions', items}]);
    await userEvent.click(screen.getByRole('button', {name: 'Actions'}));
    const danger = await screen.findByRole('menuitem', {name: 'Cancel order'});
    const plain = screen.getByRole('menuitem', {name: 'Duplicate order'});
    expect(danger.getAttribute('data-tone')).toBe('danger');
    expect(plain.getAttribute('data-tone')).toBeNull();
    expect(danger.className).not.toBe(plain.className);
  });

  it('skips items without a label, keeps repeated labels apart, and sends nothing for an item without an action', async () => {
    // Under the permissive schema an item's action is not resolved, so no item here has one.
    const {actions} = mountLax([{id: 'root', component: 'Menu', label: 'More', items: [null, {label: ''}, {label: 'Archive'}, {label: 'Archive', action: 'x'}]}]);
    await userEvent.click(screen.getByRole('button', {name: 'More'}));
    const entries = await screen.findAllByRole('menuitem');
    expect(entries.map(e => e.textContent)).toEqual(['Archive', 'Archive']);
    await userEvent.click(entries[1] as HTMLElement);
    expect(actions).toHaveLength(0);
  });
});

describe('Drawer', () => {
  /** Present in the document and not inside a `hidden` region. */
  const shown = (el: HTMLElement | null) => el != null && el.closest('[hidden]') === null && getComputedStyle(el).display !== 'none';
  const components = (extra: Record<string, unknown> = {}) => [
    {id: 'root', component: 'Drawer', trigger: 'open', title: 'Order 1042', child: 'body', ...extra},
    {id: 'open', component: 'Text', text: 'View history'},
    {id: 'body', component: 'Text', text: 'Mar 7: Delivered'},
  ];

  it('hides its content until the trigger is clicked, and the close button hides it again', async () => {
    mount(components());
    expect(shown(screen.queryByText('Mar 7: Delivered'))).toBe(false);
    await userEvent.click(await screen.findByText('View history'));
    await waitFor(() => expect(shown(screen.queryByText('Mar 7: Delivered'))).toBe(true));
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('data-state')).toBe('open');
    expect(within(dialog).getByText('Order 1042')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', {name: 'Close'}));
    // jsdom never fires the exit animation's `animationend`, so Chakra keeps the closed drawer mounted: assert its state.
    await waitFor(() => expect(screen.getByRole('dialog', {hidden: true}).getAttribute('data-state')).toBe('closed'));
  });

  it('slides in from the end by default, or from the start or the bottom', async () => {
    const classOf = async (extra: Record<string, unknown>) => {
      mount(components(extra));
      await userEvent.click(await screen.findByText('View history'));
      const dialog = await screen.findByRole('dialog');
      const name = dialog.className;
      cleanup();
      return name;
    };
    const byDefault = await classOf({});
    expect(await classOf({placement: 'end'})).toBe(byDefault);
    const others = [await classOf({placement: 'start'}), await classOf({placement: 'bottom'})];
    expect(new Set([byDefault, ...others]).size).toBe(3);
  });

  it('falls back to the end for an unknown placement and shows a title that is not text as text', async () => {
    // Child references must stay references for the trigger to render, so only placement and title are loosened.
    const schema = DrawerApi.schema.extend({placement: z.unknown().optional(), title: z.unknown()});
    const drawerDef = defineCatalog({id: 'https://example.test/drawer/v1', collections: [{...navigation, apis: [{name: 'Drawer', schema}]}]});
    const drawerCatalog = createChakraCatalog(drawerDef, [{...navigationUi, implementations: [{...ChakraDrawer, schema}]}]);
    renderMessages(surface(components({placement: 'top', title: {n: 1}}), {}, drawerDef.id), {catalog: drawerCatalog});
    await userEvent.click(await screen.findByText('View history'));
    await waitFor(() => expect(screen.getByRole('dialog').getAttribute('data-state')).toBe('open'));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('{"n":1}')).toBeTruthy();
    const unknown = dialog.className;
    cleanup();
    mount(components({placement: 'end'}));
    await userEvent.click(await screen.findByText('View history'));
    expect((await screen.findByRole('dialog')).className).toBe(unknown);
  });
});

describe('samples', () => {
  const dir = join(import.meta.dirname, '../samples');
  const files = readdirSync(dir).filter(f => f.endsWith('.json')).sort();
  it('has one sample file per component', () => {
    expect(files.map(f => f.replace(/\.json$/, ''))).toEqual(navigation.apis.map(a => a.name).sort());
  });
  const cases = files.flatMap(f => (JSON.parse(readFileSync(join(dir, f), 'utf8')) as {title: string; messages: unknown[]}[]).map(s => [`${f} / ${s.title}`, s.messages] as const));
  it('has at least two samples per component', () => {
    for (const f of files) expect(cases.filter(([name]) => name.startsWith(`${f} /`)).length, f).toBeGreaterThanOrEqual(2);
  });
  it.each(cases)('%s renders', async (_n, messages) => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => renderMessages(messages, {catalog})).not.toThrow();
    await act(async () => {});
    expect(spy.mock.calls).toEqual([]);
    spy.mockRestore();
  });
});
