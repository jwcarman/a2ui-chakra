import {useMemo} from 'react';
import {Box, Heading, Skeleton} from '@chakra-ui/react';
import {
  digitsOf,
  formatMoney,
  isMoney,
  paletteFor,
  readList,
  toText,
  useA2uiTheme,
  useFormatter,
} from '@jwcarman/a2ui-chakra';
import type {NumberFormat} from '@jwcarman/a2ui-chakra';
import type {ChartTable} from './chart-frame';

export type Row = Record<string, unknown>;
export type SeriesDef = {key: string; label: string; tone?: unknown};

const isObject = (v: unknown): v is Row => v != null && typeof v === 'object' && !Array.isArray(v);

/** The agent writes these props: anything that is not a list (an object, a string) counts as empty rather than crashing the screen. */
export const rowsOf = (v: unknown): Row[] => readList(v, isObject);

/** Series definitions, dropping malformed entries and capping at `max`. */
export const seriesOf = (v: unknown, max: number): SeriesDef[] =>
  readList(v, (s): s is SeriesDef => isObject(s) && typeof s.key === 'string' && typeof s.label === 'string').slice(
    0,
    max,
  );

export const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** The fields every chart's formats default to when `format` is omitted. */
export const DEFAULT_FORMAT: NumberFormat = 'decimal';

/** How a chart's values are shown: a number format, or `money`, which reads `{minorUnits, currency}` values. */
export type ChartFormat = NumberFormat | 'money';

/** Reads one row value as the number a chart draws, or undefined when it cannot be drawn. */
export type Plot = (v: unknown) => number | undefined;

/**
 * The number a chart draws for `v`: under `money`, a money value in whole units of its currency (15050 cents is 150.5;
 * the currency's digits, `digits` overriding Intl's); under any other format, a finite number. Anything else is undefined.
 */
export function plotValue(v: unknown, format: unknown, digits?: Record<string, number>): number | undefined {
  if (format === 'money') return isMoney(v) ? v.minorUnits / 10 ** digitsOf(v.currency, digits) : undefined;
  return finite(v) ? v : undefined;
}

/** A chart's currency: the currency of the first money value in `keys` of `rows`. */
export const chartCurrency = (rows: Row[], keys: string[]): string | undefined => {
  for (const r of rows) {
    for (const k of keys) {
      const v = r[k];
      if (isMoney(v)) return v.currency;
    }
  }
  return undefined;
};

/** Formats a value for an axis tick (`tick`) and for a tooltip, label or table cell (`tip`). */
export type ValueFormat = {tick: (v: unknown) => string; tip: (v: unknown) => string};

/**
 * A chart's value formatters. Under `money` the drawn number is shown in `currency`: ticks with cents only when there are
 * some, tooltips with the currency's fixed digits, and a money value itself exactly (formatMoney). Any other format is
 * shown as the formatter shows it; `money` with no currency (no money values) as a decimal.
 */
export function useValueFormat(format: ChartFormat | undefined, currency: string | undefined): ValueFormat {
  const {locale, currencyDigits} = useA2uiTheme();
  const {format: show} = useFormatter();
  return useMemo(() => {
    const f = format ?? DEFAULT_FORMAT;
    if (f !== 'money' || currency === undefined) {
      const n = f === 'money' ? DEFAULT_FORMAT : f;
      const plain = (v: unknown) => show(v, n);
      return {tick: plain, tip: plain};
    }
    const digits = digitsOf(currency, currencyDigits);
    const base = {style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits} as const;
    const ticks = new Intl.NumberFormat(locale, {...base, trailingZeroDisplay: 'stripIfInteger'});
    const tips = new Intl.NumberFormat(locale, base);
    const of = (nf: Intl.NumberFormat) => (v: unknown) => (finite(v) ? nf.format(v) : toText(v));
    return {
      tick: of(ticks),
      tip: (v: unknown) => (isMoney(v) ? formatMoney(v, {locale, digits: currencyDigits}) : of(tips)(v)),
    };
  }, [format, currency, locale, currencyDigits, show]);
}

/**
 * How a chart reads and shows its values: the format (default `decimal`), the reader that turns a row value into the
 * drawn number, and the formatters. Under `money` the chart shows the currency of its first money value in `keys`, and
 * a value in any other currency is left out, as a non-number is.
 */
