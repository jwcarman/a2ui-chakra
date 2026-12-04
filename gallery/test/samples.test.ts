import {describe, expect, it} from 'vitest';
import {processMessages} from '../src/catalog';
import {SAMPLE_GROUPS} from '../src/samples';

describe('gallery samples', () => {
  it('lists Core, Data and Charts components', () => {
    expect(SAMPLE_GROUPS.map(g => g.label)).toEqual(['Core', 'Data', 'Charts']);
    const names = (label: string) => SAMPLE_GROUPS.find(g => g.label === label)?.components.map(c => c.name);
    expect(names('Core')).toContain('Button');
    expect(names('Data')).toEqual(['DataTable', 'Insight', 'Stat']);
    expect(names('Charts')).toContain('Sparkline');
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
