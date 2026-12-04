import {expect, it} from 'vitest';
import {VERSION} from '../src';

it('exports the package version', () => {
  expect(VERSION).toBe('0.2.0');
});
