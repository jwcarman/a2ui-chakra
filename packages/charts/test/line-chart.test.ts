// @vitest-environment node
import {describe, expect, it} from 'vitest';
import {indexBase} from '../src/line-chart';

// A normalized LineChart draws each value as v / base * 100. The base must be a real starting value: dividing by 0, or
// falling back to 1, would draw the raw values times 100 under a caption that says "indexed to 100".

describe('indexBase', () => {
  it('is the first value of the series', () => {
    expect(indexBase([{a: 4}, {a: 8}], 'a')).toBe(4);
  });

  it('skips a first value of 0, or a gap, and uses the first finite non-zero value', () => {
    expect(indexBase([{a: 0}, {a: null}, {a: 5}, {a: 10}], 'a')).toBe(5);
  });

  it('is undefined when the series has no non-zero value, so the line is not drawn', () => {
    expect(indexBase([{a: 0}, {}], 'a')).toBeUndefined();
  });
});
