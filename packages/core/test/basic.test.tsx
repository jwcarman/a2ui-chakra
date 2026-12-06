import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {act, cleanup, screen, waitFor, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {basicCatalog} from '@a2ui/web_core/v1_0';
import {defineChakraCatalog} from '../src/catalog/index';
import {createChakraCatalog} from '../src/create-catalog';
import {renderMessages, surface} from '../src/testing';
import type {IconComponent} from '../src/icons';

afterEach(cleanup);

type Sample = {title: string; messages: unknown[]};
const samplesDir = join(import.meta.dirname, '../samples');
const sampleFiles = readdirSync(samplesDir)
  .filter(f => f.endsWith('.json'))
  .sort();
const readSamples = (file: string): Sample[] => JSON.parse(readFileSync(join(samplesDir, file), 'utf8')) as Sample[];

/** The value of `path` in surface s1's data model, read through the processor. */
function modelValue(processor: ReturnType<typeof renderMessages>['processor'], path: string): unknown {
  const s = processor.model.surfacesMap.get('s1');
  if (!s) throw new Error('surface s1 missing');
  return s.dataModel.get(path);
}

/** Present in the document and not inside a `hidden` region. */
const shown = (el: HTMLElement | null) =>
  el != null && el.closest('[hidden]') === null && getComputedStyle(el).display !== 'none';

describe('samples', () => {
  it('has one sample file per basic component', () => {
    expect(sampleFiles.map(f => f.replace(/\.json$/, ''))).toEqual([...basicCatalog.components.keys()].sort());
  });

  describe('render without throwing or console errors', () => {
    let errorSpy: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
      errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });
    afterEach(() => errorSpy.mockRestore());

    const cases = sampleFiles.flatMap(f => readSamples(f).map(s => [`${f} / ${s.title}`, s.messages] as const));
    it.each(cases)('%s', async (_name, messages) => {
      expect(() => renderMessages(messages)).not.toThrow();
      // Let the async Markdown render settle so errors from that phase are caught too.
      await act(async () => {});
      expect(errorSpy.mock.calls).toEqual([]);
    });
  });

  it('every sample has a title and messages, and every enum value of every prop appears in some sample', () => {
    // Collect the enum values of a zod (v3) schema node.
    const enumValues = (node: unknown): string[] => {
      const def = (node as {_def?: Record<string, unknown>})?._def;
      if (!def) return [];
      if (Array.isArray(def.values)) return def.values as string[];
      if (Array.isArray(def.options)) return (def.options as unknown[]).flatMap(enumValues);
      return [...enumValues(def.innerType), ...enumValues(def.schema)];
    };
    for (const [name, api] of basicCatalog.components) {
      const samples = readSamples(`${name}.json`);
      expect(samples.length, name).toBeGreaterThan(0);
      const used = new Map<string, Set<unknown>>();
      for (const sample of samples) {
        expect(typeof sample.title, name).toBe('string');
        expect(Array.isArray(sample.messages), name).toBe(true);
        for (const m of sample.messages as {createSurface?: {components: Record<string, unknown>[]}}[]) {
          for (const c of m.createSurface?.components ?? []) {
            if (c.component !== name) continue;
            for (const [k, v] of Object.entries(c)) used.set(k, (used.get(k) ?? new Set()).add(v));
          }
        }
      }
      const shape = (api.schema as unknown as {shape: Record<string, unknown>}).shape;
      for (const [prop, node] of Object.entries(shape)) {
        for (const value of enumValues(node)) expect(used.get(prop)?.has(value), `${name}.${prop}=${value}`).toBe(true);
      }
    }
  });
});

describe('Button', () => {
  it('dispatches its action event with context', async () => {
    const {actions} = renderMessages(
      surface([
        {id: 'root', component: 'Button', child: 't', action: {event: {name: 'ask', context: {q: 'hi'}}}},
        {id: 't', component: 'Text', text: 'Go'},
      ]),
    );
    await userEvent.click(await screen.findByRole('button', {name: 'Go'}));
    expect(actions).toHaveLength(1);
    expect(actions[0]).toMatchObject({name: 'ask', context: {q: 'hi'}});
  });
});

