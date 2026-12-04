import {Table} from '@chakra-ui/react';

/** Capitalises a field key for use as a column heading: "net_sales" -> "Net sales". */
export const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1).replace(/_/g, ' ');

/** The Table view of a chart: already-formatted cells under plain headings. */
export const PlainTable = ({cols, rows}: {cols: {label: string; num?: boolean}[]; rows: string[][]}) => (
  <Table.ScrollArea borderWidth="1px" rounded="md" maxH="520px">
    <Table.Root size="sm" interactive stickyHeader>
      <Table.Header>
        <Table.Row bg="bg.subtle">
          {cols.map((c, i) => (
            <Table.ColumnHeader key={i} textAlign={c.num ? 'end' : 'start'} color="fg.muted" fontWeight="medium">
              {c.label}
            </Table.ColumnHeader>
          ))}
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {rows.map((r, i) => (
          <Table.Row key={i}>
            {r.map((v, j) => (
              <Table.Cell key={j} textAlign={cols[j]?.num ? 'end' : 'start'} css={{fontVariantNumeric: 'tabular-nums'}}>
                {v}
              </Table.Cell>
            ))}
          </Table.Row>
        ))}
      </Table.Body>
    </Table.Root>
  </Table.ScrollArea>
);
