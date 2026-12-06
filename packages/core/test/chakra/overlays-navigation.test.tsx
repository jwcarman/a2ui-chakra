import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {act, cleanup, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {FAMILIES, defineChakraCatalog} from '../../src/catalog/index';
import {isContainerApi} from '../../src/catalog/chakra/rules';
import type {A2uiComponent} from '../../src/catalog/index';
import {createChakraCatalog} from '../../src/create-catalog';
import {FAMILY_UI} from '../../src/chakra/index';
import './resize-observer';
import {checkRules, renderMessages, surface} from '../../src/testing';
import {z} from 'zod';
import {createComponentImplementation} from '@a2ui/react';
import {COMMON} from '../../src/catalog/index';
import {OverlayContentContext, useCloseOverlay} from '../../src/index';
import {useRef, type ReactNode} from 'react';
import {Dialog} from '@chakra-ui/react';

afterEach(cleanup);

const ID = 'https://example.test/chakra/overlays-navigation/v1';
const def = defineChakraCatalog({id: ID});
const catalog = createChakraCatalog(def);
const mount = (components: A2uiComponent[], model: Record<string, unknown> = {}) =>
  renderMessages(surface(components, model, ID), {catalog});

type Processor = ReturnType<typeof renderMessages>['processor'];

function modelValue(processor: Processor, path: string): unknown {
  const s = processor.model.surfacesMap.get('s1');
  if (!s) throw new Error('surface s1 missing');
  return s.dataModel.get(path);
}

function valuesWhenSent(processor: Processor, path: string): unknown[] {
  const seen: unknown[] = [];
  const s = processor.model.surfacesMap.get('s1');
  if (!s) throw new Error('surface s1 missing');
  s.onAction.subscribe(() => {
    seen.push(s.dataModel.get(path));
  });
  return seen;
}

describe('overlays and navigation families', () => {
  it('registers every component with an implementation', () => {
    expect(FAMILIES.overlays.apis.map(a => a.name)).toEqual(['Dialog', 'Drawer']);
    expect(FAMILY_UI.overlays.map(i => i.name)).toEqual(['Dialog', 'Drawer']);
    expect(FAMILIES.navigation.apis.map(a => a.name)).toEqual(['Breadcrumb', 'Pagination']);
    expect(FAMILY_UI.navigation.map(i => i.name)).toEqual(['Breadcrumb', 'Pagination']);
    expect(FAMILIES.overlays.instructions).not.toBe('');
    expect(FAMILIES.navigation.instructions).not.toBe('');
  });

  it('passes the rules check, and Dialog and Drawer are built with defineContainer', () => {
    expect(checkRules(FAMILIES.overlays.apis)).toEqual([]);
    expect(checkRules(FAMILIES.navigation.apis)).toEqual([]);
    for (const api of FAMILIES.overlays.apis) expect(isContainerApi(api), api.name).toBe(true);
  });

  it('keeps model-facing text free of analytics terms', () => {
    const text =
      [...FAMILIES.overlays.apis, ...FAMILIES.navigation.apis]
        .map(a => JSON.stringify(a.schema.description))
        .join(' ') +
      FAMILIES.overlays.instructions +
      FAMILIES.navigation.instructions;
    expect(text).not.toMatch(/sql|@result|revenue|spend|analytics|query/i);
  });
});

describe('overlay title', () => {
  const shape = (api: (typeof FAMILIES.overlays.apis)[number]) =>
    (api.schema as unknown as {shape: Record<string, unknown>}).shape;
  it('is required on Dialog and Drawer, as the spec says, and leads after trigger', () => {
    const [dialog, drawer] = FAMILIES.overlays.apis;
    for (const api of [dialog!, drawer!]) {
      expect(api.schema.safeParse({trigger: 'open', child: 'body'}).success, api.name).toBe(false);
      expect(api.schema.safeParse({trigger: 'open', title: 'Order 1042', child: 'body'}).success, api.name).toBe(true);
    }
    expect(Object.keys(shape(dialog!))).toEqual([
      'trigger',
      'title',
      'child',
      'description',
      'actions',
      'open',
      'visible',
      'weight',
    ]);
    expect(Object.keys(shape(drawer!))).toEqual([
      'trigger',
      'title',
      'child',
      'description',
      'actions',
      'placement',
      'open',
      'visible',
      'weight',
    ]);
  });
  it('stays optional on Card', () => {
    const card = FAMILIES.layout.apis.find(a => a.name === 'Card')!;
    expect(card.schema.safeParse({child: 'body'}).success).toBe(true);
  });
});

describe.each(['Dialog', 'Drawer'])('%s', name => {
  const components = (extra: Record<string, unknown> = {}): A2uiComponent[] => [
    {
      id: 'root',
      component: name,
      trigger: 'open',
      title: 'Order 1042',
      description: 'Shipping to Portland',
      child: 'body',
      actions: ['confirm'],
      ...extra,
    },
    {id: 'open', component: 'Button', label: 'Details'},
    {id: 'body', component: 'Text', text: 'Two items in the box.'},
    {
      id: 'confirm',
      component: 'Button',
      label: 'Confirm',
      variant: 'solid',
      action: {event: {name: 'confirm', context: {id: '1042'}}},
    },
  ];

  it('stays closed until the trigger is pressed, then shows title, description, child and actions', async () => {
    mount(components());
    expect(screen.getByRole('button', {name: 'Details'})).toBeTruthy();
    expect(screen.queryByText('Order 1042')).toBeNull();
    await userEvent.click(screen.getByRole('button', {name: 'Details'}));
    const dialog = await screen.findByRole('dialog');
    expect(dialog.textContent).toContain('Order 1042');
    expect(dialog.textContent).toContain('Shipping to Portland');
    expect(dialog.textContent).toContain('Two items in the box.');
    expect(screen.getByRole('button', {name: 'Confirm'})).toBeTruthy();
    expect(dialog.getAttribute('aria-labelledby')).toBeTruthy();
    // The title is the overlay's accessible name.
    expect(screen.getByRole('dialog', {name: 'Order 1042'})).toBe(dialog);
  });

  it('sends an action pressed inside it', async () => {
    const {actions} = mount(components());
    await userEvent.click(screen.getByRole('button', {name: 'Details'}));
    await userEvent.click(await screen.findByRole('button', {name: 'Confirm'}));
    // The trigger has no action, so opening the overlay sent nothing; only Confirm did.
    expect(actions).toHaveLength(1);
    expect(actions[0]).toMatchObject({name: 'confirm', context: {id: '1042'}});
  });

  it('opens from a trigger with no action and dispatches nothing', async () => {
    const {actions} = mount(components());
    await userEvent.click(screen.getByRole('button', {name: 'Details'}));
    await screen.findByRole('dialog');
    expect(actions).toEqual([]);
  });

  it("fires an action Button's action and then closes the overlay", async () => {
    const {actions} = mount(components());
    await userEvent.click(screen.getByRole('button', {name: 'Details'}));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(screen.getByRole('button', {name: 'Confirm'}));
    expect(actions).toHaveLength(1);
    await waitFor(() => expect(dialog.getAttribute('data-state')).toBe('closed'));
  });

  it("makes the trigger button itself the overlay's trigger, tells assistive tech, and returns focus to it on Escape", async () => {
    mount(components());
    const trigger = screen.getByRole('button', {name: 'Details'});
    expect(trigger.getAttribute('data-part')).toBe('trigger');
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(trigger);
    const dialog = await screen.findByRole('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(trigger.getAttribute('aria-controls')).toBe(dialog.id);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(dialog.getAttribute('data-state')).toBe('closed'));
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });

  it("stays open after a click beside its action buttons, or on a disabled one's message", async () => {
    mount([
      ...components({actions: ['confirm', 'blocked']}),
      {
        id: 'blocked',
        component: 'Button',
        label: 'Ship',
        action: {event: {name: 'ship'}},
        '@checks': [
          {condition: {'@call': 'required', args: {value: {'@path': '/address'}}}, message: 'Add an address first'},
        ],
      },
    ]);
    await userEvent.click(screen.getByRole('button', {name: 'Details'}));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(screen.getByRole('button', {name: 'Confirm'}).parentElement!.parentElement!);
    expect(dialog.getAttribute('data-state')).toBe('open');
    await userEvent.click(screen.getByText('Add an address first'));
    expect(dialog.getAttribute('data-state')).toBe('open');
  });

  it('closes on Escape and with the close button', async () => {
    mount(components());
    await userEvent.click(screen.getByRole('button', {name: 'Details'}));
    // jsdom plays no exit animation, so a closed overlay stays mounted with data-state="closed" instead of being removed.
    const isOpen = () => screen.queryByRole('dialog')?.getAttribute('data-state') === 'open';
    await screen.findByRole('dialog');
    expect(isOpen()).toBe(true);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(isOpen()).toBe(false));
    await userEvent.click(screen.getByRole('button', {name: 'Details'}));
    await waitFor(() => expect(isOpen()).toBe(true));
    await userEvent.click(await screen.findByRole('button', {name: 'Close'}));
    await waitFor(() => expect(isOpen()).toBe(false));
  });

  it('works with only a title and a child', async () => {
    mount([
      {id: 'root', component: name, trigger: 'open', title: 'Plain', child: 'body'},
      {id: 'open', component: 'Button', label: 'Open'},
      {id: 'body', component: 'Text', text: 'Body only'},
    ]);
    await userEvent.click(screen.getByRole('button', {name: 'Open'}));
    const dialog = await screen.findByRole('dialog');
    expect(dialog.textContent).toContain('Body only');
  });
});

describe.each(['Dialog', 'Drawer'])('%s with open bound to the data model', name => {
  // The app owns the overlay's state through a path, as an agent or a form host would: it opens and closes it by
  // writing the path, and every way the user opens or closes it writes the path too.
  const components = (): A2uiComponent[] => [
    {
      id: 'root',
      component: name,
      trigger: 'open',
      title: 'Invite',
      child: 'body',
      actions: ['send'],
      open: {'@path': '/ui/invite'},
    },
    {id: 'open', component: 'Button', label: 'Invite someone'},
    {id: 'body', component: 'Text', text: 'Who should join?'},
    {id: 'send', component: 'Button', label: 'Send', action: {event: {name: 'invite'}}},
  ];
  const set = (processor: Processor, path: string, value: unknown) =>
    act(() => {
      processor.model.surfacesMap.get('s1')!.dataModel.set(path, value);
    });
  const state = () => screen.queryByRole('dialog')?.getAttribute('data-state') ?? 'closed';

  it('opens when the path is true at the start', async () => {
    mount(components(), {ui: {invite: true}});
    await waitFor(() => expect(state()).toBe('open'));
  });

  it('opens and closes when the app writes the path', async () => {
    const {processor} = mount(components(), {ui: {invite: false}});
    expect(state()).toBe('closed');
    await set(processor, '/ui/invite', true);
    await waitFor(() => expect(state()).toBe('open'));
    await set(processor, '/ui/invite', false);
    await waitFor(() => expect(state()).toBe('closed'));
  });

  it('writes true when the trigger opens it, and false on Escape and on the close button', async () => {
    const {processor} = mount(components(), {ui: {invite: false}});
    await userEvent.click(screen.getByRole('button', {name: 'Invite someone'}));
    await waitFor(() => expect(modelValue(processor, '/ui/invite')).toBe(true));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(modelValue(processor, '/ui/invite')).toBe(false));
    await userEvent.click(screen.getByRole('button', {name: 'Invite someone'}));
    await userEvent.click(await screen.findByRole('button', {name: 'Close'}));
    await waitFor(() => expect(modelValue(processor, '/ui/invite')).toBe(false));
    expect(state()).toBe('closed');
  });

  it('stays open after an action Button is pressed: closing is left to whoever owns the path', async () => {
    const {processor, actions} = mount(components(), {ui: {invite: true}});
    await userEvent.click(await screen.findByRole('button', {name: 'Send'}));
    await waitFor(() => expect(actions).toHaveLength(1));
    expect(state()).toBe('open');
    expect(modelValue(processor, '/ui/invite')).toBe(true);
    await set(processor, '/ui/invite', false);
    await waitFor(() => expect(state()).toBe('closed'));
  });

  it('opens from a literal true and can still be closed by the user', async () => {
    mount(components().map(c => (c.id === 'root' ? {...c, open: true} : c)));
    await waitFor(() => expect(state()).toBe('open'));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(state()).toBe('closed'));
  });
});

