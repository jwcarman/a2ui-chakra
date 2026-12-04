import {describe, expect, it} from 'vitest';
import {BASIC_CATALOG_ID} from '@jwcarman/a2ui-chakra/catalog';
import {GALLERY_CHAKRA_CATALOG_ID, processMessages} from '../src/catalog';
import {SAMPLE_GROUPS, findComponent} from '../src/samples';

describe('gallery samples', () => {
  it('lists Core, Layout, Data, Charts, Status, Content, Forms and Navigation components, then the Chakra catalog families', () => {
    expect(SAMPLE_GROUPS.map(g => g.label)).toEqual(['Core', 'Layout', 'Data', 'Charts', 'Status', 'Content', 'Forms', 'Navigation', 'Chakra · Layout', 'Chakra · Text', 'Chakra · Inputs', 'Chakra · Overlays', 'Chakra · Navigation', 'Chakra · Status', 'Chakra · Data']);
    const names = (label: string) => SAMPLE_GROUPS.find(g => g.label === label)?.components.map(c => c.name);
    expect(names('Core')).toContain('Button');
    expect(names('Core')).not.toContain('Grid');
    expect(names('Layout')).toEqual(['Grid']);
    expect(names('Data')).toEqual(['DataTable', 'Insight', 'Stat']);
    expect(names('Charts')).toEqual(['AreaChart', 'BarChart', 'BarList', 'BarSegment', 'DonutChart', 'LineChart', 'RadarChart', 'ScatterChart', 'Sparkline']);
    expect(names('Status')).toEqual(['Alert', 'Badge', 'EmptyState', 'Progress', 'Steps', 'Timeline']);
    expect(names('Content')).toEqual(['Avatar', 'Blockquote', 'CodeBlock', 'DataList', 'Link', 'QrCode']);
    expect(names('Forms')).toEqual(['Fieldset', 'NumberInput', 'PinInput', 'RatingGroup', 'SegmentedControl', 'Select', 'Switch', 'TagsInput']);
    expect(names('Navigation')).toEqual(['Accordion', 'Breadcrumb', 'Drawer', 'Menu', 'Pagination']);
    expect(names('Chakra · Layout')).toEqual(['Accordion', 'Card', 'Column', 'Divider', 'Grid', 'Row', 'Tabs']);
    expect(names('Chakra · Text')).toEqual(['Audio', 'Avatar', 'Blockquote', 'CodeBlock', 'DataList', 'Heading', 'Icon', 'Image', 'Link', 'QrCode', 'Text', 'Video']);
    expect(names('Chakra · Inputs')).toEqual([
      'Button', 'Checkbox', 'CheckboxGroup', 'DateTimeInput', 'Fieldset', 'Menu', 'NumberInput', 'PinInput', 'RadioGroup', 'Rating', 'SegmentedControl', 'Select', 'Slider', 'Switch', 'TagsInput', 'TextField',
    ]);
    expect(names('Chakra · Overlays')).toEqual(['Dialog', 'Drawer']);
    expect(names('Chakra · Navigation')).toEqual(['Breadcrumb', 'Pagination']);
    expect(names('Chakra · Status')).toEqual(['Alert', 'Badge', 'EmptyState', 'Progress', 'Steps', 'Timeline']);
    expect(names('Chakra · Data')).toEqual(['DataTable', 'Stat']);
  });

  it('gives each component a route; the Chakra catalog repeats names, so its routes are prefixed and every route is unique', () => {
    const routes = SAMPLE_GROUPS.flatMap(g => g.components.map(c => c.route));
    expect(new Set(routes).size).toBe(routes.length);
    const catalogOf = (route: string) => (findComponent(route)?.samples[0]?.messages[0] as {createSurface: {catalogId: string}}).createSurface.catalogId;
    expect(catalogOf('Text')).toBe(BASIC_CATALOG_ID);
    expect(catalogOf('chakra/Text')).toBe(GALLERY_CHAKRA_CATALOG_ID);
  });

  it('renders the Charts group through the Chakra catalog', () => {
    const charts = SAMPLE_GROUPS.find(g => g.label === 'Charts')?.components ?? [];
    for (const c of charts) expect((c.samples[0]?.messages[0] as {createSurface: {catalogId: string}}).createSurface.catalogId, c.name).toBe(GALLERY_CHAKRA_CATALOG_ID);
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
