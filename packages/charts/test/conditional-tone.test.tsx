import './setup';
import {afterAll, afterEach, beforeAll, describe, expect, it} from 'vitest';
import {cleanup} from '@testing-library/react';
import {createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {defineChakraCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {renderMessages, surface} from '@jwcarman/a2ui-chakra/testing';
import {charts} from '../src/catalog';
import {chartsUi} from '../src';

// jsdom has no layout, so Recharts draws nothing in a 0x0 container; give elements a size so the line is drawn.
const size = {clientWidth: 600, clientHeight: 400};
const saved = new Map<string, PropertyDescriptor | undefined>();
beforeAll(() => {
  for (const [prop, value] of Object.entries(size)) {
    saved.set(prop, Object.getOwnPropertyDescriptor(HTMLElement.prototype, prop));
    Object.defineProperty(HTMLElement.prototype, prop, {configurable: true, get: () => value});
  }
});
afterAll(() => {
  for (const [prop, descriptor] of saved) {
    if (descriptor) Object.defineProperty(HTMLElement.prototype, prop, descriptor);
  }
});
afterEach(cleanup);

const def = defineChakraCatalog({id: 'https://example.test/charts-tone/v1', extensions: [charts]});
const catalog = createChakraCatalog(def, [chartsUi]);

/** What a Sparkline with this tone draws, with the data holding `bad`. */
function html(tone: unknown, bad = false): string {
  const {container} = renderMessages(
    surface(
      [{id: 'root', component: 'Sparkline', data: {'@path': '/d'}, y: 'a', tone}],
      {d: [{a: 1}, {a: 2}], bad},
      def.id,
    ),
    {catalog},
  );
  const out = container.innerHTML.replace(/_r_\w+_|-_r_\w+_/g, 'id').replace(/recharts\d+/g, 'recharts');
  cleanup();
  return out;
}

describe('a Sparkline tone that follows the data', () => {
  const rules = [{if: {'@path': '/bad'}, then: 'error'}, {then: 'success'}];

  it('draws the tone its rules give', () => {
    expect(html(rules, true)).toBe(html('error'));
    expect(html(rules, false)).toBe(html('success'));
    expect(html('error')).not.toBe(html('success'));
  });
});