describe('useCloseOverlay', () => {
  // An app's own component, e.g. a form that closes its Dialog once its command succeeds.
  const CloserApi = {
    name: 'Closer',
    schema: z
      .object({...COMMON})
      .strict()
      .describe('Closes the overlay it is in.'),
  };
  const Closer = createComponentImplementation(CloserApi, () => {
    const close = useCloseOverlay();
    return close ? (
      <button type="button" onClick={close}>
        Done
      </button>
    ) : (
      <span>No overlay</span>
    );
  });
  const EXT_ID = 'https://example.test/chakra/closer/v1';
  const extDef = defineChakraCatalog({id: EXT_ID, extensions: [{name: 'closer', apis: [CloserApi], instructions: ''}]});
  const extCatalog = createChakraCatalog(extDef, [{name: 'closer', implementations: [Closer]}]);
  const mountExt = (components: A2uiComponent[]) =>
    renderMessages(surface(components, {}, EXT_ID), {catalog: extCatalog});

  it.each(['Dialog', 'Drawer'])('lets content inside a %s close it, and sends nothing', async component => {
    const {actions} = mountExt([
      {id: 'root', component, trigger: 'open', title: 'Edit order', child: 'closer'},
      {id: 'open', component: 'Button', label: 'Edit'},
      {id: 'closer', component: 'Closer'},
    ]);
    await userEvent.click(screen.getByRole('button', {name: 'Edit'}));
    const overlay = await screen.findByRole('dialog');
    await userEvent.click(screen.getByRole('button', {name: 'Done'}));
    await waitFor(() => expect(overlay.getAttribute('data-state')).toBe('closed'));
    expect(actions).toEqual([]);
  });

  it('writes false to a bound open path', async () => {
    const {processor} = mountExt([
      {
        id: 'root',
        component: 'Dialog',
        trigger: 'open',
        title: 'Edit order',
        child: 'closer',
        open: {'@path': '/ui/edit'},
      },
      {id: 'open', component: 'Button', label: 'Edit'},
      {id: 'closer', component: 'Closer'},
    ]);
    await userEvent.click(screen.getByRole('button', {name: 'Edit'}));
    await userEvent.click(await screen.findByRole('button', {name: 'Done'}));
    await waitFor(() => expect(modelValue(processor, '/ui/edit')).toBe(false));
  });

  it('gives nothing to content outside an overlay', () => {
    mountExt([{id: 'root', component: 'Closer'}]);
    expect(screen.getByText('No overlay')).toBeTruthy();
  });

  it('closes the innermost overlay when one opens another', async () => {
    mountExt([
      {id: 'root', component: 'Dialog', trigger: 'open', title: 'Outer', child: 'inner'},
      {id: 'open', component: 'Button', label: 'Open outer'},
      {id: 'inner', component: 'Drawer', trigger: 'openInner', title: 'Inner', child: 'closer'},
      {id: 'openInner', component: 'Button', label: 'Open inner'},
      {id: 'closer', component: 'Closer'},
    ]);
    await userEvent.click(screen.getByRole('button', {name: 'Open outer'}));
    const outer = await screen.findByRole('dialog', {name: 'Outer'});
    await userEvent.click(screen.getByRole('button', {name: 'Open inner'}));
    const inner = await screen.findByRole('dialog', {name: 'Inner'});
    await userEvent.click(screen.getByRole('button', {name: 'Done'}));
    await waitFor(() => expect(inner.getAttribute('data-state')).toBe('closed'));
    expect(outer.getAttribute('data-state')).toBe('open');
  });
});

