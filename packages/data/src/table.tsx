import {createComponentImplementation} from '@a2ui/react';
import {Box, Heading, Skeleton, Table} from '@chakra-ui/react';
import {keyed, useFormatter} from '@jwcarman/a2ui-chakra';
import type {NumberFormat} from '@jwcarman/a2ui-chakra';
import {DataTableApi} from './catalog/apis';

type Column = {key: string; label: string; align?: 'left' | 'right'; format?: NumberFormat};

const isObject = (v: unknown): v is Record<string, unknown> => v != null && typeof v === 'object';

/** Rows of detail, formatted per column. The agent writes the rows: malformed ones are skipped, never thrown on. */
export const ChakraDataTable = createComponentImplementation(DataTableApi, ({props}) => {
  const {format} = useFormatter();
  const columns = (Array.isArray(props.columns) ? (props.columns as unknown[]) : []).filter(
    (c): c is Column => isObject(c) && typeof c.key === 'string' && typeof c.label === 'string',
  );
  const align = (c: Column) => {
    const side = c.align ?? (c.format ? 'right' : 'left');
    return side === 'right' ? 'end' : 'start';
  };
  // Not yet bound: A2UI sends components before their data.
  if (props.rows === undefined || props.rows === null) {
    return (
      <Box aria-busy="true" aria-label="Loading">
        {[0, 1, 2, 3, 4].map(i => (
          <Skeleton key={i} h="9" mb="2" rounded="sm" />
        ))}
      </Box>
    );
  }
  const rows = (Array.isArray(props.rows) ? (props.rows as unknown[]) : []).filter(isObject);
  const cell = (v: unknown, f?: NumberFormat) => (typeof v === 'number' && !Number.isFinite(v) ? '' : format(v, f));
  // The caption sits above the table, outside its border, styled like a title.
  return (
    <Box>
      {props.caption ? (
        <Heading size="sm" fontFamily="body" mb="3">
          {String(props.caption)}
        </Heading>
      ) : null}
      <Table.ScrollArea borderWidth="1px" rounded="md">
        <Table.Root size="sm" interactive>
          <Table.Header>
            <Table.Row bg="bg.subtle">
              {columns.map(c => (
                <Table.ColumnHeader key={c.key} textAlign={align(c)} color="fg.muted" fontWeight="medium">
                  {c.label}
                </Table.ColumnHeader>
              ))}
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {keyed(rows).map(({key, item: r}, i) => (
              <Table.Row key={key} bg={i === props.highlightRow ? 'bg.muted' : undefined} fontWeight={i === props.highlightRow ? 'semibold' : undefined}>
                {columns.map(c => (
                  <Table.Cell key={c.key} textAlign={align(c)} css={{fontVariantNumeric: 'tabular-nums'}}>
                    {cell(r[c.key], c.format)}
                  </Table.Cell>
                ))}
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Table.ScrollArea>
    </Box>
  );
});
