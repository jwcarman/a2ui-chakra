import {Box, Heading, Skeleton} from '@chakra-ui/react';
import {readList, toText} from '@jwcarman/a2ui-chakra';
import type {NumberFormat} from '@jwcarman/a2ui-chakra';

export type Row = Record<string, unknown>;
export type SeriesDef = {key: string; label: string};

const isObject = (v: unknown): v is Row => v != null && typeof v === 'object' && !Array.isArray(v);

/** The agent writes these props: anything that is not a list (an object, a string) counts as empty rather than crashing the screen. */
export const rowsOf = (v: unknown): Row[] => readList(v, isObject);

/** Series definitions, dropping malformed entries and capping at `max`. */
export const seriesOf = (v: unknown, max: number): SeriesDef[] =>
  readList(v, (s): s is SeriesDef => isObject(s) && typeof s.key === 'string' && typeof s.label === 'string').slice(0, max);

export const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** A chart's rows for its category field and number fields: the category as text, a number that is not finite as a gap (null). */
export const seriesData = (rows: Row[], x: string, series: SeriesDef[]): Record<string, unknown>[] =>
  rows.map(r => ({[x]: toText(r[x]), ...Object.fromEntries(series.map(s => [s.key, finite(r[s.key]) ? r[s.key] : null]))}));

/** {name, value} rows from a category field and a number field; rows without a finite number are skipped. */
export const slices = (rows: Row[], x: string, y: string): {name: string; value: number}[] =>
  rows.flatMap(r => (finite(r[y]) ? [{name: toText(r[x]), value: r[y]}] : []));

/** The fields every chart's formats default to when `format` is omitted. */
export const DEFAULT_FORMAT: NumberFormat = 'decimal';

/** A chart whose rows are not bound yet (A2UI sends components before their data) shows this, not empty axes. */
export const isPending = (v: unknown) => v === undefined || v === null;

export const Waiting = ({title, h = '280px'}: {title?: string; h?: string}) => (
  <Box aria-busy="true" aria-label="Loading">
    {title ? (
      <Heading size="sm" fontFamily="body" mb="3">
        {title}
      </Heading>
    ) : null}
    <Skeleton h={h} rounded="md" />
  </Box>
);

/** Text props from the agent: empty and missing both become undefined. */
export const textOf = (v: unknown): string | undefined => toText(v) || undefined;

/** The theme's chart color for series `i`, cycling; a semantic token if the theme supplies none. */
export const colorAt = (colors: readonly string[], i: number): string => colors[i % colors.length] ?? 'fg.muted';

/** Capitalises a field key for use as a column heading: "net_sales" -> "Net sales". */
export const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1).replaceAll('_', ' ');
