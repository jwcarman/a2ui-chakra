import {afterEach, describe, expect, it} from 'vitest';
import {cleanup, fireEvent, render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {A2uiChakraProvider} from '@jwcarman/a2ui-chakra';
import {Sidebar} from '../src/Sidebar';
import {SAMPLE_GROUPS} from '../src/samples';

afterEach(cleanup);

const groupOf = (route: string) => SAMPLE_GROUPS.find(g => g.components.some(c => c.route === route))!;
const otherGroup = (route: string) => SAMPLE_GROUPS.find(g => g !== groupOf(route))!;
const trigger = (label: string) => screen.getByRole('button', {name: label});

const mount = (current: string) =>
  render(
    <A2uiChakraProvider>
      <Sidebar current={current} />
    </A2uiChakraProvider>,
  );

describe('Sidebar', () => {
  it('opens only the group holding the current page', () => {
    mount('Button');
    expect(trigger(groupOf('Button').label).getAttribute('aria-expanded')).toBe('true');
    expect(trigger(otherGroup('Button').label).getAttribute('aria-expanded')).toBe('false');
  });

  it('marks the current page', () => {
    mount('Button');
    expect(screen.getByRole('link', {name: 'Button', current: 'page'})).toBeTruthy();
  });

  it('opens a closed group when its heading is pressed', async () => {
    mount('Button');
    const label = otherGroup('Button').label;
    await userEvent.click(trigger(label));
    expect(trigger(label).getAttribute('aria-expanded')).toBe('true');
  });

  it('opens the group of a page reached some other way', () => {
    const {rerender} = mount('Button');
    const basic = SAMPLE_GROUPS.find(g => g.components.some(c => c.route.startsWith('basic/')))!;
    expect(trigger(basic.label).getAttribute('aria-expanded')).toBe('false');
    const [first] = basic.components;
    rerender(
      <A2uiChakraProvider>
        <Sidebar current={first!.route} />
      </A2uiChakraProvider>,
    );
    expect(trigger(basic.label).getAttribute('aria-expanded')).toBe('true');
    expect(trigger(groupOf('Button').label).getAttribute('aria-expanded')).toBe('false');
  });

  it('filters the links by name and opens every group with a match', () => {
    mount('Button');
    fireEvent.change(screen.getByRole('searchbox', {name: 'Filter components'}), {target: {value: 'chart'}});
    expect(screen.getByRole('link', {name: 'BarChart', hidden: true})).toBeTruthy();
    expect(screen.queryByRole('link', {name: 'Checkbox', hidden: true})).toBeNull();
    const charts = groupOf('BarChart').label;
    expect(trigger(charts).getAttribute('aria-expanded')).toBe('true');
  });

  it('says so when nothing matches', () => {
    mount('Button');
    fireEvent.change(screen.getByRole('searchbox', {name: 'Filter components'}), {target: {value: 'zzz'}});
    expect(screen.getByText('No components match “zzz”.')).toBeTruthy();
  });
});
