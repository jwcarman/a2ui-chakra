// The basic catalog's layout components, rendered by the Chakra catalog's Row, Column, Card, Tabs, Dialog and Divider.
import {createComponentImplementation} from '@a2ui/react';
import {CardApi, ColumnApi, DividerApi, ListApi, ModalApi, RowApi, TabsApi} from '@a2ui/web_core/catalogs/basic/v1';
import {many} from '../chakra/children';
import {CardView, ColumnView, DividerView, LinearLayout, RowView, TabsView, withWeight} from '../chakra/layout';
import {DialogView} from '../chakra/overlays';
import {toText} from '../text';
import {passOn} from './pass';

export const BasicRow = withWeight(
  createComponentImplementation(RowApi, ({props, ...rest}) => (
    <RowView {...passOn(rest)} props={{children: props.children, justify: props.justify, align: props.align}} />
  )),
  () => 'row',
);

export const BasicColumn = withWeight(
  createComponentImplementation(ColumnApi, ({props, ...rest}) => (
    <ColumnView {...passOn(rest)} props={{children: props.children, justify: props.justify, align: props.align}} />
  )),
  () => 'column',
);

/** A vertical List is a Column; a horizontal one is a Row that scrolls sideways instead of wrapping. */
export const BasicList = withWeight(
  createComponentImplementation(ListApi, ({props, ...rest}) =>
    props.direction === 'horizontal' ? (
      <LinearLayout direction="row" scroll align={props.align}>
        {many(props.children, rest.buildChild)}
      </LinearLayout>
    ) : (
      <ColumnView {...passOn(rest)} props={{children: props.children, align: props.align}} />
    ),
  ),
  p => (p.direction === 'horizontal' ? 'row' : 'column'),
);

export const BasicCard = createComponentImplementation(CardApi, ({props, ...rest}) => (
  <CardView {...passOn(rest)} props={{child: props.child}} />
));

/** Each tab's title is shown as text, so a bound title that resolves to nothing keeps its tab (the Chakra Tabs skips a tab without a text title). */
export const BasicTabs = createComponentImplementation(TabsApi, ({props, ...rest}) => (
  <TabsView
    {...passOn(rest)}
    props={{items: (props.tabs ?? []).map(t => ({title: toText(t.title), child: t.child}))}}
  />
));

/** A Modal is a Dialog without a title. */
export const BasicModal = createComponentImplementation(ModalApi, ({props, ...rest}) => (
  <DialogView {...passOn(rest)} props={{trigger: props.trigger, child: props.content}} />
));

export const BasicDivider = createComponentImplementation(DividerApi, ({props, ...rest}) => (
  <DividerView {...passOn(rest)} props={{orientation: props.axis}} />
));