describe('Drawer placement', () => {
  const drawer = (placement?: string): A2uiComponent[] => [
    {
      id: 'root',
      component: 'Drawer',
      trigger: 'open',
      title: 'Filters',
      child: 'body',
      ...(placement ? {placement} : {}),
    },
    {id: 'open', component: 'Button', label: 'Open'},
    {id: 'body', component: 'Text', text: 'Body'},
  ];

  /** The generated style class of the open drawer: it differs per placement, since the edge is a style variant. */
  async function styleClass(placement?: string): Promise<string> {
    mount(drawer(placement));
    await userEvent.click(screen.getByRole('button', {name: 'Open'}));
    const content = (await screen.findByRole('dialog')).className;
    cleanup();
    return content;
  }

  it('slides in from the end by default and from the edge named otherwise', async () => {
    const [none, end, start, bottom] = [
      await styleClass(),
      await styleClass('end'),
      await styleClass('start'),
      await styleClass('bottom'),
    ];
    expect(none).toBe(end);
    expect(new Set([end, start, bottom]).size).toBe(3);
  });
});

describe('Breadcrumb', () => {
  const trail = [
    {label: 'Home', action: {event: {name: 'home', context: {}}}},
    {label: 'Orders', action: {event: {name: 'orders', context: {id: {'@path': '/id'}}}}},
    {label: 'Order 1042'},
  ];

  it('makes earlier items with an action buttons and the last item the current page', () => {
    mount([{id: 'root', component: 'Breadcrumb', items: trail}], {id: '1042'});
    expect(screen.getByRole('button', {name: 'Home'})).toBeTruthy();
    expect(screen.getByRole('button', {name: 'Orders'})).toBeTruthy();
    expect(screen.queryByRole('button', {name: 'Order 1042'})).toBeNull();
    const current = screen.getByText('Order 1042');
    expect(current.getAttribute('aria-current')).toBe('page');
  });

  it("resolves @path references in an item's action context", async () => {
    const {actions} = mount([{id: 'root', component: 'Breadcrumb', items: trail}], {id: '1042'});
    await userEvent.click(screen.getByRole('button', {name: 'Orders'}));
    await waitFor(() => expect(actions).toHaveLength(1));
    expect(actions[0]).toMatchObject({name: 'orders', context: {id: '1042'}});
    await userEvent.click(screen.getByRole('button', {name: 'Home'}));
    await waitFor(() => expect(actions).toHaveLength(2));
    expect(actions[1]).toMatchObject({name: 'home'});
  });

  it("runs an item's function call, such as openUrl, and sends nothing to the agent", async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    try {
      const withCall = [
        {label: 'Docs', action: {functionCall: {call: 'openUrl', args: {url: 'https://example.com/docs'}}}},
        {label: 'Here'},
      ];
      const {actions} = mount([{id: 'root', component: 'Breadcrumb', items: withCall}]);
      expect(open).not.toHaveBeenCalled();
      await userEvent.click(screen.getByRole('button', {name: 'Docs'}));
      await waitFor(() => expect(open).toHaveBeenCalledTimes(1));
      expect(open.mock.calls[0]?.[0]).toBe('https://example.com/docs');
      expect(actions).toHaveLength(0);
    } finally {
      open.mockRestore();
    }
  });

  it('shows an earlier item without an action as plain text', () => {
    mount([{id: 'root', component: 'Breadcrumb', items: [{label: 'Shop'}, {label: 'Cart'}]}]);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('Shop')).toBeTruthy();
    expect(screen.getByText('Cart').getAttribute('aria-current')).toBe('page');
  });

  it('reads items from a binding and skips malformed entries', () => {
    mount([{id: 'root', component: 'Breadcrumb', items: {'@path': '/trail'}}], {
      trail: [null, {label: ''}, 4, {label: 'Home'}, {label: 'Here'}],
    });
    expect(screen.getByText('Home')).toBeTruthy();
    expect(screen.getByText('Here').getAttribute('aria-current')).toBe('page');
  });
});