describe('input components write to the data model', () => {
  it('TextField', async () => {
    const {processor} = renderMessages(
      surface([{id: 'root', component: 'TextField', label: 'Name', value: {'@path': '/name'}}], {name: ''}),
    );
    await userEvent.type(screen.getByLabelText('Name'), 'Ada');
    expect(modelValue(processor, '/name')).toBe('Ada');
  });

  it('CheckBox', async () => {
    const {processor} = renderMessages(
      surface([{id: 'root', component: 'CheckBox', label: 'Agree', value: {'@path': '/agree'}}], {agree: false}),
    );
    await userEvent.click(screen.getByLabelText('Agree'));
    expect(modelValue(processor, '/agree')).toBe(true);
  });

  it('ChoicePicker (multiple selection)', async () => {
    const options = [
      {label: 'Alpha', value: 'a'},
      {label: 'Beta', value: 'b'},
      {label: 'Gamma', value: 'c'},
    ];
    const {processor} = renderMessages(
      surface(
        [
          {
            id: 'root',
            component: 'ChoicePicker',
            label: 'Pick',
            variant: 'multipleSelection',
            options,
            value: {'@path': '/picked'},
          },
        ],
        {picked: []},
      ),
    );
    await userEvent.click(await screen.findByText('Alpha'));
    await userEvent.click(screen.getByText('Gamma'));
    expect(modelValue(processor, '/picked')).toEqual(['a', 'c']);
  });

  it('ChoicePicker (mutually exclusive)', async () => {
    const options = [
      {label: 'Alpha', value: 'a'},
      {label: 'Beta', value: 'b'},
    ];
    const {processor} = renderMessages(
      surface(
        [
          {
            id: 'root',
            component: 'ChoicePicker',
            label: 'Pick',
            variant: 'mutuallyExclusive',
            options,
            value: {'@path': '/picked'},
          },
        ],
        {picked: ['a']},
      ),
    );
    await userEvent.click(await screen.findByText('Beta'));
    expect(modelValue(processor, '/picked')).toEqual(['b']);
  });

  it('Slider (keyboard)', async () => {
    const {processor} = renderMessages(
      surface(
        [{id: 'root', component: 'Slider', label: 'Level', min: 0, max: 100, steps: 10, value: {'@path': '/level'}}],
        {level: 0},
      ),
    );
    const thumb = screen.getByRole('slider', {hidden: true});
    thumb.focus();
    for (let i = 0; i < 4; i++) await userEvent.keyboard('{ArrowRight}');
    expect(modelValue(processor, '/level')).toBe(40);
  });

  it('DateTimeInput', async () => {
    const {processor} = renderMessages(
      surface([{id: 'root', component: 'DateTimeInput', label: 'When', enableDate: true, value: {'@path': '/when'}}], {
        when: '',
      }),
    );
    await userEvent.type(screen.getByLabelText('When'), '12/3/2026');
    await userEvent.tab();
    expect(modelValue(processor, '/when')).toBe('2026-12-03');
  });

  it.each([
    ['date', {enableDate: true}, '2026-12-03T09:30:00Z', '12/03/2026'],
    ['date from a timestamp with offset', {enableDate: true}, '2026-12-03T09:30:00+02:00', '12/03/2026'],
    ['time', {enableTime: true}, '2026-12-03T09:30:00Z', '09:30'],
    ['time that is already HH:MM:SS', {enableTime: true}, '09:30:15', '09:30'],
    [
      'datetime-local without an offset',
      {enableDate: true, enableTime: true},
      '2026-12-03T09:30:00',
      '2026-12-03T09:30',
    ],
  ])('DateTimeInput shows a full ISO value in %s mode', (_n, flags, value, shown) => {
    renderMessages(
      surface([{id: 'root', component: 'DateTimeInput', label: 'When', ...flags, value: {'@path': '/when'}}], {
        when: value,
      }),
    );
    expect((screen.getByLabelText('When') as HTMLInputElement).value).toBe(shown);
  });

  it('DateTimeInput shows a Z timestamp as local time in datetime-local mode', () => {
    const iso = '2026-12-03T09:30:00Z';
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    const local = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    renderMessages(
      surface(
        [
          {
            id: 'root',
            component: 'DateTimeInput',
            label: 'When',
            enableDate: true,
            enableTime: true,
            value: {'@path': '/when'},
          },
        ],
        {when: iso},
      ),
    );
    expect((screen.getByLabelText('When') as HTMLInputElement).value).toBe(local);
  });

  it('DateTimeInput leaves an unparseable value blank', () => {
    renderMessages(
      surface([{id: 'root', component: 'DateTimeInput', label: 'When', enableDate: true, value: {'@path': '/when'}}], {
        when: 'soon',
      }),
    );
    expect((screen.getByLabelText('When') as HTMLInputElement).value).toBe('');
  });
});

