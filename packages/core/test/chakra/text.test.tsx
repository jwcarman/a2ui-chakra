import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {act, cleanup, screen} from '@testing-library/react';
import {basicCatalog} from '@a2ui/web_core/v1_0';
import {FAMILIES, defineChakraCatalog} from '../../src/catalog/index';
import {DataListApi, iconNamesFrom} from '../../src/catalog/chakra/text';
import {unwrapSchema} from '../../src/catalog/chakra/rules';
import {z} from 'zod';
import type {A2uiComponent} from '../../src/catalog/index';
import {createChakraCatalog} from '../../src/create-catalog';
import {FAMILY_UI} from '../../src/chakra/index';
import {renderMessages, surface} from '../../src/testing';
import type {IconComponent} from '../../src/icons';
import type {A2uiChakraProviderProps} from '../../src/provider';

afterEach(cleanup);

const ID = 'https://example.test/chakra/text/v1';
const def = defineChakraCatalog({id: ID});
const catalog = createChakraCatalog(def);
const mount = (
  components: A2uiComponent[],
  model: Record<string, unknown> = {},
  theme?: Omit<A2uiChakraProviderProps, 'children'>,
) => renderMessages(surface(components, model, ID), {catalog, theme});
const settle = () => act(async () => {});
const basicIconSchema = () => basicCatalog.components.get('Icon')?.schema;
const fontSize = (el: Element) => getComputedStyle(el).fontSize;

describe('text family', () => {
  it('registers every text and media component with an implementation', () => {
    const names = [
      'Heading',
      'Text',
      'Link',
      'Blockquote',
      'CodeBlock',
      'Image',
      'Avatar',
      'Icon',
      'QrCode',
      'Video',
      'Audio',
      'DataList',
    ];
    expect(FAMILIES.text.apis.map(a => a.name)).toEqual(names);
    expect(FAMILY_UI.text.map(i => i.name)).toEqual(names);
    expect(FAMILIES.text.instructions).not.toBe('');
  });
});

describe('icon names', () => {
  it('come from the basic Icon schema', () => {
    expect(iconNamesFrom(basicIconSchema()).options).toContain('star');
  });

  it('throw a clear message when the basic Icon schema changes shape', () => {
    expect(() => iconNamesFrom(z.object({name: z.string()}))).toThrow(/basic catalog Icon schema changed/);
    expect(() => iconNamesFrom(z.string())).toThrow(/basic catalog Icon schema changed/);
  });
});

describe('Heading', () => {
  it.each([1, 2, 3])('level %i renders an h%i', async level => {
    mount([{id: 'root', component: 'Heading', text: 'Orders', level}]);
    expect(screen.getByRole('heading', {name: 'Orders'}).tagName).toBe(`H${level}`);
  });

  it('defaults to a level 2 heading', () => {
    mount([{id: 'root', component: 'Heading', text: 'Orders'}]);
    expect(screen.getByRole('heading', {name: 'Orders'}).tagName).toBe('H2');
  });
});

describe('Text', () => {
  it('keeps markdown', async () => {
    mount([{id: 'root', component: 'Text', text: 'Some **bold** words'}]);
    await settle();
    expect(screen.getByText('bold').tagName).toBe('STRONG');
  });

  it('size sm renders smaller than lg', async () => {
    mount([{id: 'root', component: 'Text', text: 'Small one', size: 'sm'}]);
    await settle();
    const sm = fontSize(screen.getByText('Small one').closest('div') as HTMLElement);
    cleanup();
    mount([{id: 'root', component: 'Text', text: 'Large one', size: 'lg'}]);
    await settle();
    const lg = fontSize(screen.getByText('Large one').closest('div') as HTMLElement);
    expect(Number.parseFloat(sm)).toBeLessThan(Number.parseFloat(lg));
  });

  it('colours by tone', async () => {
    mount([{id: 'root', component: 'Text', text: 'Plain'}]);
    await settle();
    const plain = getComputedStyle(screen.getByText('Plain').closest('div') as HTMLElement).color;
    cleanup();
    mount([{id: 'root', component: 'Text', text: 'Careful', tone: 'warning'}]);
    await settle();
    expect(getComputedStyle(screen.getByText('Careful').closest('div') as HTMLElement).color).not.toBe(plain);
  });

  it('re-renders when its bound data changes', async () => {
    const {processor} = mount([{id: 'root', component: 'Text', text: {'@path': '/msg'}}], {msg: 'first'});
    expect(await screen.findByText('first')).toBeTruthy();
    act(() => {
      processor.processMessages([
        {version: '1.0', updateDataModel: {surfaceId: 's1', path: '/msg', value: 'second'}},
      ] as never);
    });
    expect(await screen.findByText('second')).toBeTruthy();
  });
});

