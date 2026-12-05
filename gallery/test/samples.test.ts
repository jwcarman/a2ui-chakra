import {describe, expect, it} from 'vitest';
import {BASIC_CATALOG_ID} from '@jwcarman/a2ui-chakra/catalog';
import {GALLERY_CATALOG_ID, processMessages} from '../src/catalog';
import {SAMPLE_GROUPS, findComponent} from '../src/samples';

const catalogOf = (route: string) =>
  (findComponent(route)?.samples[0]?.messages[0] as {createSurface: {catalogId: string}}).createSurface.catalogId;

describe('gallery samples', () => {
  it('lists one group per Chakra catalog family, then Charts, then the basic catalog', () => {
    expect(SAMPLE_GROUPS.map(g => g.label)).toEqual([
      'Layout',
      'Text',
      'Inputs',
      'Overlays',
      'Navigation',
      'Status',
      'Data',
      'Charts',
      'Basic',
    ]);
    const names = (label: string) => SAMPLE_GROUPS.find(g => g.label === label)?.components.map(c => c.name);
    expect(names('Layout')).toEqual(['Accordion', 'Card', 'Column', 'Divider', 'Grid', 'Row', 'Tabs']);
    expect(names('Text')).toEqual([
      'Audio',
      'Avatar',
      'Blockquote',
      'CodeBlock',
      'DataList',
      'Heading',
      'Icon',
      'Image',
      'Link',
      'QrCode',
      'Text',
      'Video',
    ]);
    expect(names('Inputs')).toEqual([
      'Button',
      'Checkbox',
      'CheckboxGroup',
      'DateTimeInput',
      'Fieldset',
      'Form',
      'Menu',
      'MoneyInput',
      'MultiSelect',
      'NumberInput',
      'PinInput',
      'RadioGroup',
      'Rating',
      'SegmentedControl',
      'Select',
      'Slider',
      'Switch',
      'TagsInput',
      'TextField',
    ]);
    expect(names('Overlays')).toEqual(['Dialog', 'Drawer']);
    expect(names('Navigation')).toEqual(['Breadcrumb', 'Pagination']);
    expect(names('Status')).toEqual(['Alert', 'Badge', 'EmptyState', 'Progress', 'Steps', 'Timeline']);
    expect(names('Data')).toEqual(['DataTable', 'Stat']);
    expect(names('Charts')).toEqual([
      'AreaChart',
      'BarChart',
      'BarList',
      'BarSegment',
      'DonutChart',
      'LineChart',
      'RadarChart',
      'ScatterChart',
      'Sparkline',
    ]);
    expect(names('Basic')).toEqual([
      'AudioPlayer',
      'Button',
      'Card',
      'CheckBox',
      'ChoicePicker',
      'Column',
      'DateTimeInput',
      'Divider',
      'Icon',
      'Image',
      'List',
      'Modal',
      'Row',
      'Slider',
      'Tabs',
      'Text',
      'TextField',
      'Video',
    ]);
  });

  it('gives each component a route; the basic catalog repeats names, so its routes are prefixed and every route is unique', () => {
    const routes = SAMPLE_GROUPS.flatMap(g => g.components.map(c => c.route));
    expect(new Set(routes).size).toBe(routes.length);
    expect(catalogOf('Text')).toBe(GALLERY_CATALOG_ID);
    expect(catalogOf('basic/Text')).toBe(BASIC_CATALOG_ID);
  });

  it('renders the family groups and Charts through the gallery catalog, the Basic group through the basic catalog', () => {
    for (const group of SAMPLE_GROUPS) {
      const expected = group.label === 'Basic' ? BASIC_CATALOG_ID : GALLERY_CATALOG_ID;
      for (const c of group.components) expect(catalogOf(c.route), `${group.label} / ${c.name}`).toBe(expected);
    }
  });

  it('processes every sample without error', () => {
    for (const group of SAMPLE_GROUPS) {
      for (const component of group.components) {
        for (const sample of component.samples) {
          const result = processMessages(sample.messages, () => undefined);
          expect(result.error, `${component.name}: ${sample.title}`).toBeUndefined();
        }
      }
    }
  });
});
