import {afterEach, describe, expect, it} from 'vitest';
import {act, cleanup, screen} from '@testing-library/react';
import {defineChakraCatalog} from '../../src/catalog/index';
import type {A2uiComponent} from '../../src/catalog/index';
import {createChakraCatalog} from '../../src/create-catalog';
import './resize-observer';
import {renderMessages, surface} from '../../src/testing';

afterEach(cleanup);

const ID = 'https://example.test/chakra/value-formats/v1';
const catalog = createChakraCatalog(defineChakraCatalog({id: ID}));
const THEME = {locale: 'en-US', timeZone: 'America/New_York'};
const mount = (
  components: A2uiComponent[],
  model: Record<string, unknown> = {},
  theme: Record<string, unknown> = THEME,
) => renderMessages(surface(components, model, ID), {catalog, theme});

/** The CSS rules that apply to an element through its generated class names. */
function cssOf(el: Element): string {
  const classes = [...el.classList];
  return [...document.styleSheets]
    .flatMap(sheet => [...sheet.cssRules])
    .filter(rule => classes.some(c => rule.cssText.includes(`.${c}`)))
    .map(rule => rule.cssText)
    .join('\n');
}

const table = (columns: unknown[], row: Record<string, unknown>): A2uiComponent[] => [
  {id: 'root', component: 'DataTable', data: [row], columns} as A2uiComponent,
];
const cell = (key: string, format: string, extra: Record<string, unknown> = {}) => ({
  key,
  label: key,
  format,
  ...extra,
});
const text = () => document.body.textContent?.replaceAll(/\s+/g, ' ') ?? '';

describe('DataTable value formats', () => {
  it('shows dates, times, lists and booleans', () => {
    mount(
      table([cell('d', 'date'), cell('dt', 'dateTime'), cell('t', 'time'), cell('l', 'list'), cell('b', 'boolean')], {
        d: '2026-11-30',
        dt: '2026-11-30T14:30:00Z',
        t: '16:30',
        l: ['a', null, 'b'],
        b: true,
      }),
    );
    const t = text();
    expect(t).toContain('Nov 30, 2026');
    expect(t).toContain('Nov 30, 2026, 9:30 AM');
    expect(t).toContain('4:30 PM');
    expect(t).toContain('a, b');
    expect(t).toContain('Yes');
  });

  it('shows false as No, and the provider words when given', () => {
    mount(table([cell('b', 'boolean')], {b: false}));
    expect(screen.getByText('No')).toBeTruthy();
    cleanup();
    mount(table([cell('b', 'boolean')], {b: true}), {}, {...THEME, messages: {yes: 'Sí'}});
    expect(screen.getByText('Sí')).toBeTruthy();
  });

  it('shows an unreadable value as it is', () => {
    mount(table([cell('d', 'date')], {d: 'soon'}));
    expect(screen.getByText('soon')).toBeTruthy();
  });

  it('shows a badge in the tone and label of its value; other values are neutral', () => {
    const column = cell('s', 'badge', {tones: {overdue: 'error'}, labels: {overdue: 'Overdue'}});
    mount(table([column], {s: 'overdue'}));
    expect(cssOf(screen.getByText('Overdue'))).toMatch(/red/);
    cleanup();
    mount(table([column], {s: 'other'}));
    const css = cssOf(screen.getByText('other'));
    expect(css).toMatch(/gray/);
    expect(css).not.toMatch(/red/);
  });

  it('badges a true value by its key', () => {
    mount(table([cell('a', 'badge', {tones: {true: 'success'}, labels: {true: 'Active'}})], {a: true}));
    expect(cssOf(screen.getByText('Active'))).toMatch(/green/);
  });

  it('labels a value with no format, leaving an unknown value as it is', () => {
    const column = {key: 'c', label: 'c', labels: {ups: 'UPS Ground'}};
    mount(table([column], {c: 'ups'}));
    expect(screen.getByText('UPS Ground')).toBeTruthy();
    cleanup();
    mount(table([column], {c: 'dhl'}));
    expect(screen.getByText('dhl')).toBeTruthy();
  });

  it('shows emptyText for an empty cell, and nothing without it', () => {
    mount(table([cell('m', 'money', {emptyText: '—'}), cell('l', 'list', {emptyText: '—'})], {m: null, l: []}));
    expect(screen.getAllByText('—')).toHaveLength(2);
    cleanup();
    mount(table([cell('m', 'money')], {m: null}));
    expect(screen.getByRole('cell').textContent).toBe('');
  });

  it('ignores labels with a non-badge format', () => {
    mount(
      table([cell('l', 'list', {labels: {a: 'Alpha'}}), cell('m', 'money', {labels: {'5': 'Five'}})], {
        l: ['a', 'b'],
        m: 5,
      }),
    );
    expect(screen.getByText('a, b')).toBeTruthy();
    expect(screen.queryByText('Alpha')).toBeNull();
    expect(screen.queryByText('Five')).toBeNull();
  });

  it("finds a label by a numeric value's key", () => {
    mount(table([{key: 'n', label: 'n', labels: {'3': 'Three'}}], {n: 3}));
    expect(screen.getByText('Three')).toBeTruthy();
  });

  it('does not match inherited keys in labels or tones', () => {
    mount(table([cell('s', 'badge', {labels: {}, tones: {}})], {s: 'constructor'}));
    const el = screen.getByText('constructor');
    expect(cssOf(el)).toMatch(/gray/);
  });

  it('shows an object or array under a badge format as plain text, not a badge', () => {
    mount(table([cell('o', 'badge')], {o: {a: 1}}));
    const td = screen.getByRole('cell');
    expect(td.textContent).toBe('{"a":1}');
    expect(td.firstElementChild).toBeNull();
    cleanup();
    mount(table([cell('o', 'badge')], {o: [1, 2]}));
    expect(screen.getByRole('cell').firstElementChild).toBeNull();
  });
});

