import {describe, expect, it} from 'vitest';
import {processMessages} from '../src/catalog';
import {SAMPLE_GROUPS} from '../src/samples';

describe('gallery samples', () => {
  it('lists Core, Layout, Data, Charts, Status, Content, Forms and Navigation components', () => {
    expect(SAMPLE_GROUPS.map(g => g.label)).toEqual(['Core', 'Layout', 'Data', 'Charts', 'Status', 'Content', 'Forms', 'Navigation']);
    const names = (label: string) => SAMPLE_GROUPS.find(g => g.label === label)?.components.map(c => c.name);
    expect(names('Core')).toContain('Button');
    expect(names('Core')).not.toContain('Grid');
    expect(names('Layout')).toEqual(['Grid']);
    expect(names('Data')).toEqual(['DataTable', 'Insight', 'Stat']);
    expect(names('Charts')).toContain('Sparkline');
    expect(names('Status')).toEqual(['Alert', 'Badge', 'EmptyState', 'Progress', 'Steps', 'Timeline']);
    expect(names('Content')).toEqual(['Avatar', 'Blockquote', 'CodeBlock', 'DataList', 'Link', 'QrCode']);
    expect(names('Forms')).toEqual(['Fieldset', 'NumberInput', 'PinInput', 'RatingGroup', 'SegmentedControl', 'Select', 'Switch', 'TagsInput']);
    expect(names('Navigation')).toEqual(['Accordion', 'Breadcrumb', 'Drawer', 'Menu', 'Pagination']);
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
