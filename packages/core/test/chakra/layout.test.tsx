import {afterEach, describe, expect, it} from 'vitest';
import {act, cleanup, screen, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {createComponentImplementation} from '@a2ui/react';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';
import {z} from 'zod';
import {FAMILIES, defineChakraCatalog} from '../../src/catalog/index';
import type {A2uiComponent} from '../../src/catalog/index';
import {createChakraCatalog} from '../../src/create-catalog';
import {FAMILY_UI} from '../../src/chakra/index';
import {checkRules, renderMessages, surface} from '../../src/testing';

afterEach(cleanup);

const ID = 'https://example.test/chakra/layout/v1';
// The inputs family (Button) does not exist yet, so a stand-in extension component supplies a button for Card's actions.
const PressApi = {name: 'Press', schema: z.object({label: C.DynamicString}).strict()};
const Press = createComponentImplementation(PressApi, ({props}) => (
  <button type="button">{String(props.label)}</button>
));
const LooseApi = {name: 'Loose', schema: z.object({text: C.DynamicString}).passthrough()};
const Loose = createComponentImplementation(LooseApi, ({props}) => <p>{String(props.text)}</p>);
const def = defineChakraCatalog({id: ID, extensions: [{name: 'press', apis: [PressApi, LooseApi]}]});
const catalog = createChakraCatalog(def, [{name: 'press', implementations: [Press, Loose]}]);
const ancestors = (el: HTMLElement): HTMLElement[] =>
  el.parentElement ? [el.parentElement, ...ancestors(el.parentElement)] : [];
const mount = (components: A2uiComponent[], model: Record<string, unknown> = {}) =>
  renderMessages(surface(components, model, ID), {catalog});
const settle = () => act(async () => {}); // Text renders its markdown asynchronously

const texts = (n: number) => Array.from({length: n}, (_, i) => ({id: `t${i}`, component: 'Text', text: `Item ${i}`}));
const gapPx = (el: Element) => Number.parseFloat(getComputedStyle(el).gap);

describe('layout family', () => {
  it('registers every layout component with an implementation', () => {
    const names = ['Row', 'Column', 'Grid', 'Card', 'Tabs', 'Accordion', 'Divider'];
    expect(FAMILIES.layout.apis.map(a => a.name)).toEqual(names);
    expect(FAMILY_UI.layout.map(i => i.name)).toEqual(names);
    expect(FAMILIES.layout.instructions).not.toBe('');
  });

  it('passes the rules check together with the text family', () => {
    expect(checkRules([...FAMILIES.layout.apis, ...FAMILIES.text.apis])).toEqual([]);
  });
});

describe('Row and Column', () => {
  it.each(['Row', 'Column'])('%s: a larger gap renders a larger spacing step', component => {
    const flexOf = (container: HTMLElement) => container.querySelector('[data-a2ui-layout]') as HTMLElement;
    const {container: small} = mount([{id: 'root', component, gap: 'sm', children: ['t0', 't1']}, ...texts(2)]);
    const sm = gapPx(flexOf(small));
    cleanup();
    const {container: large} = mount([{id: 'root', component, gap: 'lg', children: ['t0', 't1']}, ...texts(2)]);
    expect(gapPx(flexOf(large))).toBeGreaterThan(sm);
  });

  it.each(['Row', 'Column'])('%s: renders a templated child list once per data item', async component => {
    mount(
      [
        {id: 'root', component, children: {componentId: 'tile', path: '/people'}},
        {id: 'tile', component: 'Text', text: {'@path': 'name'}},
      ],
      {people: [{name: 'Ada'}, {name: 'Grace'}, {name: 'Linus'}]},
    );
    await settle();
    for (const name of ['Ada', 'Grace', 'Linus']) expect(screen.getAllByText(name)).toHaveLength(1);
  });

  it.each(['Row', 'Column'])('%s: renders fixed children', async component => {
    mount([{id: 'root', component, align: 'center', justify: 'spaceBetween', children: ['t0', 't1']}, ...texts(2)]);
    await settle();
    expect(screen.getByText('Item 0')).toBeTruthy();
    expect(screen.getByText('Item 1')).toBeTruthy();
  });
});

describe('weight', () => {
  // The nearest ancestor-or-self with a flex-grow or min-width, which is the weighted wrapper when there is one.
  const styleOf = (text: string, prop: 'flexGrow' | 'flexBasis' | 'minWidth' | 'minHeight') => {
    for (
      let el: HTMLElement | null = screen.getByText(text);
      el && el.dataset.a2uiLayout === undefined;
      el = el.parentElement
    ) {
      const v = getComputedStyle(el)[prop];
      if (v !== '' && v !== '0' && v !== 'auto') return v;
    }
    return undefined;
  };

  it.each(['Row', 'Column'])('%s: a weighted child grows by that factor, with a zero basis', async component => {
    mount([
      {id: 'root', component, children: ['a', 'b']},
      {id: 'a', component: 'Text', text: 'Narrow', weight: 1},
      {id: 'b', component: 'Text', text: 'Wide', weight: 2},
    ]);
    await settle();
    expect(styleOf('Narrow', 'flexGrow')).toBe('1');
    expect(styleOf('Wide', 'flexGrow')).toBe('2');
  });

  it('keeps the minimum size on the main axis at zero so a weighted child can shrink', async () => {
    mount([
      {id: 'root', component: 'Row', children: ['a']},
      {id: 'a', component: 'Text', text: 'Only', weight: 1},
    ]);
    await settle();
    expect(styleOf('Only', 'flexGrow')).toBe('1');
    const wrapper = screen.getByText('Only').closest('[class]') as HTMLElement;
    const grower = [wrapper, ...ancestors(wrapper)].find(el => getComputedStyle(el).flexGrow === '1') as HTMLElement;
    expect(getComputedStyle(grower).minWidth).toBe('0px');
    expect(getComputedStyle(grower).flexBasis).toMatch(/^0(px|%)$/);
  });

  // The wrapper is the row's flex item, so it stretches across the row; as a one-cell grid it stretches the child with
  // it, so weighted Cards side by side are as tall as each other. A row aligned to start leaves each its own height.
  it.each(['Row', 'Column'])('%s: a weighted child fills its flex item', async component => {
    mount([
      {id: 'root', component, children: ['a', 'b']},
      {id: 'a', component: 'Card', child: 'ta', weight: 2},
      {id: 'ta', component: 'Text', text: 'Details'},
      {id: 'b', component: 'Card', child: 'tb', weight: 1},
      {id: 'tb', component: 'Text', text: 'Totals'},
    ]);
    await settle();
    // The row's flex item holding `text`: the ancestor whose parent is the layout.
    const grower = (text: string) =>
      ancestors(screen.getByText(text)).find(el => el.parentElement?.dataset.a2uiLayout !== undefined) as HTMLElement;
    for (const text of ['Details', 'Totals']) expect(getComputedStyle(grower(text)).display).toBe('grid');
  });

  // A catalog's schemas reject these, so a stand-in component with a permissive schema carries them to the layout.
  it.each([0, -1, 'heavy', null])('ignores a weight of %j', async weight => {
    mount([
      {id: 'root', component: 'Column', children: ['a']},
      {id: 'a', component: 'Loose', text: 'Plain', weight},
    ]);
    await settle();
    expect(styleOf('Plain', 'flexGrow')).toBeUndefined();
  });

  it('still renders a templated child list', async () => {
    mount(
      [
        {id: 'root', component: 'Row', children: {componentId: 'tile', path: '/people'}},
        {id: 'tile', component: 'Text', text: {'@path': 'name'}, weight: 1},
      ],
      {people: [{name: 'Ada'}, {name: 'Grace'}]},
    );
    await settle();
    expect(screen.getAllByText('Ada')).toHaveLength(1);
    expect(screen.getAllByText('Grace')).toHaveLength(1);
  });
});

// An input fills its line, so two in a Row would stack. Unweighted inputs in a row share it instead, each at least as
// wide as a Grid column, and wrap onto the next line only when the row is narrower than that.
describe('inputs in a Row', () => {
  /** The flex item of the row that holds `el`: the ancestor whose parent is the layout. */
  const itemOf = (el: HTMLElement): HTMLElement =>
    [el, ...ancestors(el)].find(a => a.parentElement?.dataset.a2uiLayout !== undefined) as HTMLElement;
  const field = (label: string) => screen.getByLabelText(label);

  // Every input in a row grows from nothing, so weights compare: an unweighted input counts as weight 1. The minimum
  // width, a Grid column's (or the row's own, when narrower), is where the row wraps.
  const MIN = ['min(14rem, 100%)', 'min(224px, 100%)']; // jsdom resolves the rem

  it('share the row equally, each at least as wide as a Grid column', async () => {
    mount([
      {id: 'root', component: 'Row', children: ['city', 'zip']},
      {id: 'city', component: 'TextField', label: 'City', value: {'@path': '/city'}},
      {id: 'zip', component: 'TextField', label: 'Postal code', value: {'@path': '/zip'}},
    ]);
    await settle();
    for (const label of ['City', 'Postal code']) {
      const item = getComputedStyle(itemOf(field(label)));
      expect(item.flexGrow).toBe('1');
      expect(item.flexShrink).toBe('1');
      expect(item.flexBasis).toMatch(/^0(px|%)?$/);
      expect(MIN).toContain(item.minWidth);
    }
  });

  it('give a weighted input its weight against unweighted ones, from the same start', async () => {
    mount([
      {id: 'root', component: 'Row', children: ['item', 'date']},
      {id: 'item', component: 'TextField', label: 'New item', value: {'@path': '/item'}, weight: 2},
      {id: 'date', component: 'TextField', label: 'Due', value: {'@path': '/due'}},
    ]);
    await settle();
    const weighted = getComputedStyle(itemOf(field('New item')));
    const plain = getComputedStyle(itemOf(field('Due')));
    expect([weighted.flexGrow, plain.flexGrow]).toEqual(['2', '1']);
    expect(weighted.flexBasis).toBe(plain.flexBasis);
    expect(MIN).toContain(weighted.minWidth);
  });

  // Chakra's NumberInput takes its own natural width; it fills its field, as a text box does, so it shares the row too.
  it('lets a NumberInput fill its share, as a TextField does', async () => {
    mount([
      {id: 'root', component: 'Row', children: ['mins', 'name']},
      {id: 'mins', component: 'NumberInput', label: 'Estimate (minutes)', value: {'@path': '/mins'}},
      {id: 'name', component: 'TextField', label: 'Name', value: {'@path': '/name'}},
    ]);
    await settle();
    const root = document.querySelector('[data-scope="number-input"][data-part="root"]') as HTMLElement;
    expect(getComputedStyle(root).width).toBe('100%');
  });

  // A Slider has no width of its own: unless it fills its field, its track collapses to nothing.
  it('lets a Slider fill its field', async () => {
    mount([
      {id: 'root', component: 'Row', children: ['vol']},
      {id: 'vol', component: 'Slider', label: 'Volume', min: 0, max: 10, value: {'@path': '/vol'}},
    ]);
    await settle();
    const root = document.querySelector('[data-scope="slider"][data-part="root"]') as HTMLElement;
    expect(getComputedStyle(root).width).toBe('100%');
  });

  // A Checkbox or Switch has its label beside it, not above, so at the top of the row it would sit level with the other
  // inputs' labels. Its field sits at the foot of the row, as theirs end, and its control row is as tall as an input box,
  // with the control centred in it: the control lines up with their boxes whatever sits under each field.
  it.each([
    ['Checkbox', 'checkbox'],
    ['Switch', 'switch'],
  ])('lines a %s up with the input boxes beside it', async (component, scope) => {
    mount([
      {id: 'root', component: 'Row', children: ['phone', 'texts']},
      {id: 'phone', component: 'TextField', label: 'Phone', value: {'@path': '/phone'}},
      {id: 'texts', component, label: 'Send texts', value: {'@path': '/texts'}},
    ]);
    await settle();
    expect(getComputedStyle(itemOf(field('Send texts'))).alignSelf).toBe('flex-end');
    expect(getComputedStyle(itemOf(field('Phone'))).alignSelf).not.toBe('flex-end');
    const control = document.querySelector(`[data-scope="${scope}"][data-part="root"]`) as HTMLElement;
    expect(['2.5rem', '40px']).toContain(getComputedStyle(control).minHeight);
    expect(getComputedStyle(control).alignItems).toBe('center');
  });

  it('keeps an explicit weight', async () => {
    mount([
      {id: 'root', component: 'Row', children: ['city', 'zip']},
      {id: 'city', component: 'TextField', label: 'City', value: {'@path': '/city'}, weight: 3},
      {id: 'zip', component: 'TextField', label: 'Postal code', value: {'@path': '/zip'}},
    ]);
    await settle();
    expect(getComputedStyle(itemOf(field('City'))).flexGrow).toBe('3');
    expect(getComputedStyle(itemOf(field('City'))).flexBasis).toMatch(/^0(px|%)?$/);
  });

  it('leaves a Button in the same row at its own width', async () => {
    mount([
      {id: 'root', component: 'Row', children: ['city', 'go']},
      {id: 'city', component: 'TextField', label: 'City', value: {'@path': '/city'}},
      {id: 'go', component: 'Button', label: 'Search'},
    ]);
    await settle();
    expect(['', '0']).toContain(getComputedStyle(itemOf(screen.getByRole('button', {name: 'Search'}))).flexGrow);
  });

  it('leaves inputs in a Column alone', async () => {
    mount([
      {id: 'root', component: 'Column', children: ['city']},
      {id: 'city', component: 'TextField', label: 'City', value: {'@path': '/city'}},
    ]);
    await settle();
    expect(['', '0']).toContain(getComputedStyle(itemOf(field('City'))).flexGrow);
  });
});

describe('Grid', () => {
  const gridOf = (container: HTMLElement) => container.querySelector<HTMLElement>('[data-a2ui-grid]') as HTMLElement;

  it('a larger gap renders a larger spacing step', () => {
    const {container: small} = mount([{id: 'root', component: 'Grid', gap: 'sm', children: ['t0']}, ...texts(1)]);
    const sm = gapPx(gridOf(small));
    cleanup();
    const {container: large} = mount([{id: 'root', component: 'Grid', gap: 'lg', children: ['t0']}, ...texts(1)]);
    expect(gapPx(gridOf(large))).toBeGreaterThan(sm);
  });

  it('renders a templated child list once per data item', async () => {
    mount(
      [
        {id: 'root', component: 'Grid', children: {componentId: 'tile', path: '/people'}},
        {id: 'tile', component: 'Text', text: {'@path': 'name'}},
      ],
      {people: [{name: 'Ada'}, {name: 'Grace'}]},
    );
    await settle();
    expect(screen.getAllByText('Ada')).toHaveLength(1);
    expect(screen.getAllByText('Grace')).toHaveLength(1);
  });

  it('defaults to two columns', () => {
    const {container} = mount([{id: 'root', component: 'Grid', children: ['t0']}, ...texts(1)]);
    expect(gridOf(container).dataset.columns).toBe('2');
  });

  it('caps the columns with a container-sized auto-fill template', () => {
    const {container} = mount([{id: 'root', component: 'Grid', columns: 4, children: ['t0']}, ...texts(1)]);
    expect(gridOf(container).dataset.columns).toBe('4');
    const css = [...document.styleSheets].flatMap(sheet => [...sheet.cssRules].map(rule => rule.cssText)).join('\n');
    expect(css).toContain('repeat(auto-fill, minmax(max(14rem, calc((100% - 3 * var(--chakra-spacing-3)) / 4)), 1fr))');
  });

  it('rejects columns outside 2-4 in the schema', () => {
    const schema = FAMILIES.layout.apis.find(a => a.name === 'Grid')!.schema;
    expect(schema.safeParse({children: [], columns: 3}).success).toBe(true);
    expect(schema.safeParse({children: [], columns: 5}).success).toBe(false);
    expect(schema.safeParse({children: [], columns: 1}).success).toBe(false);
  });
});

describe('Card', () => {
  const card = (extra: Record<string, unknown>): A2uiComponent[] => [
    {id: 'root', component: 'Card', child: 'body', ...extra},
    {id: 'body', component: 'Text', text: 'Card body'},
    {id: 'ok', component: 'Press', label: 'Approve'},
  ];

  it('renders title, description, child and the actions in the footer', async () => {
    mount(card({title: 'Order 42', description: 'Placed today', actions: ['ok']}));
    await settle();
    expect(screen.getByRole('heading', {name: 'Order 42'})).toBeTruthy();
    expect(screen.getByText('Placed today')).toBeTruthy();
    expect(screen.getByText('Card body')).toBeTruthy();
    expect(screen.getByRole('button', {name: 'Approve'})).toBeTruthy();
  });

  it('renders no header without a title or description', async () => {
    mount(card({}));
    await settle();
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getByText('Card body')).toBeTruthy();
  });

  const follows = (a: Node, b: Node) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
  const cssOf = (el: Element): string => {
    const classes = [...el.classList];
    return [...document.styleSheets]
      .flatMap(sheet => [...sheet.cssRules])
      .filter(rule => classes.some(c => rule.cssText.includes(`.${c}`)))
      .map(rule => rule.cssText)
      .join('\n');
  };
  const rootOf = () => screen.getByText('Card body').closest('.chakra-card__root')!;

  it('puts the actions in the title row for the header placement', async () => {
    mount(card({title: 'Order 42', actions: ['ok'], actionsPlacement: 'header'}));
    await settle();
    const title = screen.getByRole('heading', {name: 'Order 42'});
    const button = screen.getByRole('button', {name: 'Approve'});
    const body = screen.getByText('Card body');
    expect(follows(title, button)).toBe(true);
    expect(follows(button, body)).toBe(true);
    expect(ancestors(title).some(a => a.contains(button) && !a.contains(body))).toBe(true);
  });

  it('still puts header actions before the content without a title', async () => {
    mount(card({actions: ['ok'], actionsPlacement: 'header'}));
    await settle();
    expect(follows(screen.getByRole('button', {name: 'Approve'}), screen.getByText('Card body'))).toBe(true);
  });

  it('keeps the actions after the content by default', async () => {
    mount(card({title: 'Order 42', actions: ['ok']}));
    await settle();
    expect(follows(screen.getByText('Card body'), screen.getByRole('button', {name: 'Approve'}))).toBe(true);
  });

  it('borders the card in the palette of its tone, and leaves neutral and no tone alone', async () => {
    mount(card({tone: 'warning'}));
    await settle();
    expect(cssOf(rootOf())).toMatch(/orange/);
    cleanup();
    mount(card({tone: 'neutral'}));
    await settle();
    const neutral = cssOf(rootOf());
    expect(neutral).not.toMatch(/orange|gray\.emphasized/);
    cleanup();
    mount(card({}));
    await settle();
    expect(cssOf(rootOf())).toBe(neutral);
  });

  it('follows a tone rule list like a Badge does', async () => {
    const tone = [{if: {'@path': '/late'}, then: 'error'}, {then: 'success'}];
    mount(card({tone}), {late: true});
    await settle();
    expect(cssOf(rootOf())).toMatch(/red/);
    cleanup();
    mount(card({tone}), {late: false});
    await settle();
    expect(cssOf(rootOf())).toMatch(/green/);
  });

  it('rejects an unknown actionsPlacement', () => {
    const schema = FAMILIES.layout.apis.find(a => a.name === 'Card')!.schema;
    expect(schema.safeParse({child: 'b', actionsPlacement: 'header'}).success).toBe(true);
    expect(schema.safeParse({child: 'b', actionsPlacement: 'side'}).success).toBe(false);
  });
});

