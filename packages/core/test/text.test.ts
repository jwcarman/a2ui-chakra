import {describe, expect, it} from 'vitest';
import {keyed, toText} from '../src';

describe('toText', () => {
  it.each([
    [null, ''],
    [undefined, ''],
    ['plain', 'plain'],
    [42, '42'],
    [false, 'false'],
    [10n, '10'],
    [{a: 1}, '{"a":1}'],
    [[1, 'x'], '[1,"x"]'],
    [() => 1, ''],
    [Symbol('s'), ''],
  ])('%s -> %j', (value, text) => {
    expect(toText(value)).toBe(text);
  });
});

describe('keyed', () => {
  it('keys items by content and numbers repeats', () => {
    const out = keyed(['a', 'b', 'a', 'a']);
    expect(out.map(o => o.item)).toEqual(['a', 'b', 'a', 'a']);
    expect(new Set(out.map(o => o.key)).size).toBe(4);
    expect(out[0]!.key).toBe('a');
    expect(out[1]!.key).toBe('b');
  });

  it('keeps a key with its item when the list is reordered', () => {
    const before = keyed([{id: 1}, {id: 2}]);
    const after = keyed([{id: 2}, {id: 1}]);
    expect(after[0]!.key).toBe(before[1]!.key);
  });
});
