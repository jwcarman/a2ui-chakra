import type {ReactNode} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {Box, Card, Flex, Heading, Skeleton, Stat, Table, Text} from '@chakra-ui/react';
import {LuArrowDown, LuArrowUp, LuMinus} from 'react-icons/lu';
import {DataTableApi, StatApi} from '../catalog/chakra/data';
import {useFormatter} from '../format';
import {keyed, toText} from '../text';
import {resolveChoice} from './conditional';
import {toneFg} from './tone';
import {ValueCell, asValueFormat, isAmountFormat} from './value';

// The data family. Bound values come straight from the data model, so everything is read defensively: malformed rows and
// columns are skipped, never thrown on.

// Size the type by length and never wrap the value, so a row of tiles stays even when the agent gets wordy.
function valueSize(v: string): string {
  if (v.length <= 10) return '3xl';
  if (v.length <= 16) return '2xl';
  return 'lg';
}

const TREND_ICON = new Map<unknown, ReactNode>([
  ['up', <LuArrowUp key="up" aria-label="up" />],
  ['down', <LuArrowDown key="down" aria-label="down" />],
  ['flat', <LuMinus key="flat" aria-label="flat" />],
]);

/** A headline number. A number is shown with its format, text as it is. While a bound value is unset it shows a skeleton. */
export const ChakraStat = createComponentImplementation(StatApi, ({props}) => {
  const {format} = useFormatter();
  const color = toneFg(props.tone);
  // Not yet bound: A2UI sends components before their data.
  if (props.value === undefined || props.value === null) {
    return (
      <Card.Root variant="outline" size="sm" aria-busy="true">
        <Card.Body>
          <Stat.Root>
            <Stat.Label>{toText(props.label)}</Stat.Label>
            <Skeleton h="9" w="28" mt="1" />
          </Stat.Root>
        </Card.Body>
      </Card.Root>
    );
  }
  const value =
    typeof props.value === 'number' && !Number.isFinite(props.value)
      ? ''
      : format(props.value, asValueFormat(props.format));
  const change = toText(props.change);
  const description = toText(props.description);
  return (
    <Card.Root variant="outline" size="sm">
      <Card.Body>
        <Stat.Root>
          <Stat.Label>{toText(props.label)}</Stat.Label>
          <Stat.ValueText fontSize={valueSize(value)} color={color} whiteSpace="nowrap" title={value}>
            {value}
          </Stat.ValueText>
          {change ? (
            <Flex align="center" gap="1" fontSize="sm" fontWeight="medium" color={color ?? 'fg.muted'}>
              {TREND_ICON.get(resolveChoice(props.trend)) ?? null}
              <Text as="span">{change}</Text>
            </Flex>
          ) : null}
          {description ? <Stat.HelpText>{description}</Stat.HelpText> : null}
        </Stat.Root>
      </Card.Body>
    </Card.Root>
  );
});

type Column = {
  key: string;
  label: string;
  align?: 'left' | 'right';
  format?: unknown;
  labels?: Record<string, string>;
  tones?: Record<string, string>;
  emptyText?: string;
};

const isObject = (v: unknown): v is Record<string, unknown> => v != null && typeof v === 'object' && !Array.isArray(v);
const isColumn = (c: unknown): c is Column => isObject(c) && typeof c.key === 'string' && typeof c.label === 'string';

/** Where a column's cells sit: as it says, else right for amounts (a number format or money) and left for the rest. */
function align(c: Column): 'start' | 'end' {
  const side = c.align ?? (isAmountFormat(asValueFormat(c.format)) ? 'right' : 'left');
  return side === 'right' ? 'end' : 'start';
}

/** Rows of records, formatted per column; phone, email and url cells are links. Amount columns are right-aligned. */
export const ChakraDataTable = createComponentImplementation(DataTableApi, ({props}) => {
  const columns = (Array.isArray(props.columns) ? (props.columns as unknown[]) : []).filter(isColumn);
  // Not yet bound: A2UI sends components before their data.
  if (props.data === undefined || props.data === null) {
    return (
      <Box aria-busy="true" aria-label="Loading">
        {[0, 1, 2, 3, 4].map(i => (
          <Skeleton key={i} h="9" mb="2" rounded="sm" />
        ))}
      </Box>
    );
  }
  const rows = (Array.isArray(props.data) ? (props.data as unknown[]) : []).filter(isObject);
  const title = toText(props.title);
  return (
    <Box>
      {title ? (
        <Heading size="sm" fontFamily="body" mb="3">
          {title}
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
              <Table.Row
                key={key}
                bg={i === props.highlightRow ? 'bg.muted' : undefined}
                fontWeight={i === props.highlightRow ? 'semibold' : undefined}
              >
                {columns.map(c => (
                  <Table.Cell key={c.key} textAlign={align(c)} css={{fontVariantNumeric: 'tabular-nums'}}>
                    <ValueCell
                      value={r[c.key]}
                      format={asValueFormat(c.format)}
                      labels={c.labels}
                      tones={c.tones}
                      emptyText={c.emptyText}
                    />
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

export const DATA_UI = [ChakraStat, ChakraDataTable];