describe('Divider', () => {
  it('renders a separator in the chosen orientation', () => {
    mount([{id: 'root', component: 'Divider', orientation: 'vertical'}]);
    expect(screen.getByRole('separator').getAttribute('aria-orientation')).toBe('vertical');
    cleanup();
    mount([{id: 'root', component: 'Divider'}]);
    expect(screen.getByRole('separator', {hidden: true}).getAttribute('aria-orientation')).not.toBe('vertical');
  });
});

describe('Tabs', () => {
  const kids = [
    {id: 'a', component: 'Text', text: 'First body'},
    {id: 'b', component: 'Text', text: 'Second body'},
  ];

  it("reads items from a literal array and shows the chosen tab's child", async () => {
    mount([
      {
        id: 'root',
        component: 'Tabs',
        items: [
          {title: 'One', child: 'a'},
          {title: 'Two', child: 'b'},
        ],
      },
      ...kids,
    ]);
    await settle();
    expect(screen.getByRole('tab', {name: 'One'})).toBeTruthy();
    expect(screen.getByRole('tab', {name: 'Two'})).toBeTruthy();
    expect(within(screen.getByRole('tabpanel')).getByText('First body')).toBeTruthy();
  });

  // A child id read from the data model is never resolved to a component, so a bound list could only show empty panels.
  it('takes only a literal array: a binding is not accepted', () => {
    expect(
      FAMILIES.layout.apis.find(a => a.name === 'Tabs')!.schema.safeParse({items: {'@path': '/tabs'}}).success,
    ).toBe(false);
  });

  it('renders an empty tab list when there are no sections', async () => {
    mount([{id: 'root', component: 'Tabs', items: []}, ...kids]);
    await settle();
    expect(screen.queryAllByRole('tab')).toHaveLength(0);
  });
});