describe('input variants', () => {
  it.each([
    ['obscured', 'password'],
    ['shortText', 'text'],
  ])('TextField %s renders an input of type %s', (variant, type) => {
    renderMessages(
      surface([{id: 'root', component: 'TextField', label: 'Field', variant, value: {'@path': '/v'}}], {v: ''}),
    );
    expect((screen.getByLabelText('Field') as HTMLInputElement).type).toBe(type);
  });

  it('TextField longText renders a textarea', () => {
    renderMessages(
      surface([{id: 'root', component: 'TextField', label: 'Notes', variant: 'longText', value: {'@path': '/v'}}], {
        v: '',
      }),
    );
    expect(screen.getByLabelText('Notes').tagName).toBe('TEXTAREA');
  });

  it.each(['primary', 'borderless', 'default'])('Button %s renders and fires', async variant => {
    const {actions} = renderMessages(
      surface([
        {id: 'root', component: 'Button', variant, child: 't', action: {event: {name: 'go'}}},
        {id: 't', component: 'Text', text: 'Go'},
      ]),
    );
    await userEvent.click(await screen.findByRole('button', {name: 'Go'}));
    expect(actions).toHaveLength(1);
  });

  it('ChoicePicker chips toggle in multiple selection', async () => {
    const options = [
      {label: 'Alpha', value: 'a'},
      {label: 'Beta', value: 'b'},
    ];
    const {processor} = renderMessages(
      surface(
        [
          {
            id: 'root',
            component: 'ChoicePicker',
            label: 'Pick',
            variant: 'multipleSelection',
            displayStyle: 'chips',
            options,
            value: {'@path': '/picked'},
          },
        ],
        {picked: ['a']},
      ),
    );
    await userEvent.click(await screen.findByRole('button', {name: 'Beta'}));
    expect(modelValue(processor, '/picked')).toEqual(['a', 'b']);
    await userEvent.click(screen.getByRole('button', {name: 'Alpha'}));
    expect(modelValue(processor, '/picked')).toEqual(['b']);
  });

  it('ChoicePicker chips replace the choice in single selection', async () => {
    const options = [
      {label: 'Alpha', value: 'a'},
      {label: 'Beta', value: 'b'},
    ];
    const {processor} = renderMessages(
      surface(
        [
          {
            id: 'root',
            component: 'ChoicePicker',
            label: 'Pick',
            variant: 'mutuallyExclusive',
            displayStyle: 'chips',
            options,
            value: {'@path': '/picked'},
          },
        ],
        {picked: ['a']},
      ),
    );
    await userEvent.click(await screen.findByRole('button', {name: 'Beta'}));
    expect(modelValue(processor, '/picked')).toEqual(['b']);
  });

  it('ChoicePicker filters its options by label', async () => {
    const options = [
      {label: 'Alpha', value: 'a'},
      {label: 'Beta', value: 'b'},
    ];
    renderMessages(
      surface(
        [{id: 'root', component: 'ChoicePicker', label: 'Pick', filterable: true, options, value: {'@path': '/p'}}],
        {p: []},
      ),
    );
    await userEvent.type(screen.getByPlaceholderText('Filter…'), 'be');
    expect(screen.queryByText('Alpha')).toBeNull();
    expect(screen.getByText('Beta')).toBeTruthy();
  });

  it('DateTimeInput passes min and max through', () => {
    renderMessages(
      surface(
        [
          {
            id: 'root',
            component: 'DateTimeInput',
            label: 'When',
            enableTime: true,
            min: '08:00',
            max: '18:00',
            value: {'@path': '/w'},
          },
        ],
        {w: ''},
      ),
    );
    const input = screen.getByLabelText('When') as HTMLInputElement;
    expect(input.min).toBe('08:00');
    expect(input.max).toBe('18:00');
  });

  it.each([
    ['a time with no valid HH:MM', {enableTime: true}, 'noon'],
    ['a datetime with an invalid date', {enableDate: true, enableTime: true}, '2026-1-3T09:30'],
    ['an impossible zoned datetime', {enableDate: true, enableTime: true}, '2026-02-31T25:99Z'],
  ])('DateTimeInput leaves %s blank', (_n, flags, value) => {
    renderMessages(
      surface([{id: 'root', component: 'DateTimeInput', label: 'When', ...flags, value: {'@path': '/w'}}], {w: value}),
    );
    expect((screen.getByLabelText('When') as HTMLInputElement).value).toBe('');
  });
});