describe('DataList value formats', () => {
  const list = (items: unknown[]): A2uiComponent[] => [{id: 'root', component: 'DataList', items} as A2uiComponent];

  it('leaves out an empty item without emptyText, and shows emptyText when given', () => {
    mount(list([{label: 'Note', value: ''}]));
    expect(screen.queryByText('Note')).toBeNull();
    cleanup();
    mount(list([{label: 'Note', value: '', emptyText: 'None'}]));
    expect(screen.getByText('None')).toBeTruthy();
  });

  it('formats a fact by its format, tones and labels', () => {
    mount(
      list([
        {label: 'Placed', value: '2026-11-30', format: 'date'},
        {label: 'State', value: 'late', format: 'badge', tones: {late: 'error'}, labels: {late: 'Late'}},
      ]),
    );
    expect(screen.getByText('Nov 30, 2026')).toBeTruthy();
    expect(cssOf(screen.getByText('Late'))).toMatch(/red/);
  });

  it('hides and shows a bound item as its value empties and returns, in the same list', async () => {
    const {processor} = mount(
      [
        {
          id: 'root',
          component: 'DataList',
          items: [{label: 'Note', value: {'@path': '/note'}}],
        },
      ],
      {note: 'x'},
    );
    const root = document.querySelector('dl');
    expect(screen.getByText('x')).toBeTruthy();
    const model = processor.model.surfacesMap.get('s1')!.dataModel;
    await act(async () => {
      model.set('/note', null);
    });
    expect(screen.queryByText('Note')).toBeNull();
    await act(async () => {
      model.set('/note', 'y');
    });
    expect(screen.getByText('y')).toBeTruthy();
    expect(document.querySelector('dl')).toBe(root);
  });

  it('shows emptyText for a bound item whose value is null', () => {
    mount(list([{label: 'Note', value: {'@path': '/note'}, emptyText: 'None'}]), {note: null});
    expect(screen.getByText('None')).toBeTruthy();
  });
});