describe('Accordion', () => {
  const kids = [
    {id: 'a', component: 'Text', text: 'First body'},
    {id: 'b', component: 'Text', text: 'Second body'},
  ];

  it('reads items from a literal array', async () => {
    mount([
      {
        id: 'root',
        component: 'Accordion',
        items: [
          {title: 'Shipping', child: 'a'},
          {title: 'Returns', child: 'b'},
        ],
      },
      ...kids,
    ]);
    await settle();
    expect(screen.getAllByRole('button').map(b => b.textContent)).toEqual(['Shipping', 'Returns']);
  });

  it('takes only a literal array: a binding is not accepted', () => {
    expect(
      FAMILIES.layout.apis.find(a => a.name === 'Accordion')!.schema.safeParse({items: {'@path': '/sections'}}).success,
    ).toBe(false);
  });

  it('opens a section when its heading is clicked', async () => {
    const {container} = mount([
      {id: 'root', component: 'Accordion', multiple: true, items: [{title: 'Shipping', child: 'a'}]},
      ...kids,
    ]);
    await settle();
    const item = container.querySelector('[data-scope="accordion"][data-part="item"]') as HTMLElement;
    expect(item.getAttribute('data-state')).toBe('closed');
    await userEvent.click(within(item).getByRole('button', {name: 'Shipping'}));
    expect(item.getAttribute('data-state')).toBe('open');
  });
});