describe('Tabs', () => {
  it('shows the second tab child when its trigger is clicked', async () => {
    renderMessages(
      surface([
        {
          id: 'root',
          component: 'Tabs',
          tabs: [
            {title: 'One', child: 'a'},
            {title: 'Two', child: 'b'},
          ],
        },
        {id: 'a', component: 'Text', text: 'First body'},
        {id: 'b', component: 'Text', text: 'Second body'},
      ]),
    );
    // jsdom never fires the exit animation's `animationend`, so an inactive panel stays mounted: assert the panel state.
    const panelState = (text: string) =>
      screen.getByText(text).closest('[role="tabpanel"]')?.getAttribute('data-state');
    await screen.findByText('First body');
    expect(panelState('First body')).toBe('open');
    expect(panelState('Second body')).toBe('closed');
    await userEvent.click(screen.getByRole('tab', {name: 'Two'}));
    await waitFor(() => expect(panelState('Second body')).toBe('open'));
    expect(panelState('First body')).toBe('closed');
  });
});

describe('Image keeps the basic sizes', () => {
  const imageStyle = async (variant: string) => {
    renderMessages(
      surface([{id: 'root', component: 'Image', url: 'https://example.com/a.png', description: 'A picture', variant}]),
    );
    return getComputedStyle(await screen.findByRole('img', {name: 'A picture'}));
  };

  // Chakra's size tokens resolve to pixels at the 16px root size: 6 = 1.5rem, 64 = 16rem.
  it('icon is a 1.5rem square', async () => {
    const style = await imageStyle('icon');
    expect([style.width, style.height]).toEqual(['24px', '24px']);
  });

  it('header is a full-width banner at most 16rem tall', async () => {
    const style = await imageStyle('header');
    expect(style.width).toBe('100%');
    expect(style.maxHeight).toBe('256px');
    expect(style.height).not.toBe('288px');
  });

  it.each([
    ['smallFeature', '96px'],
    ['mediumFeature', '192px'],
    ['largeFeature', '288px'],
  ])('%s is the Chakra Image square of %s', async (variant, px) => {
    const style = await imageStyle(variant);
    expect([style.width, style.height]).toEqual([px, px]);
  });
});

describe('Tabs with a bound title', () => {
  it('still shows a tab whose title binding resolves to nothing', async () => {
    renderMessages(
      surface([
        {
          id: 'root',
          component: 'Tabs',
          tabs: [
            {title: {'@path': '/missing'}, child: 'a'},
            {title: 'Two', child: 'b'},
          ],
        },
        {id: 'a', component: 'Text', text: 'First body'},
        {id: 'b', component: 'Text', text: 'Second body'},
      ]),
    );
    expect(await screen.findByText('First body')).toBeTruthy();
    expect(screen.getAllByRole('tab')).toHaveLength(2);
  });
});

describe('Modal', () => {
  it('hides its content until the trigger is clicked, and the close button hides it again', async () => {
    renderMessages(
      surface([
        {id: 'root', component: 'Modal', trigger: 'open', content: 'body'},
        {id: 'open', component: 'Text', text: 'Open it'},
        {id: 'body', component: 'Text', text: 'Secret content'},
      ]),
    );
    expect(shown(screen.queryByText('Secret content'))).toBe(false);
    await userEvent.click(await screen.findByText('Open it'));
    await waitFor(() => expect(shown(screen.queryByText('Secret content'))).toBe(true));
    expect(screen.getByRole('dialog').getAttribute('data-state')).toBe('open');
    await userEvent.click(screen.getByRole('button', {name: 'Close'}));
    // jsdom never fires the exit animation's `animationend`, so Chakra keeps the closed dialog mounted: assert its state.
    await waitFor(() => expect(screen.getByRole('dialog', {hidden: true}).getAttribute('data-state')).toBe('closed'));
  });
});

