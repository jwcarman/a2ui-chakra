import {useState} from 'react';
import type {ReactNode} from 'react';
import {Box, Flex, Heading, SegmentGroup, Table, Text} from '@chakra-ui/react';
import {axisLabel, keyed, useFormatter} from '@jwcarman/a2ui-chakra';
import type {NumberFormat} from '@jwcarman/a2ui-chakra';

export type TableColumn = {key: string; label: string; format?: NumberFormat};
export type ChartTable = {columns: TableColumn[]; rows: Record<string, unknown>[]};

const VIEWS = [
  {value: 'chart', label: 'Chart'},
  {value: 'table', label: 'Table'},
];

/**
 * What every chart sits in: its title and description, and the one Chart/Table toggle in the same place. The table shows
 * the chart's own fields: numbers with the column's format, other values as text (times as axis labels).
 */
export function ChartFrame({title, description, table, children}: Readonly<{title?: string; description?: string; table: ChartTable; children: ReactNode}>) {
  const [view, setView] = useState('chart');
  const {format} = useFormatter();
  const columns = keyed(table.columns);
  const cell = (v: unknown, f?: NumberFormat): string => {
    if (typeof v !== 'number') return axisLabel(v);
    return Number.isFinite(v) ? format(v, f) : '';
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
        <SegmentGroup.Root size="xs" value={view} onValueChange={e => setView(e.value ?? 'chart')} aria-label="View as">
          <SegmentGroup.Indicator />
          <SegmentGroup.Items items={VIEWS} />
        </SegmentGroup.Root>
      </Flex>
      {view === 'table' ? (
        <Table.ScrollArea borderWidth="1px" rounded="md" maxH="520px">
          <Table.Root size="sm" interactive stickyHeader>
            <Table.Header>
              <Table.Row bg="bg.subtle">
                {columns.map(({key, item: c}) => (
                  <Table.ColumnHeader key={key} textAlign={numeric(c) ? 'end' : 'start'} color="fg.muted" fontWeight="medium">
                    {c.label}
                  </Table.ColumnHeader>
                ))}
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {keyed(table.rows).map(({key: rowKey, item: r}) => (
                <Table.Row key={rowKey}>
                  {columns.map(({key, item: c}) => (
                    <Table.Cell key={key} textAlign={numeric(c) ? 'end' : 'start'} css={{fontVariantNumeric: 'tabular-nums'}}>
                      {cell(r[c.key], c.format)}
                    </Table.Cell>
                  ))}
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
      ) : (
        children
      )}
    </Box>
  );
}
