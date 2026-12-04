import {afterEach, describe, expect, it} from 'vitest';
import {cleanup, screen} from '@testing-library/react';
import {renderMessages, surface} from '../src/testing';

afterEach(cleanup);

/** The flex item that holds `el` directly inside a flex container: its nearest ancestor whose parent is `display: flex`. */
function flexItem(el: HTMLElement): HTMLElement {
  let node: HTMLElement | null = el;
  while (node?.parentElement && getComputedStyle(node.parentElement).display !== 'flex') node = node.parentElement;
  if (!node) throw new Error('no flex item');
  return node;
}
const grow = (el: HTMLElement) => getComputedStyle(flexItem(el)).flexGrow;

describe('weight', () => {
  it.each(['Row', 'Column', 'List'])('%s wraps weighted children with flex-grow and leaves the others alone', async container => {
    renderMessages(
      surface([
        {id: 'root', component: container, children: ['a', 'b', 'c']},
        {id: 'a', component: 'Text', text: 'Alpha', weight: 2},
        {id: 'b', component: 'Text', text: 'Beta', weight: 1},
        {id: 'c', component: 'Text', text: 'Gamma'},
      ]),
    );
    expect(grow(await screen.findByText('Alpha'))).toBe('2');
    expect(grow(await screen.findByText('Beta'))).toBe('1');
    expect(['', '0']).toContain(grow(await screen.findByText('Gamma')));
  });
});

describe('accessibility', () => {
  const label = 'Save draft';
  const description = 'Keeps your work for later';
  // @a2ui/react announces the description with aria-description on the element passed as accessibilityRef.
  const describedBy = (el: HTMLElement) => el.getAttribute('aria-description');

  it('Button: label is the accessible name, description is announced', async () => {
    renderMessages(
      surface([
        {id: 'root', component: 'Button', child: 't', action: {event: {name: 'x'}}, accessibility: {label, description}},
        {id: 't', component: 'Text', text: 'Go'},
      ]),
    );
    const button = await screen.findByRole('button', {name: label});
    expect(describedBy(button)).toContain(description);
  });

  it('TextField', async () => {
    renderMessages(surface([{id: 'root', component: 'TextField', label: 'Name', value: '', accessibility: {label, description}}]));
    const input = await screen.findByRole('textbox', {name: label});
    expect(describedBy(input)).toContain(description);
  });

  it('Image', async () => {
    renderMessages(surface([{id: 'root', component: 'Image', url: 'https://example.com/a.png', accessibility: {label, description}}]));
    const img = await screen.findByLabelText(label);
    expect(describedBy(img)).toContain(description);
  });
});

describe('Icon', () => {
  it('draws an SVG path with currentColor fill at size 20', () => {
    const d = 'M12 2l3 7h7l-5.5 4.5L18 21l-6-4-6 4 1.5-7.5L2 9h7z';
    const {container} = renderMessages(surface([{id: 'root', component: 'Icon', name: {svgPath: d}}]));
    const svg = container.querySelector('svg');
    expect(svg).toBeTruthy();
    expect(svg?.querySelector('path')?.getAttribute('d')).toBe(d);
    expect(svg?.getAttribute('fill')).toBe('currentColor');
    expect(svg?.getAttribute('width')).toBe('20');
    expect(svg?.getAttribute('height')).toBe('20');
  });

  it('draws a bound SVG path', () => {
    const {container} = renderMessages(surface([{id: 'root', component: 'Icon', name: {svgPath: {'@path': '/p'}}}], {p: 'M0 0h10v10z'}));
    expect(container.querySelector('svg path')?.getAttribute('d')).toBe('M0 0h10v10z');
  });
});

describe('option inputs are named by their own label', () => {
  it('single CheckBox', async () => {
    renderMessages(surface([{id: 'root', component: 'CheckBox', label: 'Agree', value: false}]));
    expect(await screen.findByRole('checkbox', {name: 'Agree'})).toBeTruthy();
  });

  it('ChoicePicker checkboxes and radios', async () => {
    const options = [{label: 'Alpha', value: 'a'}, {label: 'Beta', value: 'b'}];
    renderMessages(surface([{id: 'root', component: 'ChoicePicker', label: 'Pick', variant: 'multipleSelection', options, value: []}]));
    expect(await screen.findByRole('checkbox', {name: 'Alpha'})).toBeTruthy();
    expect(screen.getByRole('checkbox', {name: 'Beta'})).toBeTruthy();
    cleanup();
    renderMessages(surface([{id: 'root', component: 'ChoicePicker', label: 'Pick', variant: 'mutuallyExclusive', options, value: []}]));
    expect(await screen.findByRole('radio', {name: 'Alpha'})).toBeTruthy();
    expect(screen.getByRole('radio', {name: 'Beta'})).toBeTruthy();
  });
});

describe('Video and AudioPlayer', () => {
  it('are full width with a Chakra radius, not inline styles', () => {
    const {container} = renderMessages(
      surface([
        {id: 'root', component: 'Column', children: ['v', 'a']},
        {id: 'v', component: 'Video', url: 'https://example.com/v.mp4'},
        {id: 'a', component: 'AudioPlayer', url: 'https://example.com/a.mp3'},
      ]),
    );
    for (const el of [container.querySelector('video'), container.querySelector('audio')]) {
      expect(el?.getAttribute('style')).toBeNull();
      expect(getComputedStyle(el as Element).width).toBe('100%');
    }
  });
});