describe('Icon', () => {
  // The catalog schema rejects unknown literal names at createSurface, so an unknown name reaches the component
  // through a data binding, and draws the fallback.
  it.each([['a bound name that is not in the catalog', {'@path': '/icon'}, {icon: 'noSuchIcon'}]])(
    'renders the fallback icon for %s, without error',
    (_label, name, data) => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const Fallback: IconComponent = () => <svg data-testid="fallback-icon" />;
      renderMessages(surface([{id: 'root', component: 'Icon', name}], data), {theme: {icons: {fallback: Fallback}}});
      expect(screen.getByTestId('fallback-icon')).toBeTruthy();
      expect(errorSpy.mock.calls).toEqual([]);
      errorSpy.mockRestore();
    },
  );

  it('draws the fallback for a bound name that is an inherited object key', () => {
    const Fallback: IconComponent = () => <svg data-testid="fallback-icon" />;
    renderMessages(surface([{id: 'root', component: 'Icon', name: {'@path': '/icon'}}], {icon: 'constructor'}), {
      theme: {icons: {fallback: Fallback}},
    });
    expect(screen.getByTestId('fallback-icon')).toBeTruthy();
  });

  it('keeps the Lucide icon when an override is undefined', () => {
    const Fallback: IconComponent = () => <svg data-testid="fallback-icon" />;
    const {container} = renderMessages(surface([{id: 'root', component: 'Icon', name: 'star'}]), {
      theme: {icons: {star: undefined, fallback: Fallback}},
    });
    expect(container.querySelector('svg')).not.toBeNull();
    expect(screen.queryByTestId('fallback-icon')).toBeNull();
  });

  it('draws from the provider icon set', () => {
    const TestStar: IconComponent = () => <svg data-testid="test-star" />;
    renderMessages(surface([{id: 'root', component: 'Icon', name: 'star'}]), {theme: {icons: {star: TestStar}}});
    expect(screen.getByTestId('test-star')).toBeTruthy();
  });
});

describe('Text', () => {
  it('re-renders when its bound data changes', async () => {
    const {processor} = renderMessages(
      surface([{id: 'root', component: 'Text', text: {'@path': '/msg'}}], {msg: 'first'}),
    );
    expect(await screen.findByText('first')).toBeTruthy();
    act(() => {
      processor.processMessages([
        {version: '1.0', updateDataModel: {surfaceId: 's1', path: '/msg', value: 'second'}},
      ] as never);
    });
    expect(await screen.findByText('second')).toBeTruthy();
  });
});

