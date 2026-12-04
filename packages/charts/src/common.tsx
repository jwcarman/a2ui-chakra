import type {ReactNode} from 'react';
import {Box, Heading, Skeleton} from '@chakra-ui/react';
import {toText} from '@jwcarman/a2ui-chakra';

export type Row = Record<string, unknown>;
export type SeriesDef = {key: string; label: string};

const isObject = (v: unknown): v is Row => v != null && typeof v === 'object';

/** The agent writes these props: anything that is not a list (an object, a string) counts as empty rather than crashing the screen. */
export const rowsOf = (v: unknown): Row[] => (Array.isArray(v) ? (v as unknown[]) : []).filter(isObject);

/** Series definitions, dropping malformed entries and capping at `max`. */
export const seriesOf = (v: unknown, max: number): SeriesDef[] =>
  (Array.isArray(v) ? (v as unknown[]) : [])
    .filter((s): s is SeriesDef => isObject(s) && typeof s.key === 'string' && typeof s.label === 'string')
    .slice(0, max);

/** {label, value} rows with a finite numeric value; the rest are skipped. */
export const labelled = (v: unknown): {label: string; value: number}[] =>
  rowsOf(v).flatMap(d => (typeof d.value === 'number' && Number.isFinite(d.value) ? [{label: toText(d.label), value: d.value}] : []));

export const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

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

export const Titled = ({title, children}: {title?: string; children: ReactNode}) => (
  <Box>
    {title ? (
      <Heading size="sm" fontFamily="body" mb="3">
        {title}
      </Heading>
    ) : null}
    {children}
  </Box>
);

/** The theme's chart color for series `i`, cycling; a semantic token if the theme supplies none. */
export const colorAt = (colors: readonly string[], i: number): string => colors[i % colors.length] ?? 'fg.muted';
