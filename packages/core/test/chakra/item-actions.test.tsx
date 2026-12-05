import {afterEach, describe, expect, it} from 'vitest';
import {cleanup, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {defineChakraCatalog} from '../../src/catalog/index';
import type {A2uiComponent} from '../../src/catalog/index';
import {createChakraCatalog} from '../../src/create-catalog';
import './resize-observer';
import {renderMessages, surface} from '../../src/testing';

// Menu and Breadcrumb resolve the actions inside their items themselves (see sendItemAction). These tests pin what an
// item action sends when the component is a row of a template, so any change to how that resolution is done (such as
// moving off the deprecated `context` prop) must keep relative paths and the row index pointing at the right row.
// Literal items reach the component already resolved by the binder; items bound to a path arrive raw and are resolved
// by sendItemAction, so the bound cases are the ones that guard it.

afterEach(cleanup);

const ID = 'https://example.test/chakra/item-actions/v1';
const catalog = createChakraCatalog(defineChakraCatalog({id: ID}));
const mount = (components: A2uiComponent[], model: Record<string, unknown>) =>
  renderMessages(surface(components, model, ID), {catalog});

/** An event that reports the row it was sent from: a relative path and the row index. */
const open = {event: {name: 'open', context: {id: {'@path': 'id'}, row: {'@call': '@index'}}}};
const orders = [
  {id: 'A-1', name: 'First'},
  {id: 'B-2', name: 'Second'},
  {id: 'C-3', name: 'Third'},
];

const crumbRows = (items: unknown): A2uiComponent[] => [
  {id: 'root', component: 'Column', children: {componentId: 'row', path: '/orders'}},
  {id: 'row', component: 'Breadcrumb', items},
];
const menuRows = (items: unknown): A2uiComponent[] => [
  {id: 'root', component: 'Column', children: {componentId: 'row', path: '/orders'}},
  {id: 'row', component: 'Menu', label: {'@path': 'name'}, items},
];

describe('item actions in a templated row', () => {
  it("Breadcrumb with literal items sends its own row's values", async () => {
    const {actions} = mount(crumbRows([{label: 'Open', action: open}, {label: 'Here'}]), {orders});
    await userEvent.click(screen.getAllByRole('button', {name: 'Open'})[1]!);
    await waitFor(() => expect(actions).toHaveLength(1));
    expect(actions[0]).toMatchObject({name: 'open', sourceComponentId: 'row', context: {id: 'B-2', row: 1}});
  });

  it("Breadcrumb with items bound to a relative path sends its own row's values", async () => {
    const rows = orders.map(o => ({...o, trail: [{label: 'Open', action: open}, {label: 'Here'}]}));
    const {actions} = mount(crumbRows({'@path': 'trail'}), {orders: rows});
    await userEvent.click(screen.getAllByRole('button', {name: 'Open'})[2]!);
    await waitFor(() => expect(actions).toHaveLength(1));
    expect(actions[0]).toMatchObject({name: 'open', sourceComponentId: 'row', context: {id: 'C-3', row: 2}});
  });

  it("Menu with literal items sends its own row's values", async () => {
    const {actions} = mount(menuRows([{label: 'Open order', action: open}]), {orders});
    await userEvent.click(screen.getByRole('button', {name: 'Second'}));
    await userEvent.click(await screen.findByRole('menuitem', {name: /Open order/}));
    await waitFor(() => expect(actions).toHaveLength(1));
    expect(actions[0]).toMatchObject({name: 'open', sourceComponentId: 'row', context: {id: 'B-2', row: 1}});
  });

  it("Menu with items bound to a relative path sends its own row's values", async () => {
    const rows = orders.map(o => ({...o, menu: [{label: 'Open order', action: open}]}));
    const {actions} = mount(menuRows({'@path': 'menu'}), {orders: rows});
    await userEvent.click(screen.getByRole('button', {name: 'First'}));
    await userEvent.click(await screen.findByRole('menuitem', {name: /Open order/}));
    await waitFor(() => expect(actions).toHaveLength(1));
    expect(actions[0]).toMatchObject({name: 'open', sourceComponentId: 'row', context: {id: 'A-1', row: 0}});
  });
});

describe('item actions in a template inside a template', () => {
  const groups = [
    {title: 'Open', orders: [{id: 'A-1'}, {id: 'B-2'}]},
    {title: 'Closed', orders: [{id: 'C-3'}, {id: 'D-4'}, {id: 'E-5'}]},
  ];
  const nested: A2uiComponent[] = [
    {id: 'root', component: 'Column', children: {componentId: 'group', path: '/groups'}},
    {id: 'group', component: 'Card', title: {'@path': 'title'}, child: 'list'},
    {id: 'list', component: 'Column', children: {componentId: 'row', path: 'orders'}},
    {id: 'row', component: 'Breadcrumb', items: [{label: 'Open', action: open}, {label: 'Here'}]},
  ];

  it("Breadcrumb sends the inner row's values and index", async () => {
    const {actions} = mount(nested, {groups});
    // Two rows in the first group, three in the second: the fifth button is the second group's last row.
    await userEvent.click(screen.getAllByRole('button', {name: 'Open'})[4]!);
    await waitFor(() => expect(actions).toHaveLength(1));
    expect(actions[0]).toMatchObject({name: 'open', sourceComponentId: 'row', context: {id: 'E-5', row: 2}});
  });

  it("Breadcrumb with items bound to a relative path sends the inner row's values and index", async () => {
    const trail = [{label: 'Open', action: open}, {label: 'Here'}];
    const withTrails = groups.map(g => ({...g, orders: g.orders.map(o => ({...o, trail}))}));
    const bound = nested.map(c => (c.id === 'row' ? {...c, items: {'@path': 'trail'}} : c));
    const {actions} = mount(bound, {groups: withTrails});
    await userEvent.click(screen.getAllByRole('button', {name: 'Open'})[3]!);
    await waitFor(() => expect(actions).toHaveLength(1));
    expect(actions[0]).toMatchObject({name: 'open', sourceComponentId: 'row', context: {id: 'D-4', row: 1}});
  });
});

describe('an item action that fails to resolve', () => {
  it("is reported on the surface's errors, not left as an unhandled rejection", async () => {
    const broken = {event: {name: 'open', context: {id: {'@call': 'noSuchFunction', args: {}}}}};
    // Items bound to a path arrive raw, so their actions are resolved when chosen.
    const {actions, processor} = mount([{id: 'root', component: 'Menu', label: 'Actions', items: {'@path': '/menu'}}], {
      menu: [{label: 'Open', action: broken}],
    });
    const errors: unknown[] = [];
    processor.model.surfacesMap.get('s1')!.onError.subscribe(e => {
      errors.push(e);
    });
    await userEvent.click(screen.getByRole('button', {name: 'Actions'}));
    await userEvent.click(await screen.findByRole('menuitem', {name: 'Open'}));
    await waitFor(() => expect(errors).toHaveLength(1));
    expect(actions).toEqual([]);
  });
});
