import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {expect, it} from 'vitest';
import {VERSION} from '../src';

const manifest = JSON.parse(readFileSync(resolve(import.meta.dirname, '../package.json'), 'utf8')) as {version: string};

it('exports the package version from package.json', () => {
  expect(VERSION).toBe(manifest.version);
});

it('exports the hooks an extension builds on, and not the built-in implementations', async () => {
  const root: Record<string, unknown> = await import('../src');
  for (const hook of ['useComponentNode', 'useBoundPath', 'useSendItemAction', 'useHostedField'])
    expect(typeof root[hook], hook).toBe('function');
  expect(root.FAMILY_UI).toBeUndefined();
  expect(root.FormProvider).toBeUndefined();
  expect(typeof root.A2uiFormProvider).toBe('function');
});

it('exports the money and contact helpers and ValueCell from the root, and the format enums from the catalog entry', async () => {
  const root: Record<string, unknown> = await import('../src');
  for (const name of [
    'ValueCell',
    'formatMoney',
    'parseAmount',
    'isMoney',
    'digitsOf',
    'toE164',
    'phoneDisplay',
    'isEmail',
    'isWebUrl',
  ])
    expect(typeof root[name], name).toBe('function');
  const catalog: Record<string, unknown> = await import('../src/catalog/index');
  for (const name of ['CHART_FORMAT', 'STAT_FORMAT', 'VALUE_FORMAT']) expect(catalog[name], name).toBeDefined();
});
