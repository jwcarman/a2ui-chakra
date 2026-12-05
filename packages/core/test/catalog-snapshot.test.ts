// @vitest-environment node
import {describe, expect, it} from 'vitest';
import {defineChakraCatalog} from '../src/catalog/index';

// The catalog document and instructions are what an agent reads: every component, prop, enum, required field and
// description. A change to any of them is an API change, so it must show up here as a reviewed snapshot diff. To
// accept an intended change, run `npx vitest run -u packages/core/test/catalog-snapshot.test.ts`.
describe('the Chakra catalog an agent sees', () => {
  const def = defineChakraCatalog({id: 'https://example.test/chakra/v1'});

  it('has this catalog document', async () => {
    await expect(JSON.stringify(def.catalog.toJson(), null, 2) + '\n').toMatchFileSnapshot(
      '__snapshots__/chakra-catalog.json',
    );
  });

  it('has these instructions', async () => {
    await expect(def.instructions + '\n').toMatchFileSnapshot('__snapshots__/chakra-instructions.md');
  });
});
