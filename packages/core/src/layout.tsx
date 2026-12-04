import {createComponentImplementation} from '@a2ui/react';
import {Grid} from '@chakra-ui/react';
import {GridApi, layout} from './catalog/layout';
import {many} from './basic/layout';
import type {CollectionUi} from './create-catalog';

const GAP = 'var(--chakra-spacing-3)'; // the same gap as Row and Column
const MIN_COLUMN = '14rem';

/**
 * Columns sized by the grid's own width, not the window's, so a grid in a narrow card or side panel still drops to
 * one column. `columns` is a maximum: each track is at least a 1/columns share of the width (less the gaps) and at
 * least MIN_COLUMN. auto-fill keeps empty tracks, so two items in a four-column grid stay tile-width.
 */
export const gridTemplate = (columns: number): string =>
  `repeat(auto-fill, minmax(max(${MIN_COLUMN}, calc((100% - ${columns - 1} * ${GAP}) / ${columns})), 1fr))`;

const columnsOf = (value: unknown): number => (value === 3 || value === 4 ? value : 2);

/** Even columns of like items, capped at `columns`. */
export const ChakraGrid = createComponentImplementation(GridApi, ({props, buildChild}) => {
  const columns = columnsOf(props.columns);
  return (
    <Grid data-a2ui-grid="" data-columns={columns} gap="3" gridTemplateColumns={gridTemplate(columns)}>
      {many(props.children, buildChild)}
    </Grid>
  );
});

/** The Chakra implementations of the `layout` collection, matched to it by name. */
export const layoutUi: CollectionUi = {name: layout.name, implementations: [ChakraGrid]};