describe('Pagination', () => {
  const pager = (extra: Record<string, unknown> = {}): A2uiComponent[] => [
    {
      id: 'root',
      component: 'Pagination',
      value: {'@path': '/page'},
      total: 50,
      pageSize: 10,
      action: {event: {name: 'page', context: {p: {'@path': '/page'}}}},
      ...extra,
    },
  ];

  it('writes the chosen page first, then sends the action with it in context', async () => {
    const {actions, processor} = mount(pager(), {page: 1});
    const seen = valuesWhenSent(processor, '/page');
    await userEvent.click(screen.getByRole('button', {name: 'Page 3'}));
    expect(modelValue(processor, '/page')).toBe(3);
    expect(seen).toEqual([3]);
    await waitFor(() => expect(actions).toHaveLength(1));
    expect(actions[0]).toMatchObject({name: 'page', context: {p: 3}});
  });

  it('steps with the previous and next buttons', async () => {
    const {processor} = mount(pager(), {page: 2});
    await userEvent.click(screen.getByRole('button', {name: 'Next page'}));
    expect(modelValue(processor, '/page')).toBe(3);
    await userEvent.click(screen.getByRole('button', {name: 'Previous page'}));
    expect(modelValue(processor, '/page')).toBe(2);
  });

  it('works without an action', async () => {
    const {actions, processor} = mount(pager({action: undefined}), {page: 1});
    await userEvent.click(screen.getByRole('button', {name: 'Page 2'}));
    expect(modelValue(processor, '/page')).toBe(2);
    expect(actions).toEqual([]);
  });

  it('renders nothing when total is 0', () => {
    const {container} = mount(pager({total: 0}), {page: 1});
    expect(container.querySelector('nav')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('follows the model back to a page it held before, after the user moved', async () => {
    const {processor} = mount(pager(), {page: 1});
    await userEvent.click(screen.getByRole('button', {name: 'Page 2'}));
    expect(screen.getByRole('button', {name: 'Page 2'}).getAttribute('aria-current')).toBe('page');
    // The agent resets the page, say after a filter change.
    await act(() => {
      processor.model.surfacesMap.get('s1')!.dataModel.set('/page', 1);
    });
    expect(screen.getByRole('button', {name: 'Page 1'}).getAttribute('aria-current')).toBe('page');
  });

  it('keeps the chosen page when its value is a literal, which nothing writes', async () => {
    mount(pager({value: 1}));
    await userEvent.click(screen.getByRole('button', {name: 'Page 3'}));
    expect(screen.getByRole('button', {name: 'Page 3'}).getAttribute('aria-current')).toBe('page');
  });

  it('defaults pageSize to 10 and marks the current page', () => {
    mount(pager({pageSize: undefined, total: 25}), {page: 2});
    expect(screen.getByRole('button', {name: 'Page 3'})).toBeTruthy();
    expect(screen.queryByRole('button', {name: 'Page 4'})).toBeNull();
    expect(screen.getByRole('button', {name: 'Page 2'}).getAttribute('aria-current')).toBe('page');
  });
});

describe('samples', () => {
  type Sample = {title: string; messages: unknown[]};
  const dir = join(import.meta.dirname, '../../samples/chakra');
  const toThisCatalog = (m: unknown) =>
    typeof m === 'object' && m !== null && 'createSurface' in m
      ? {...m, createSurface: {...(m as {createSurface: object}).createSurface, catalogId: ID}}
      : m;
  let errorSpy: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => errorSpy.mockRestore());

  it.each([...FAMILIES.overlays.apis, ...FAMILIES.navigation.apis].map(a => a.name))(
    '%s has at least two samples that render without console errors',
    async name => {
      const samples = JSON.parse(readFileSync(join(dir, `${name}.json`), 'utf8')) as Sample[];
      expect(samples.length).toBeGreaterThanOrEqual(2);
      for (const sample of samples) {
        expect(() => renderMessages(sample.messages.map(toThisCatalog), {catalog}), sample.title).not.toThrow();
        await act(async () => {});
        cleanup();
      }
      expect(errorSpy.mock.calls).toEqual([]);
    },
  );
});

describe('a chooser in a Dialog', () => {
  // Its list is portalled into the dialog: from the page's body, a pick after an Escape counted as a click outside, and
  // in jsdom (no animation events) the dismissed dialog stayed on screen, unclickable.
  it.each([
    ['Select', ''],
    ['MultiSelect', []],
  ])('%s: Escape, reopen and pick leave the dialog open and clickable', async (component, empty) => {
    const user = userEvent.setup();
    const {actions} = mount(
      [
        {id: 'root', component: 'Dialog', trigger: 'open', title: 'On my way', child: 'form'},
        {id: 'open', component: 'Button', label: 'Open'},
        {id: 'form', component: 'Column', children: ['drive', 'go']},
        {
          id: 'drive',
          component,
          label: 'Drive',
          options: [
            {label: 'About 15 minutes', value: '15'},
            {label: 'About 30 minutes', value: '30'},
          ],
          value: {'@path': '/d'},
        },
        {id: 'go', component: 'Button', label: 'Send text', action: {event: {name: 'send', context: {}}}},
      ],
      {d: empty},
    );
    await user.click(screen.getByRole('button', {name: 'Open'}));
    const dialog = await screen.findByRole('dialog', {name: 'On my way'});
    const box = screen.getByRole('combobox', {name: 'Drive'});
    await user.click(box);
    expect(dialog.contains(await screen.findByRole('option', {name: 'About 30 minutes'}))).toBe(true);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(box.getAttribute('aria-expanded')).toBe('false'));
    await user.click(box);
    await user.click(await screen.findByRole('option', {name: 'About 30 minutes'}));
    await user.click(screen.getByRole('button', {name: 'Send text'}));
    expect(dialog.getAttribute('data-state')).toBe('open');
    expect(actions).toHaveLength(1);
  });
});

describe('popups inside an overlay', () => {
  it("opens a Menu's list inside the Dialog it is in", async () => {
    const user = userEvent.setup();
    mount([
      {id: 'root', component: 'Dialog', trigger: 'open', title: 'Job', child: 'menu'},
      {id: 'open', component: 'Button', label: 'Open'},
      {id: 'menu', component: 'Menu', label: 'More', items: [{label: 'Archive', action: {event: {name: 'archive'}}}]},
    ]);
    await user.click(screen.getByRole('button', {name: 'Open'}));
    const dialog = await screen.findByRole('dialog', {name: 'Job'});
    await user.click(screen.getByRole('button', {name: 'More'}));
    expect(dialog.contains(await screen.findByRole('menuitem', {name: 'Archive'}))).toBe(true);
  });

  /** An app's own Chakra dialog around a surface, providing the overlay's content as the package's guide says. */
  function OwnDialog({children}: Readonly<{children: ReactNode}>) {
    const content = useRef<HTMLDivElement>(null);
    return (
      <Dialog.Root open>
        <Dialog.Positioner>
          <Dialog.Content ref={content} aria-label="Own dialog">
            <OverlayContentContext.Provider value={content}>{children}</OverlayContentContext.Provider>
          </Dialog.Content>
        </Dialog.Positioner>
      </Dialog.Root>
    );
  }

  it("opens a Select's list inside an app's own Dialog that provides OverlayContentContext", async () => {
    const user = userEvent.setup();
    renderMessages(
      surface(
        [
          {
            id: 'root',
            component: 'Select',
            label: 'Drive',
            options: [{label: 'About 30 minutes', value: '30'}],
            value: {'@path': '/d'},
          },
        ],
        {d: ''},
        ID,
      ),
      {catalog, wrap: surfaces => <OwnDialog>{surfaces}</OwnDialog>},
    );
    const dialog = screen.getByRole('dialog', {name: 'Own dialog'});
    await user.click(screen.getByRole('combobox', {name: 'Drive'}));
    expect(dialog.contains(await screen.findByRole('option', {name: 'About 30 minutes'}))).toBe(true);
  });
});

describe('a date in a Dialog', () => {
  it('opens its calendar inside the Dialog, and a pick leaves the Dialog open', async () => {
    const user = userEvent.setup();
    const {processor} = mount(
      [
        {id: 'root', component: 'Dialog', trigger: 'open', title: 'Book', child: 'when'},
        {id: 'open', component: 'Button', label: 'Open'},
        {id: 'when', component: 'DateTimeInput', label: 'Day', value: {'@path': '/d'}},
      ],
      {d: '2026-12-03'},
    );
    await user.click(screen.getByRole('button', {name: 'Open'}));
    const dialog = await screen.findByRole('dialog', {name: 'Book'});
    await user.click(dialog.querySelector<HTMLElement>('[data-scope="date-picker"][data-part="trigger"]')!);
    const content = await waitFor(() => {
      const c = document.querySelector<HTMLElement>('[data-scope="date-picker"][data-part="content"]');
      expect(c).not.toBeNull();
      return c!;
    });
    expect(dialog.contains(content)).toBe(true);
    const day = [...content.querySelectorAll<HTMLElement>('[data-part="table-cell-trigger"]')].find(
      c => c.textContent === '15' && !c.hasAttribute('data-outside-range'),
    )!;
    await user.click(day);
    expect(processor.model.surfacesMap.get('s1')!.dataModel.get('/d')).toBe('2026-12-15');
    expect(dialog.getAttribute('data-state')).toBe('open');
  });
});
