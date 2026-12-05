import {useState} from 'react';
import type {ReactNode} from 'react';
import {Box, Flex, Heading, SegmentGroup, Table, Text} from '@chakra-ui/react';
import {axisLabel, keyed, useA2uiTheme} from '@jwcarman/a2ui-chakra';

/** A table column: a field of the rows, its heading, and for a value column how its cells are shown. */
export type TableColumn = {key: string; label: string; format?: (v: unknown) => string};
export type ChartTable = {columns: TableColumn[]; rows: Record<string, unknown>[]};

const VIEWS = [
  {value: 'chart', label: 'Chart'},
  {value: 'table', label: 'Table'},
];

/**
 * What every chart sits in: its title and description, and the one Chart/Table toggle in the same place. The table shows
 * the chart's own fields: values with the column's format, other fields as text (times as axis labels). A chart with no
 * rows says so (its `emptyText`, else the provider's `messages.noData`) in place of the chart, with no toggle.
 */
export function ChartFrame({
  title,
  description,
  table,
  emptyText,
  children,
}: Readonly<{title?: string; description?: string; table: ChartTable; emptyText?: string; children: ReactNode}>) {
  const [view, setView] = useState('chart');
  const {messages} = useA2uiTheme();
  const empty = table.rows.length === 0;
  const columns = keyed(table.columns);
  const cell = (v: unknown, show?: (v: unknown) => string): string => {
    if (v === null || v === undefined || !show) return axisLabel(v);
    return typeof v === 'number' && !Number.isFinite(v) ? '' : show(v);
  };
  const numeric = (c: TableColumn) => c.format !== undefined;
  return (
    <Box>
      <Flex justify="space-between" align="start" gap="3" mb="3" wrap="wrap">
        <Box>
          {title ? (
            <Heading size="sm" fontFamily="body">
              {title}
            </Heading>
          ) : null}
          {description ? (
            <Text fontSize="sm" color="fg.muted">
              {description}
            </Text>
          ) : null}
        </Box>
        {empty ? null : (
          <SegmentGroup.Root
            size="xs"
            value={view}
            onValueChange={e => setView(e.value ?? 'chart')}
            aria-label="View as"
          >
            <SegmentGroup.Indicator />
            <SegmentGroup.Items items={VIEWS} />
          </SegmentGroup.Root>
        )}
      </Flex>
      {empty ? (
        <Text fontSize="sm" color="fg.muted" py="6" textAlign="center">
          {emptyText || messages?.noData || 'No data yet'}
        </Text>
      ) : null}
      {!empty && view === 'table' ? (
        <Table.ScrollArea borderWidth="1px" rounded="md" maxH="520px">
          <Table.Root size="sm" interactive stickyHeader>
            <Table.Header>
              <Table.Row bg="bg.subtle">
                {columns.map(({key, item: c}) => (
                  <Table.ColumnHeader
                    key={key}
                    textAlign={numeric(c) ? 'end' : 'start'}
                    color="fg.muted"
                    fontWeight="medium"
                  >
                    {c.label}
                  </Table.ColumnHeader>
                ))}
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {keyed(table.rows).map(({key: rowKey, item: r}) => (
                <Table.Row key={rowKey}>
                  {columns.map(({key, item: c}) => (
                    <Table.Cell
                      key={key}
                      textAlign={numeric(c) ? 'end' : 'start'}
                      css={{fontVariantNumeric: 'tabular-nums'}}
                    >
                      {cell(r[c.key], c.format)}
                    </Table.Cell>
                  ))}
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
      ) : null}
      {!empty && view !== 'table' ? children : null}
    </Box>
  );
}
