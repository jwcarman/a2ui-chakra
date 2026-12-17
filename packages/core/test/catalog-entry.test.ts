// @vitest-environment node
import {expect, it} from 'vitest';

// `@jwcarman/a2ui-chakra/catalog` is public API: it exports what an agent server, the charts extension and an
// extension author need, and not the rule-checking internals that only checkRules uses.
it('exports the extension-author API and no rule-checking internals', async () => {
  const entry = await import('../src/catalog/index');
  expect(Object.keys(entry).sort()).toEqual(
    [
      'ALL_FAMILIES',
      'BASIC_CATALOG_ID',
      'CHART_FORMAT',
      'COMMON',
      'CommonSchemas',
      'CONTACT_CASES',
      'CONVENTIONS',
      'CURRENCY_OR_MONEY',
      'FAMILIES',
      'FORMAT',
      'MONEY_SCHEMA',
      'NUMBER_CASES',
      'ORIENTATION',
      'SIZE',
      'STAT_FORMAT',
      'TONE',
      'VALUE_FORMAT',
      'VISIBLE',
      'WEIGHT',
      'conditional',
      'defineChakraCatalog',
      'defineContainer',
      'defineInput',
      'isConditionalOf',
      'listOf',
      'rowsAt',
      'valueSchema',
    ].sort(),
  );
});