describe('Link', () => {
  it('opens https links in a new tab safely', () => {
    mount([{id: 'root', component: 'Link', text: 'Track', url: 'https://example.com/o/1'}]);
    const a = screen.getByRole('link', {name: 'Track'});
    expect(a.getAttribute('href')).toBe('https://example.com/o/1');
    expect(a.getAttribute('target')).toBe('_blank');
    expect(a.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('keeps mailto in the same tab', () => {
    mount([{id: 'root', component: 'Link', text: 'Write', url: 'mailto:a@example.com'}]);
    expect(screen.getByRole('link', {name: 'Write'}).getAttribute('target')).toBeNull();
  });

  it('shows plain text for a javascript: address', () => {
    mount([{id: 'root', component: 'Link', text: 'Click', url: 'javascript:alert(1)'}]);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText('Click')).toBeTruthy();
  });
});

describe('Link with other addresses', () => {
  it.each(['JavaScript:alert(1)', 'data:text/html,<b>x</b>', 'vbscript:x', '/relative/path'])(
    'shows plain text for %s',
    url => {
      mount([{id: 'root', component: 'Link', text: 'Click', url}]);
      expect(screen.queryByRole('link')).toBeNull();
      expect(screen.getByText('Click')).toBeTruthy();
    },
  );

  it('trims a leading space and still opens https in a new tab', () => {
    mount([{id: 'root', component: 'Link', text: 'Track', url: '  https://example.com/o/1'}]);
    const a = screen.getByRole('link', {name: 'Track'});
    expect(a.getAttribute('href')).toBe('https://example.com/o/1');
    expect(a.getAttribute('target')).toBe('_blank');
  });
});

describe('Blockquote', () => {
  it('shows the quote and its source', () => {
    mount([{id: 'root', component: 'Blockquote', text: 'Ship it.', source: 'A customer'}]);
    expect(screen.getByText('Ship it.')).toBeTruthy();
    expect(screen.getByText('A customer')).toBeTruthy();
  });
});

describe('CodeBlock', () => {
  it('shows the code, title and language', () => {
    mount([{id: 'root', component: 'CodeBlock', code: 'npm test', title: 'Run', language: 'bash'}]);
    expect(screen.getByText('npm test')).toBeTruthy();
    expect(screen.getByText('Run')).toBeTruthy();
    expect(screen.getByText('bash')).toBeTruthy();
  });
});

describe('Image', () => {
  it('renders its alt text and url', () => {
    mount([
      {id: 'root', component: 'Image', url: 'https://example.com/a.png', alt: 'A red kite', fit: 'cover', size: 'lg'},
    ]);
    const img = screen.getByAltText('A red kite');
    expect(img.getAttribute('src')).toBe('https://example.com/a.png');
  });
});

describe('Avatar', () => {
  it('shows initials without a url', () => {
    mount([{id: 'root', component: 'Avatar', name: 'Ada Lovelace'}]);
    expect(screen.getByText('AL')).toBeTruthy();
  });
});

describe('Icon', () => {
  it('draws from the provider icon set', () => {
    const TestStar: IconComponent = () => <svg data-testid="test-star" />;
    mount([{id: 'root', component: 'Icon', name: 'star'}], {}, {icons: {star: TestStar}});
    expect(screen.getByTestId('test-star')).toBeTruthy();
  });

  it('draws the fallback, hidden from screen readers, when the bound name is missing', () => {
    const Fallback: IconComponent = props => (
      <svg data-testid="fallback-icon" aria-hidden={props['aria-hidden']} aria-label={props['aria-label']} />
    );
    mount([{id: 'root', component: 'Icon', name: {'@path': '/icon'}}], {icon: 42}, {icons: {fallback: Fallback}});
    const icon = screen.getByTestId('fallback-icon');
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.hasAttribute('aria-label')).toBe(false);
  });

  it('draws the fallback for a bound name that is not an icon', () => {
    const Fallback: IconComponent = () => <svg data-testid="fallback-icon" />;
    mount(
      [{id: 'root', component: 'Icon', name: {'@path': '/icon'}}],
      {icon: 'constructor'},
      {icons: {fallback: Fallback}},
    );
    expect(screen.getByTestId('fallback-icon')).toBeTruthy();
  });
});

describe('QrCode', () => {
  it('renders a code for its value', () => {
    const {container} = mount([{id: 'root', component: 'QrCode', value: 'https://example.com', size: 'sm'}]);
    expect(container.querySelector('svg')).not.toBeNull();
  });
});

describe('Video and Audio', () => {
  it('Video shows the poster', () => {
    const {container} = mount([
      {id: 'root', component: 'Video', url: 'https://example.com/v.mp4', poster: 'https://example.com/p.png'},
    ]);
    const video = container.querySelector('video') as HTMLVideoElement;
    expect(video.getAttribute('src')).toBe('https://example.com/v.mp4');
    expect(video.getAttribute('poster')).toBe('https://example.com/p.png');
  });

  it('Audio shows its title', () => {
    const {container} = mount([
      {id: 'root', component: 'Audio', url: 'https://example.com/a.mp3', title: 'Standup recording'},
    ]);
    expect(screen.getByText('Standup recording')).toBeTruthy();
    expect(container.querySelector('audio')?.getAttribute('src')).toBe('https://example.com/a.mp3');
  });
});

describe('DataList', () => {
  it('renders each label and value', () => {
    mount([
      {
        id: 'root',
        component: 'DataList',
        orientation: 'vertical',
        items: [
          {label: 'Status', value: 'Shipped'},
          {label: 'Total', value: 42},
        ],
      },
    ]);
    expect(screen.getByText('Status')).toBeTruthy();
    expect(screen.getByText('Shipped')).toBeTruthy();
    expect(screen.getByText('42')).toBeTruthy();
  });

  it('reads items from a binding and skips malformed items', () => {
    mount([{id: 'root', component: 'DataList', items: {'@path': '/facts'}}], {
      facts: [{label: 'Status', value: 'Shipped'}, 7, null, {label: 'No value'}, {value: 'No label'}],
    });
    expect(screen.getByText('Status')).toBeTruthy();
    expect(screen.queryByText('No value')).toBeNull();
    expect(screen.queryByText('No label')).toBeNull();
  });

  it('shows a fact with a format: an amount bound from the data model, and a phone as a tel: link', () => {
    mount(
      [
        {
          id: 'root',
          component: 'DataList',
          items: [
            {label: 'Total', value: {'@path': '/order/total'}, format: 'money'},
            {label: 'Phone', value: '+16145550142', format: 'phone'},
          ],
        },
      ],
      {order: {total: {minorUnits: 15000, currency: 'USD'}}},
    );
    expect(screen.getByText('$150.00')).toBeTruthy();
    expect(screen.getByText('(614) 555-0142').closest('a')?.getAttribute('href')).toBe('tel:+16145550142');
  });

  it('shows a fact without a format as text, as it always has', () => {
    mount([{id: 'root', component: 'DataList', items: [{label: 'Phone', value: '+16145550142'}]}]);
    expect(screen.getByText('+16145550142').closest('a')).toBeNull();
  });

  it('lists each fact as label, value, then the optional format', () => {
    const list = unwrapSchema(DataListApi.schema.shape.items) as unknown as {
      options: [{element: z.ZodObject<z.ZodRawShape>}];
    };
    const fact = list.options[0].element;
    expect(Object.keys(fact.shape)).toEqual(['label', 'value', 'format', 'tones', 'labels', 'emptyText']);
    expect(fact.shape.format!.isOptional()).toBe(true);
  });

  it('renders nothing, without throwing, when a bound path is not an array', () => {
    const {container} = mount([{id: 'root', component: 'DataList', items: {'@path': '/facts'}}], {facts: 'not a list'});
    expect(container.querySelector('dt, dd, [data-scope="data-list"] [data-part="item"]')).toBeNull();
  });

  it('validation reports a bound path with no array, and items without label and value', () => {
    const components: A2uiComponent[] = [{id: 'f', component: 'DataList', items: {'@path': '/facts'}}];
    expect(FAMILIES.text.validators?.DataList?.(components, {})[0]).toContain('no array there');
    expect(FAMILIES.text.validators?.DataList?.(components, {facts: [{value: 'a'}]})[0]).toContain('has a label');
    // An item without a value is allowed: the view leaves it out, or shows its emptyText.
    expect(FAMILIES.text.validators?.DataList?.(components, {facts: [{label: 'a', value: null}]})).toEqual([]);
    expect(FAMILIES.text.validators?.DataList?.(components, {facts: [{label: 'a'}]})).toEqual([]);
    expect(FAMILIES.text.validators?.DataList?.(components, {facts: [{label: 'a', value: 1}]})).toEqual([]);
  });
});

describe('DataList value format options', () => {
  const validate = FAMILIES.text.validators?.DataList;
  const list = (items: unknown): A2uiComponent[] => [{id: 'facts', component: 'DataList', items} as A2uiComponent];

  it('reports tones and labels that do not go with the item format, for literal items', () => {
    expect(
      validate?.(
        list([
          {label: 'Status', value: 'a', format: 'currency', tones: {a: 'info'}},
          {label: 'Day', value: 'a', format: 'date', labels: {a: 'A'}},
          {label: 'Code', value: 'a', labels: {a: 'A'}},
          {label: 'State', value: 'a', format: 'badge', tones: {a: 'info'}, labels: {a: 'A'}},
        ]),
        {},
      ),
    ).toEqual([
      'DataList "facts" item Status has tones, which only apply with format "badge"',
      'DataList "facts" item Day has labels, which only apply with format "badge" or no format',
    ]);
  });

  it('takes a fact with the new format words and options', () => {
    const fact = (unwrapSchema(DataListApi.schema.shape.items) as unknown as {options: [{element: z.ZodTypeAny}]})
      .options[0].element;
    for (const format of ['date', 'dateTime', 'time', 'badge', 'list', 'boolean'])
      expect(fact.safeParse({label: 'L', value: 'v', format, emptyText: '-'}).success, format).toBe(true);
    expect(fact.safeParse({label: 'L', value: 'v', tones: {v: 'danger'}}).success).toBe(false);
  });
});

describe('samples', () => {
  type Sample = {title: string; messages: unknown[]};
  const dir = join(import.meta.dirname, '../../samples/chakra');
  const files = readdirSync(dir)
    .filter(f => f.endsWith('.json'))
    .sort();
  const samples = files.flatMap(f =>
    (JSON.parse(readFileSync(join(dir, f), 'utf8')) as Sample[]).map(s => [`${f} / ${s.title}`, s.messages] as const),
  );
  const toThisCatalog = (m: unknown) =>
    typeof m === 'object' && m !== null && 'createSurface' in m
      ? {...m, createSurface: {...(m as {createSurface: object}).createSurface, catalogId: ID}}
      : m;

  it('has a sample file for every layout, text, inputs, overlays, navigation, status and data component', () => {
    const names = [
      ...FAMILIES.layout.apis,
      ...FAMILIES.text.apis,
      ...FAMILIES.inputs.apis,
      ...FAMILIES.overlays.apis,
      ...FAMILIES.navigation.apis,
      ...FAMILIES.status.apis,
      ...FAMILIES.data.apis,
    ]
      .map(a => a.name)
      .sort();
    expect(files.map(f => f.replace(/\.json$/, ''))).toEqual(names);
  });

  describe('render without throwing or console errors', () => {
    let errorSpy: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
      errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });
    afterEach(() => errorSpy.mockRestore());

    it.each(samples)('%s', async (_name, messages) => {
      expect(() => renderMessages(messages.map(toThisCatalog), {catalog})).not.toThrow();
      await act(async () => {});
      expect(errorSpy.mock.calls).toEqual([]);
    });
  });
});
