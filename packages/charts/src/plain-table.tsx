import {Table} from '@chakra-ui/react';
import {keyed} from '@jwcarman/a2ui-chakra';

/** Capitalises a field key for use as a column heading: "net_sales" -> "Net sales". */
export const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1).replaceAll('_', ' ');

/** The Table view of a chart: already-formatted cells under plain headings. */
export function PlainTable({cols, rows}: Readonly<{cols: {label: string; num?: boolean}[]; rows: string[][]}>) {
  const columns = keyed(cols);
  return (
  <Table.ScrollArea borderWidth="1px" rounded="md" maxH="520px">
    <Table.Root size="sm" interactive stickyHeader>
      <Table.Header>
        <Table.Row bg="bg.subtle">
          {columns.map(({key, item: c}) => (
            <Table.ColumnHeader key={key} textAlign={c.num ? 'end' : 'start'} color="fg.muted" fontWeight="medium">
              {c.label}
            </Table.ColumnHeader>
          ))}
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {keyed(rows).map(({key: rowKey, item: r}) => (
          <Table.Row key={rowKey}>
            {columns.map(({key, item: c}, j) => (
              <Table.Cell key={key} textAlign={c.num ? 'end' : 'start'} css={{fontVariantNumeric: 'tabular-nums'}}>
                {r[j]}
              </Table.Cell>
            ))}
          </Table.Row>
        ))}
      </Table.Body>
    </Table.Root>
  </Table.ScrollArea>
  );
}
