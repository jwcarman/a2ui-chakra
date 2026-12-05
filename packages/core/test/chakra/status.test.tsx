import {afterEach, describe, expect, it} from 'vitest';
import {z} from 'zod';
import {act, cleanup, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {FAMILIES, defineChakraCatalog} from '../../src/catalog/index';
import type {A2uiComponent} from '../../src/catalog/index';
import {createChakraCatalog} from '../../src/create-catalog';
import {FAMILY_UI} from '../../src/chakra/index';
import {checkRules, renderMessages, surface} from '../../src/testing';

afterEach(cleanup);

const ID = 'https://example.test/chakra/status/v1';
const def = defineChakraCatalog({id: ID});
const catalog = createChakraCatalog(def);
const mount = (components: A2uiComponent[], model: Record<string, unknown> = {}, theme = {}) =>
  renderMessages(surface(components, model, ID), {catalog, theme});

// What a model could send despite the catalog: the processor rejects it against the schemas, so to reach the components
// with a tone the catalog does not know, the same implementations are mounted under permissive schemas.
const loose = z.object({}).passthrough();
const laxId = 'https://example.test/chakra/status-lax/v1';
const laxDef = defineChakraCatalog({
  id: laxId,
  excludeFamilies: ['status'],
  extensions: [{name: 'status', apis: FAMILIES.status.apis.map(a => ({name: a.name, schema: loose}))}],
});
const laxCatalog = createChakraCatalog(laxDef, [
  {name: 'status', implementations: FAMILY_UI.status.map(i => ({...i, schema: loose}))},
]);

/** The CSS rules that apply to an element through its generated class names. */
function cssOf(el: Element): string {
  const classes = [...el.classList];
  return [...document.styleSheets]
    .flatMap(sheet => [...sheet.cssRules])
    .filter(rule => classes.some(c => rule.cssText.includes(`.${c}`)))
    .map(rule => rule.cssText)
    .join('\n');
}

/** What a component with this tone renders, to compare one tone with another. */
function look(component: Record<string, unknown>, tone?: string): string {
  const {container} = renderMessages(
    surface([{id: 'root', ...component, ...(tone ? {tone} : {})} as A2uiComponent], {}, laxId),
    {catalog: laxCatalog},
  );
  const html = container.innerHTML.replace(/-_r_\w+_/g, '-id'); // Chakra numbers its generated ids
  cleanup();
  return html;
}

describe('status family', () => {
  it('registers every component with an implementation', () => {
    expect(FAMILIES.status.apis.map(a => a.name)).toEqual([
      'Badge',
      'Alert',
      'Progress',
      'Steps',
      'Timeline',
      'EmptyState',
    ]);
    expect(FAMILY_UI.status.map(i => i.name)).toEqual([
      'Badge',
      'Alert',
      'Progress',
      'Steps',
      'Timeline',
      'EmptyState',
    ]);
    expect(FAMILIES.status.instructions).not.toBe('');
  });

  it('passes the rules check', () => {
    expect(checkRules(FAMILIES.status.apis)).toEqual([]);
  });

  it('keeps model-facing text free of analytics terms', () => {
    const text =
      FAMILIES.status.apis.map(a => JSON.stringify(a.schema.description)).join(' ') + FAMILIES.status.instructions;
    expect(text).not.toMatch(/sql|@result|revenue|spend|analytics|query/i);
  });
});

describe('every tone renders its own palette', () => {
  const TONES = ['neutral', 'info', 'success', 'warning', 'error'];
  it.each([
    ['Badge', {component: 'Badge', text: 'x'}],
    ['Alert', {component: 'Alert', title: 'x'}],
    ['Progress', {component: 'Progress', value: 40}],
    ['Timeline', {component: 'Timeline', items: [{title: 'x'}]}],
  ])('%s', (_name, component) => {
    const withTone = (tone: string) =>
      component.component === 'Timeline' ? {...component, items: [{title: 'x', tone}]} : {...component, tone};
    expect(new Set(TONES.map(t => look(withTone(t)))).size).toBe(5);
  });

  it('an Alert with tone neutral is not the info alert', () => {
    const alert = {component: 'Alert', title: 'FYI'};
    expect(look(alert, 'neutral')).not.toBe(look(alert, 'info'));
  });
});

describe('Badge', () => {
  it('shows its text', () => {
    mount([{id: 'root', component: 'Badge', text: 'Shipped', tone: 'success'}]);
    expect(screen.getByText('Shipped')).toBeTruthy();
  });

  it('colours by tone, and reads an unknown tone or none as neutral', () => {
    const badge = {component: 'Badge', text: 'x'};
    mount([{id: 'root', ...badge, tone: 'error'}]);
    expect(cssOf(screen.getByText('x'))).toMatch(/red/);
    cleanup();
    mount([{id: 'root', ...badge, tone: 'success'}]);
    expect(cssOf(screen.getByText('x'))).toMatch(/green/);
    cleanup();
    expect(look(badge, 'success')).not.toBe(look(badge, 'error'));
    expect(look(badge, 'mauve')).toBe(look(badge, 'neutral'));
    expect(look(badge)).toBe(look(badge, 'neutral'));
  });

  it('shows the named icon, and none for an unknown or missing one', () => {
    mount([{id: 'root', component: 'Badge', text: 'Paid', icon: 'check'}]);
    expect(screen.getByText('Paid').querySelector('svg')).not.toBeNull();
    cleanup();
    mount([{id: 'root', component: 'Badge', text: 'Paid'}]);
    expect(screen.getByText('Paid').querySelector('svg')).toBeNull();
  });
});

describe('Alert', () => {
  it('shows its title and description as a status message', () => {
    mount([
      {
        id: 'root',
        component: 'Alert',
        title: 'Your changes were saved.',
        description: 'They apply to new orders.',
        tone: 'success',
      },
    ]);
    expect(screen.getByText('Your changes were saved.')).toBeTruthy();
    expect(screen.getByText('They apply to new orders.')).toBeTruthy();
    expect(screen.getByRole('status')).toBeTruthy();
  });

  it('shows no description when there is none', () => {
    const {container} = mount([{id: 'root', component: 'Alert', title: 'Saved.'}]);
    expect(container.querySelector('.chakra-alert__description')).toBeNull();
  });

  it('defaults to info, and each tone looks different', () => {
    const alert = {component: 'Alert', title: 'x'};
    expect(look(alert)).toBe(look(alert, 'info'));
    expect(look(alert, 'mauve')).toBe(look(alert, 'info'));
    const looks = ['info', 'success', 'warning', 'error'].map(t => look(alert, t));
    expect(new Set(looks).size).toBe(4);
  });
});

describe('Progress', () => {
  it('shows the percentage of max through the formatter', () => {
    mount([{id: 'root', component: 'Progress', label: 'Upload', value: 50, max: 200, showValue: true}]);
    expect(screen.getByText('25%')).toBeTruthy();
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('50');
  });

  it('shows no value text unless asked', () => {
    mount([{id: 'root', component: 'Progress', label: 'Upload', value: 50}]);
    expect(screen.queryByText('50%')).toBeNull();
  });

  it('is indeterminate when the value is unset or bound to nothing', () => {
    const {container} = mount([
      {id: 'root', component: 'Progress', label: 'Waiting', value: {'@path': '/missing'}, showValue: true},
    ]);
    expect(container.querySelector('[data-state="indeterminate"]')).not.toBeNull();
    expect(screen.queryByText(/%/)).toBeNull();
  });

  it('follows its binding as the data changes', async () => {
    const {processor} = mount([{id: 'root', component: 'Progress', value: {'@path': '/done'}, showValue: true}], {
      done: 10,
    });
    expect(screen.getByText('10%')).toBeTruthy();
    await act(async () => {
      processor.processMessages([
        {version: '1.0', updateDataModel: {surfaceId: 's1', path: '/done', value: 60}},
      ] as never);
    });
    expect(screen.getByText('60%')).toBeTruthy();
  });

  it('clamps out-of-range values and ignores a bad max', () => {
    mount([{id: 'root', component: 'Progress', value: 500, max: -3, showValue: true}]);
    expect(screen.getByText('100%')).toBeTruthy();
  });

  it('draws a circle with its value inside', () => {
    const {container} = mount([
      {id: 'root', component: 'Progress', value: 75, variant: 'circle', showValue: true, label: 'Tasks'},
    ]);
    expect(container.querySelector('svg circle')).not.toBeNull();
    expect(screen.getByText('75%')).toBeTruthy();
  });

  it.each(['bar', 'circle'])('names the progressbar after its label as a %s', variant => {
    mount([{id: 'root', component: 'Progress', label: 'Uploading order history', value: 40, variant}]);
    expect(screen.getByRole('progressbar', {name: 'Uploading order history'}).getAttribute('aria-valuenow')).toBe('40');
  });

  it('colours by tone, and reads an unknown tone as neutral', () => {
    const progress = {component: 'Progress', value: 40};
    expect(look(progress, 'success')).not.toBe(look(progress, 'error'));
    expect(look(progress, 'mauve')).toBe(look(progress, 'neutral'));
  });
});

describe('Steps', () => {
  const items = [{title: 'Cart'}, {title: 'Shipping', description: 'Where to deliver'}, {title: 'Payment'}];
  const parts = (container: HTMLElement) => Array.from(container.querySelectorAll('[data-part="item"]'));

  it('marks items before value complete and the current one current', () => {
    const {container} = mount([{id: 'root', component: 'Steps', items, value: 1}]);
    const [first, second, third] = parts(container);
    expect(first?.hasAttribute('data-complete')).toBe(true);
    expect(second?.hasAttribute('data-current')).toBe(true);
    expect(second?.hasAttribute('data-complete')).toBe(false);
    expect(third?.hasAttribute('data-incomplete')).toBe(true);
    expect(screen.getByText('Where to deliver')).toBeTruthy();
  });

  it('reads value from a binding and follows it', async () => {
    const {container, processor} = mount([{id: 'root', component: 'Steps', items, value: {'@path': '/step'}}], {
      step: 2,
    });
    expect(parts(container).filter(p => p.hasAttribute('data-complete'))).toHaveLength(2);
    await act(async () => {
      processor.processMessages([
        {version: '1.0', updateDataModel: {surfaceId: 's1', path: '/step', value: 1}},
      ] as never);
    });
    expect(parts(container).filter(p => p.hasAttribute('data-complete'))).toHaveLength(1);
  });

  it('reads items from a binding, skipping malformed ones', () => {
    const {container} = mount([{id: 'root', component: 'Steps', items: {'@path': '/steps'}, value: 0}], {
      steps: [null, 'x', {title: 7}, {title: 'Only'}, {description: 'no title'}],
    });
    expect(parts(container)).toHaveLength(1);
    expect(screen.getByText('Only')).toBeTruthy();
  });

  it('completes every step when value equals the count, and clamps beyond it', () => {
    const {container} = mount([{id: 'root', component: 'Steps', items, value: 99}]);
    expect(parts(container).every(p => p.hasAttribute('data-complete'))).toBe(true);
  });

  it('starts at the first step when value is unset or negative', () => {
    const {container} = mount([{id: 'root', component: 'Steps', items, value: {'@path': '/missing'}}]);
    expect(parts(container)[0]?.hasAttribute('data-current')).toBe(true);
    cleanup();
    const negative = mount([{id: 'root', component: 'Steps', items, value: -4}]);
    expect(parts(negative.container)[0]?.hasAttribute('data-current')).toBe(true);
  });

  it('renders no items when items is not a list', () => {
    const {container} = mount([{id: 'root', component: 'Steps', items: {'@path': '/steps'}, value: 0}], {
      steps: 'oops',
    });
    expect(parts(container)).toHaveLength(0);
  });
});

describe('Timeline', () => {
  const titles = (container: HTMLElement) =>
    Array.from(container.querySelectorAll('.chakra-timeline__title')).map(t => t.textContent);

  it('renders items in order with time and description', () => {
    const {container} = mount([
      {
        id: 'root',
        component: 'Timeline',
        items: [
          {title: 'Order placed', time: 'Mar 5', tone: 'info'},
          {title: 'Shipped', description: 'Left the warehouse.', tone: 'success'},
          {title: 'Delivered'},
        ],
      },
    ]);
    expect(titles(container)).toEqual(['Order placed', 'Shipped', 'Delivered']);
    expect(screen.getByText('Mar 5')).toBeTruthy();
    expect(screen.getByText('Left the warehouse.')).toBeTruthy();
  });

  it('reads bound items, skipping malformed ones and tolerating an unknown tone', () => {
    const {container} = mount([{id: 'root', component: 'Timeline', items: {'@path': '/events'}}], {
      events: [null, 4, 'x', {description: 'no title'}, {title: 'Ok', tone: 'mauve'}, {title: 'Ok', tone: 'mauve'}],
    });
    expect(titles(container)).toEqual(['Ok', 'Ok']);
  });

  it('renders empty when bound items is not a list', () => {
    const {container} = mount([{id: 'root', component: 'Timeline', items: {'@path': '/events'}}], {events: {}});
    expect(titles(container)).toHaveLength(0);
  });

  it('colours the marker by tone', () => {
    const marker = (tone: string) => {
      const {container} = renderMessages(
        surface([{id: 'root', component: 'Timeline', items: [{title: 'x', tone}]}], {}, laxId),
        {catalog: laxCatalog},
      );
      const html = container.querySelector('.chakra-timeline__indicator')?.outerHTML ?? '';
      cleanup();
      return html;
    };
    expect(marker('success')).not.toBe(marker('error'));
    expect(marker('mauve')).toBe(marker('neutral'));
  });
});

describe('EmptyState', () => {
  it('shows title, description and the named icon', () => {
    const {container} = mount([
      {id: 'root', component: 'EmptyState', title: 'No orders yet', description: 'They appear here.', icon: 'folder'},
    ]);
    expect(screen.getByText('No orders yet')).toBeTruthy();
    expect(screen.getByText('They appear here.')).toBeTruthy();
    expect(container.querySelector('.chakra-empty-state__indicator svg')).not.toBeNull();
  });

  it('shows no icon or description when none is given', () => {
    const {container} = mount([{id: 'root', component: 'EmptyState', title: 'Nothing here'}]);
    expect(container.querySelector('.chakra-empty-state__indicator')).toBeNull();
    expect(container.querySelector('.chakra-empty-state__description')).toBeNull();
  });

  it('uses the provider icon set', () => {
    const Custom = () => <svg data-testid="custom" />;
    mount([{id: 'root', component: 'EmptyState', title: 'x', icon: 'folder'}], {}, {icons: {folder: Custom}});
    expect(screen.getByTestId('custom')).toBeTruthy();
  });

  it('renders its actions as Buttons that send their action', async () => {
    const {actions} = mount([
      {id: 'root', component: 'EmptyState', title: 'No orders yet', actions: ['create']},
      {
        id: 'create',
        component: 'Button',
        label: 'Create order',
        variant: 'solid',
        action: {event: {name: 'create', context: {}}},
      },
    ]);
    await userEvent.click(screen.getByRole('button', {name: 'Create order'}));
    expect(actions).toHaveLength(1);
    expect(actions[0]).toMatchObject({name: 'create'});
  });
});