describe('basic adapter onto the Chakra components', () => {
  const CHAKRA_ID = 'https://example.test/basic-adapter/chakra/v1';
  const chakraCatalog = createChakraCatalog(defineChakraCatalog({id: CHAKRA_ID}));

  // Emotion names a class after its styles, so the same Chakra Button shell with the same variant gets the same class.
  it.each([
    ['primary', 'solid'],
    ['borderless', 'ghost'],
    ['default', 'outline'],
  ])(
    'Button %s renders the Chakra Button shell with the %s variant, the child inside',
    async (variant, chakraVariant) => {
      renderMessages(
        surface([
          {id: 'root', component: 'Button', variant, child: 't', action: {event: {name: 'go'}}},
          {id: 't', component: 'Text', text: 'Go'},
        ]),
      );
      const basicClass = (await screen.findByRole('button', {name: 'Go'})).className;
      cleanup();
      renderMessages(surface([{id: 'root', component: 'Button', label: 'Go', variant: chakraVariant}], {}, CHAKRA_ID), {
        catalog: chakraCatalog,
      });
      expect(screen.getByRole('button', {name: 'Go'}).className).toBe(basicClass);
    },
  );

  it('Button is disabled while one of its checks fails', async () => {
    renderMessages(
      surface(
        [
          {
            id: 'root',
            component: 'Button',
            child: 't',
            action: {event: {name: 'go'}},
            '@checks': [
              {condition: {'@call': 'required', args: {value: {'@path': '/name'}}}, message: 'Name is required'},
            ],
          },
          {id: 't', component: 'Text', text: 'Go'},
        ],
        {name: ''},
      ),
    );
    expect((await screen.findByRole('button', {name: 'Go'})).hasAttribute('disabled')).toBe(true);
  });

  it('ChoicePicker mutuallyExclusive renders a RadioGroup', async () => {
    const options = [
      {label: 'Alpha', value: 'a'},
      {label: 'Beta', value: 'b'},
    ];
    renderMessages(
      surface([
        {id: 'root', component: 'ChoicePicker', label: 'Pick', variant: 'mutuallyExclusive', options, value: ['b']},
      ]),
    );
    const group = await screen.findByRole('radiogroup', {name: 'Pick'});
    expect(within(group).getAllByRole('radio')).toHaveLength(2);
    expect((within(group).getByRole('radio', {name: 'Beta'}) as HTMLInputElement).checked).toBe(true);
  });

  it('ChoicePicker multipleSelection renders a CheckboxGroup', async () => {
    const options = [
      {label: 'Alpha', value: 'a'},
      {label: 'Beta', value: 'b'},
    ];
    renderMessages(
      surface([
        {id: 'root', component: 'ChoicePicker', label: 'Pick', variant: 'multipleSelection', options, value: ['a']},
      ]),
    );
    expect(((await screen.findByRole('checkbox', {name: 'Alpha'})) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole('checkbox', {name: 'Beta'}) as HTMLInputElement).checked).toBe(false);
  });

  it("ChoicePicker displayStyle chips renders CheckboxGroup's chips", async () => {
    const options = [
      {label: 'Alpha', value: 'a'},
      {label: 'Beta', value: 'b'},
    ];
    renderMessages(
      surface([
        {
          id: 'root',
          component: 'ChoicePicker',
          label: 'Pick',
          variant: 'multipleSelection',
          displayStyle: 'chips',
          options,
          value: ['a'],
        },
      ]),
    );
    const chips = within(await screen.findByRole('group', {name: 'Pick'})).getAllByRole('button');
    expect(chips.map(c => [c.textContent, c.getAttribute('aria-pressed')])).toEqual([
      ['Alpha', 'true'],
      ['Beta', 'false'],
    ]);
  });

  it('ChoicePicker keeps a choice the filter hides when another is picked', async () => {
    const options = [
      {label: 'Alpha', value: 'a'},
      {label: 'Beta', value: 'b'},
    ];
    const {processor} = renderMessages(
      surface(
        [
          {
            id: 'root',
            component: 'ChoicePicker',
            label: 'Pick',
            variant: 'multipleSelection',
            filterable: true,
            options,
            value: {'@path': '/p'},
          },
        ],
        {p: ['a']},
      ),
    );
    await userEvent.type(screen.getByPlaceholderText('Filter…'), 'be');
    await userEvent.click(screen.getByText('Beta'));
    expect(modelValue(processor, '/p')).toEqual(['a', 'b']);
  });

  it('List direction horizontal is a Row that scrolls instead of wrapping', async () => {
    const {container} = renderMessages(
      surface([
        {id: 'root', component: 'List', direction: 'horizontal', children: ['a', 'b']},
        {id: 'a', component: 'Text', text: 'Alpha'},
        {id: 'b', component: 'Text', text: 'Beta'},
      ]),
    );
    await screen.findByText('Alpha');
    const style = getComputedStyle(container.querySelector('[data-a2ui-layout]') as HTMLElement);
    expect(style.flexDirection).toBe('row');
    expect(style.flexWrap).toBe('nowrap');
    expect(style.overflowX).toBe('auto');
  });

  it('List is a Column by default', async () => {
    const {container} = renderMessages(
      surface([
        {id: 'root', component: 'List', children: ['a']},
        {id: 'a', component: 'Text', text: 'Alpha'},
      ]),
    );
    await screen.findByText('Alpha');
    expect(getComputedStyle(container.querySelector('[data-a2ui-layout]') as HTMLElement).flexDirection).toBe('column');
  });

  it('TextField number is a NumberInput that writes numbers', async () => {
    const {processor} = renderMessages(
      surface([{id: 'root', component: 'TextField', label: 'Amount', variant: 'number', value: {'@path': '/n'}}], {
        n: '',
      }),
    );
    const input = screen.getByLabelText('Amount') as HTMLInputElement;
    expect(input.inputMode).toBe('decimal');
    await userEvent.type(input, '42');
    expect(modelValue(processor, '/n')).toBe(42);
  });

  it('Text caption is Text at size sm', async () => {
    // Text renders a div holding the markdown box that holds the paragraph.
    const textClass = async () => (await screen.findByText('Small print')).parentElement?.parentElement?.className;
    renderMessages(surface([{id: 'root', component: 'Text', variant: 'caption', text: 'Small print'}]));
    const caption = await textClass();
    cleanup();
    renderMessages(surface([{id: 'root', component: 'Text', text: 'Small print', size: 'sm'}], {}, CHAKRA_ID), {
      catalog: chakraCatalog,
    });
    expect(caption).toBe(await textClass());
    cleanup();
    renderMessages(surface([{id: 'root', component: 'Text', text: 'Small print'}]));
    expect(await textClass()).not.toBe(caption);
  });

  it('Modal is a Dialog without a title', async () => {
    renderMessages(
      surface([
        {id: 'root', component: 'Modal', trigger: 'open', content: 'body'},
        {id: 'open', component: 'Text', text: 'Open it'},
        {id: 'body', component: 'Text', text: 'Inside'},
      ]),
    );
    await userEvent.click(await screen.findByText('Open it'));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByRole('heading')).toBeNull();
    expect(within(dialog).getByText('Inside')).toBeTruthy();
  });
});
