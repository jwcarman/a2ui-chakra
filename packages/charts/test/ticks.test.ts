// @vitest-environment node
import {describe, expect, it} from 'vitest';
import {stackedExtent, valueTicks} from '../src/ticks';

// The value axis takes round steps a reader can count on: 1, 2, 2.5 or 5 times a power of ten, about five ticks, and
// never a step below 1 under the integer format (#6).
describe('valueTicks', () => {
  it('never repeats a label under integer: 0 to 1 is 0, 1', () => {
    expect(valueTicks([0, 1], {integer: true, zero: true})).toEqual([0, 1]);
  });

  it('counts by a whole step under integer: 0 to 7', () => {
    expect(valueTicks([3, 7], {integer: true, zero: true})).toEqual([0, 2, 4, 6, 8]);
  });

  it('takes a round step for small decimals: up to 2.1 is 0 to 2.5 by 0.5', () => {
    expect(valueTicks([1.2, 2.1], {integer: false, zero: true})).toEqual([0, 0.5, 1, 1.5, 2, 2.5]);
  });

  it('keeps money-sized values on round steps', () => {
    expect(valueTicks([1200, 4500], {integer: false, zero: true})).toEqual([0, 1000, 2000, 3000, 4000, 5000]);
  });

  it('spans negative values', () => {
    expect(valueTicks([-3, 4], {integer: true, zero: true})).toEqual([-4, -2, 0, 2, 4]);
  });

  it('draws an all-zero series on a unit axis', () => {
    expect(valueTicks([0, 0], {integer: true, zero: true})).toEqual([0, 1]);
    expect(valueTicks([0], {integer: false, zero: true})).toEqual([0, 0.25, 0.5, 0.75, 1]);
  });

  it('leaves zero out when asked: a line from 96 to 104', () => {
    expect(valueTicks([96, 104], {integer: false, zero: false})).toEqual([96, 98, 100, 102, 104]);
  });

  it('gives nothing to draw for no values', () => {
    expect(valueTicks([], {integer: false, zero: true})).toBeUndefined();
  });

  it('has no float noise in its ticks', () => {
    for (const t of valueTicks([0, 0.7], {integer: false, zero: true}) ?? []) expect(String(t).length).toBeLessThan(6);
  });
});

describe('stackedExtent', () => {
  it('sums each row: positives up, negatives down', () => {
    const rows = [
      {a: 3, b: 4},
      {a: -2, b: 5},
      {a: -1, b: -1},
    ];
    expect(stackedExtent(rows, ['a', 'b'])).toEqual([7, 5, -2, -2]);
  });

  it('skips what is not a number', () => {
    expect(stackedExtent([{a: 3, b: null}], ['a', 'b'])).toEqual([3]);
  });
});
