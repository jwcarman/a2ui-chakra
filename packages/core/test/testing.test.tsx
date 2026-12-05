import {describe, expect, it} from 'vitest';
import {screen} from '@testing-library/react';
import {createComponentImplementation} from '@a2ui/react';
import {z} from 'zod';
import {ALL_FAMILIES, defineChakraCatalog} from '../src/catalog/index';
import {createChakraCatalog} from '../src/index';
import {renderMessages, surface} from '../src/testing';

describe('surface', () => {
  it('builds createSurface and updateDataModel for s1', () => {
    expect(surface([{id: 'root', component: 'Text', text: 'hi'}], {a: 1}, 'cat')).toEqual([
      {
        version: '1.0',
        createSurface: {surfaceId: 's1', catalogId: 'cat', components: [{id: 'root', component: 'Text', text: 'hi'}]},
      },
      {version: '1.0', updateDataModel: {surfaceId: 's1', path: '/', value: {a: 1}}},
    ]);
  });

  it('renderMessages renders an extension component from a custom catalog', () => {
    const StatApi = {name: 'Stat', schema: z.object({label: z.string()})};
    const def = defineChakraCatalog({
      id: 'https://example.test/cat/v1',
      excludeFamilies: ALL_FAMILIES,
      extensions: [{name: 'a', apis: [StatApi]}],
    });
    const Stat = createComponentImplementation(StatApi, ({props}) => <span>{String(props.label)}</span>);
    const catalog = createChakraCatalog(def, [{name: 'a', implementations: [Stat]}]);
    const {actions, processor} = renderMessages(
      surface([{id: 'root', component: 'Stat', label: 'Revenue'}], {}, def.id),
      {catalog},
    );
    expect(screen.getByText('Revenue')).toBeTruthy();
    expect(actions).toEqual([]);
    expect([...processor.model.surfacesMap.keys()]).toEqual(['s1']);
  });
});