export function useChartValues(
  format: ChartFormat | undefined,
  rows: Row[],
  keys: string[],
): ValueFormat & {plot: Plot} {
  const {currencyDigits} = useA2uiTheme();
  const currency = format === 'money' ? chartCurrency(rows, keys) : undefined;
  const plot: Plot = v =>
    format === 'money' && isMoney(v) && v.currency !== currency ? undefined : plotValue(v, format, currencyDigits);
  return {...useValueFormat(format, currency), plot};
}

/** A chart's rows for its category field and value fields: the category as text, each value as `plot` draws it, a value it cannot draw as a gap (null). */
export const seriesData = (rows: Row[], x: string, series: SeriesDef[], plot: Plot): Record<string, unknown>[] =>
  rows.map(r => ({[x]: toText(r[x]), ...Object.fromEntries(series.map(s => [s.key, plot(r[s.key]) ?? null]))}));

/** The same rows for the chart's table: each value as the row holds it (so money stays exact), a value `plot` cannot draw as a gap. */
export const seriesTable = (rows: Row[], x: string, series: SeriesDef[], plot: Plot): Record<string, unknown>[] =>
  rows.map(r => ({
    [x]: toText(r[x]),
    ...Object.fromEntries(series.map(s => [s.key, plot(r[s.key]) === undefined ? null : r[s.key]])),
  }));

/** One category's value: `value` as the chart draws it, `shown` as the row holds it. */
export type Slice = {name: string; value: number; shown: unknown};

/** {name, value, shown} rows from a category field and a value field: `value` as drawn, `shown` as the row holds it; rows `plot` cannot draw are skipped. */
export const slices = (rows: Row[], x: string, y: string, plot: Plot): Slice[] =>
  rows.flatMap(r => {
    const value = plot(r[y]);
    return value === undefined ? [] : [{name: toText(r[x]), value, shown: r[y]}];
  });

/**
 * What the line, area and bar charts share: their series (at most `max`), how their values are read and shown, the data
 * they draw and the table behind the Chart/Table toggle.
 */
export function useSeriesChart(
  props: Readonly<{data: unknown; series: unknown; x: string; format?: ChartFormat}>,
  max: number,
): ValueFormat & {plot: Plot; series: SeriesDef[]; data: Row[]; table: ChartTable} {
  const {x} = props;
  const rows = rowsOf(props.data);
  const series = seriesOf(props.series, max);
  const values = useChartValues(
    props.format,
    rows,
    series.map(s => s.key),
  );
  return {
    ...values,
    series,
    data: seriesData(rows, x, series, values.plot),
    table: {
      columns: [{key: x, label: cap(x)}, ...series.map(s => ({key: s.key, label: s.label, format: values.tip}))],
      rows: seriesTable(rows, x, series, values.plot),
    },
  };
}

/** A series' colour: its tone's palette when it names one, else the theme's chart colour at its place. */
export const seriesColor = (s: SeriesDef, colors: readonly string[], i: number): string =>
  typeof s.tone === 'string' ? `${paletteFor(s.tone)}.solid` : colorAt(colors, i);

/** The `useChart` series for `series`: one theme colour each, in order, all in one stack when `stacked`. */
export const chartSeries = (series: SeriesDef[], colors: readonly string[], stacked?: boolean) =>
  series.map((s, i) => ({
    name: s.key,
    color: seriesColor(s, colors, i),
    label: s.label,
    stackId: stacked ? 'a' : undefined,
  }));

/**
 * What the charts of one value per category share: the value formatters, the {name, value, shown} slices, and the two
 * table columns (the category, then the value as the row holds it, in the chart's format).
 */
export function useSliceChart(
  props: Readonly<{data: unknown; x: string; y: string; format?: ChartFormat}>,
): ValueFormat & {
  slices: Slice[];
  columns: ChartTable['columns'];
} {
  const {x, y} = props;
  const rows = rowsOf(props.data);
  const values = useChartValues(props.format, rows, [y]);
  return {
    ...values,
    slices: slices(rows, x, y, values.plot),
    columns: [
      {key: 'name', label: cap(x)},
      {key: 'shown', label: cap(y), format: values.tip},
    ],
  };
}

/** The parts of a whole: the slices that are not negative, each in its own theme colour, in order. */
export const partsOf = (all: Slice[], colors: readonly string[]): (Slice & {color: string})[] =>
  all.filter(d => d.value >= 0).map((d, i) => ({...d, color: colorAt(colors, i)}));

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
