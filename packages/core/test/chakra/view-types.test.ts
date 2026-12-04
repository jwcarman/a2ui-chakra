// @vitest-environment node
import {describe, expectTypeOf, it} from 'vitest';
import type {DialogApi} from '../../src/catalog/chakra/overlays';
import type {SliderApi} from '../../src/catalog/chakra/inputs';
import type {VideoApi} from '../../src/catalog/chakra/text';
import type {ViewProps} from '../../src/chakra/view';

// Type-level checks, enforced by `npm run typecheck`: a view's props are its API's resolved props, so an adapter that
// maps to a prop the Chakra component does not have fails to compile.
describe('ViewProps', () => {
  it('types a view by its API', () => {
    expectTypeOf<ViewProps<typeof VideoApi>['props']>().toHaveProperty('poster');
    expectTypeOf<ViewProps<typeof VideoApi>['props']>().not.toHaveProperty('posterUrl');
    expectTypeOf<ViewProps<typeof SliderApi>['props']['max']>().toEqualTypeOf<number>();
    expectTypeOf<ViewProps<typeof DialogApi>['props']>().not.toHaveProperty('content');
  });
});
