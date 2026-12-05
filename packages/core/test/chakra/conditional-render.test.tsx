import {afterEach, describe, expect, it} from 'vitest';
import {act, cleanup, screen} from '@testing-library/react';
import {z} from 'zod';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';
import {ALL_FAMILIES, COMMON, FAMILIES, TONE, defineChakraCatalog} from '../../src/catalog/index';
import type {A2uiComponent} from '../../src/catalog/index';
import {createChakraCatalog} from '../../src/create-catalog';
import './resize-observer';
import {checkRules, renderMessages, surface} from '../../src/testing';

afterEach(cleanup);

const ID = 'https://example.test/chakra/conditional-render/v1';
const catalog = createChakraCatalog(defineChakraCatalog({id: ID}));
const mount = (components: A2uiComponent[], model: Record<string, unknown> = {}) =>
  renderMessages(surface(components, model, ID), {catalog});

/** The CSS rules that apply to an element through its generated class names. */
function cssOf(el: Element): string {
  const classes = [...el.classList];
  return [...document.styleSheets]
    .flatMap(sheet => [...sheet.cssRules])
    .filter(rule => classes.some(c => rule.cssText.includes(`.${c}`)))
    .map(rule => rule.cssText)
    .join('\n');
}

const BAD_RULES = [{if: {'@path': '/bad'}, then: 'error'}, {then: 'success'}];

describe('a tone that follows the data', () => {
  it('turns a Badge red or green by the data', () => {
    mount([{id: 'root', component: 'Badge', text: 'x', tone: BAD_RULES}], {bad: 3});
    expect(cssOf(screen.getByText('x'))).toMatch(/red/);
    cleanup();
    mount([{id: 'root', component: 'Badge', text: 'x', tone: BAD_RULES}], {bad: 0});
    expect(cssOf(screen.getByText('x'))).toMatch(/green/);
  });

  it('follows a data update without remounting', async () => {
    const {processor} = mount([{id: 'root', component: 'Badge', text: 'x', tone: BAD_RULES}], {bad: 0});
    const badge = screen.getByText('x');
    expect(cssOf(badge)).toMatch(/green/);
    await act(async () => {
      processor.model.surfacesMap.get('s1')!.dataModel.set('/bad', 1);
    });
    expect(screen.getByText('x')).toBe(badge);
    expect(cssOf(screen.getByText('x'))).toMatch(/red/);
  });

  it('reads a path relative to each row of a template', () => {
    mount(
      [
        {id: 'root', component: 'Row', children: {componentId: 'b', path: '/rows'}},
        {
          id: 'b',
          component: 'Badge',
          text: {'@path': 'name'},
          tone: [{if: {'@path': 'ok'}, then: 'success'}, {then: 'error'}],
        },
      ],
      {
        rows: [
          {ok: true, name: 'first'},
          {ok: false, name: 'second'},
        ],
      },
    );
    expect(cssOf(screen.getByText('first'))).toMatch(/green/);
    expect(cssOf(screen.getByText('second'))).toMatch(/red/);
  });

  it('shows the up arrow when a Stat trend rule matches', () => {
    mount(
      [
        {
          id: 'root',
          component: 'Stat',
          label: 'Orders',
          value: 5,
          change: '+2',
          trend: [{if: {'@path': '/up'}, then: 'up'}, {then: 'down'}],
        },
      ],
      {up: true},
    );
    expect(screen.getByLabelText('up')).toBeTruthy();
    expect(screen.queryByLabelText('down')).toBeNull();
  });
});

describe('every toned component accepts a rule list', () => {
  const RULES = [{if: {'@path': '/bad'}, then: 'error'}, {then: 'success'}];
  it.each([
    ['Text', {component: 'Text', text: 'x'}],
    ['Icon', {component: 'Icon', name: 'check'}],
    ['Alert', {component: 'Alert', title: 'x'}],
    ['Progress', {component: 'Progress', value: 40}],
    ['Button', {component: 'Button', label: 'x'}],
    ['Stat', {component: 'Stat', label: 'x', value: 1}],
  ])('%s', (_name, component) => {
    const html = (bad: boolean) => {
      const {container} = mount([{id: 'root', ...component, tone: RULES} as A2uiComponent], {bad});
      const out = container.innerHTML.replace(/-_r_\w+_/g, '-id');
      cleanup();
      return out;
    };
    const literal = (tone: string) => {
      const {container} = mount([{id: 'root', ...component, tone} as A2uiComponent], {});
      const out = container.innerHTML.replace(/-_r_\w+_/g, '-id');
      cleanup();
      return out;
    };
    expect(html(true)).toBe(literal('error'));
    expect(html(false)).toBe(literal('success'));
    expect(literal('error')).not.toBe(literal('success'));
  });
});

describe('the rules check', () => {
  it('passes every core family', () => {
    for (const family of ALL_FAMILIES) expect(checkRules(FAMILIES[family].apis), family).toEqual([]);
  });

  it('flags a tone prop that is not the shared conditional tone', () => {
    const broken = {
      name: 'Probe',
      schema: z
        .object({tone: TONE.optional().describe('Tone.'), ...COMMON})
        .strict()
        .describe('A probe.'),
    };
    expect(checkRules([broken])).toEqual(['Probe: "tone" is not the shared conditional tone']);
  });

  it('accepts a plain text prop beside it', () => {
    const ok = {
      name: 'Text',
      schema: z
        .object({text: C.DynamicString.describe('Text.'), ...COMMON})
        .strict()
        .describe('A probe.'),
    };
    expect(checkRules([ok])).toEqual([]);
  });
});
