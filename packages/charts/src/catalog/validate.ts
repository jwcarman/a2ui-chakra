import {rowsAt} from '@jwcarman/a2ui-chakra/catalog';
import type {A2uiComponent, Validator} from '@jwcarman/a2ui-chakra/catalog';

type Row = Record<string, unknown>;
const isObject = (v: unknown): v is Row => v != null && typeof v === 'object';
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const str = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined);
const unique = (keys: string[]) => [...new Set(keys)];

const CHARTS = new Set(['BarChart', 'DonutChart', 'LineChart', 'AreaChart', 'BarList', 'BarSegment', 'ScatterChart', 'RadarChart', 'Sparkline']);

const seriesKeys = (c: A2uiComponent): string[] =>
  (Array.isArray(c.series) ? (c.series as unknown[]) : []).flatMap(s => (isObject(s) && typeof s.key === 'string' ? [s.key] : []));

/** The fields a chart reads: the category, the number fields, and which format applies to which number fields. */
function fieldsOf(c: A2uiComponent) {
  const x = str(c.x);
  const scatter = c.component === 'ScatterChart';
  const y = str(c.y);
  const numbers = unique([...(scatter && x ? [x] : []), ...(y ? [y] : []), ...seriesKeys(c)]);
  const shown = unique([...(y ? [y] : []), ...seriesKeys(c)]);
  return {
    named: unique([...(x ? [x] : []), ...numbers]),
    numbers,
    formats: [
      {format: c.format, fields: shown},
      ...(scatter && x ? [{format: c.xFormat, fields: [x]}] : []),
    ],
  };
}

/** Checks that every chart's bound rows exist, have the fields it names, hold numbers where numbers are drawn, and fit a percent format. */
export const validate: Validator = (components: A2uiComponent[], dataModel: unknown) =>
  components.flatMap(c => {
    const ref = isObject(c.data) ? c.data['@path'] : undefined;
    return CHARTS.has(c.component) && typeof ref === 'string' && ref ? checkChart(c, ref, dataModel) : [];
  });

/** One chart reading the rows at `ref`. */
function checkChart(c: A2uiComponent, ref: string, dataModel: unknown): string[] {
  const name = `${c.component} "${c.id}" reads ${ref}`;
  const rows = rowsAt(dataModel, ref);
  if (!Array.isArray(rows)) return [`${name}, but nothing was ever put there`];
  if (rows.length === 0) return []; // no rows is a real answer; there are no fields to check yet
  const out: string[] = [];
  const objects = rows.filter(isObject);
  // A field any row has is a field; one that numbers are drawn from must then hold a number in every row. The search
  // stops at the first row that has the field, and every row's fields are listed only in a message.
  const has = (k: string) => objects.some(r => k in r);
  const have = () => [...new Set(objects.flatMap(r => Object.keys(r)))].join(', ');
  const {named, numbers, formats} = fieldsOf(c);
  const missing = named.filter(k => !has(k));
  if (missing.length) out.push(`${name}, but its rows have fields [${have()}] and no ${missing.join(', ')} (x, y and every series key must be fields)`);
  const allNumbers = (k: string) => objects.length === rows.length && objects.every(r => finite(r[k]));
  const notNumbers = numbers.filter(k => has(k) && !allNumbers(k));
  if (notNumbers.length) out.push(`${name}, but ${notNumbers.join(', ')} is not a number in every row (rows have fields [${have()}]; y and every series key must hold numbers)`);
  for (const {format, fields} of formats) {
    const values = fields.flatMap(k => objects.map(r => r[k])).filter(finite);
    if (format === 'percent' && values.length > 0 && values.every(v => v > 1)) {
      out.push(`${name}, but format is "percent" and every value of ${fields.join(', ')} is above 1: percent reads fractions; 0.25 means 25%`);
    }
  }
  return out;
}
