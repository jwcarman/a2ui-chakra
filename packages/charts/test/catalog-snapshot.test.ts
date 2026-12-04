// @vitest-environment node
import {describe, expect, it} from 'vitest';
import {defineChakraCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {charts} from '../src/catalog';

// What an agent reads about the charts: each chart's props, enums, required fields and descriptions, and the charts
// guidance. A change to any of them is an API change, so it must show up here as a reviewed snapshot diff. To accept
// an intended change, run `npx vitest run -u packages/charts/test/catalog-snapshot.test.ts`.
describe('the charts an agent sees', () => {
  const def = defineChakraCatalog({id: 'https://example.test/charts/v1', extensions: [charts]});
  const names = new Set(charts.apis.map(a => a.name));

  it('has these chart components', async () => {
    const doc = def.catalog.toJson() as {components: Record<string, unknown>};
    const chartsOnly = Object.fromEntries(Object.entries(doc.components).filter(([name]) => names.has(name)));
    expect(Object.keys(chartsOnly).sort()).toEqual([...names].sort());
    await expect(JSON.stringify(chartsOnly, null, 2) + '\n').toMatchFileSnapshot('__snapshots__/charts-catalog.json');
  });

  it('has this guidance', async () => {
    await expect(charts.instructions + '\n').toMatchFileSnapshot('__snapshots__/charts-instructions.md');
  });
});
