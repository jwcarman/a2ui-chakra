import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {expect, it} from 'vitest';
import {VERSION} from '../src';

const manifest = JSON.parse(readFileSync(resolve(import.meta.dirname, '../package.json'), 'utf8')) as {version: string};

it('exports the package version from package.json', () => {
  expect(VERSION).toBe(manifest.version);
});
