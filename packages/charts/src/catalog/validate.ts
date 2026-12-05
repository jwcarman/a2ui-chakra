import {rowsAt} from '@jwcarman/a2ui-chakra/catalog';
import type {A2uiComponent, Validator} from '@jwcarman/a2ui-chakra/catalog';

type Row = Record<string, unknown>;
const isObject = (v: unknown): v is Row => v != null && typeof v === 'object';
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const str = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined);
const unique = (keys: string[]) => [...new Set(keys)];
/** A money object by its shape alone (safe-integer minorUnits, a three-letter code): the catalog entry imports nothing that renders, so not isMoney. */
const isMoney = (v: unknown): v is {minorUnits: number; currency: string} =>
  isObject(v) && Number.isSafeInteger(v.minorUnits) && typeof v.currency === 'string' && /^[A-Z]{3}$/.test(v.currency);
/** "USD", "USD and EUR", "USD, EUR and GBP". */
const listed = (words: string[]) =>
  words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : (words[0] ?? '');

const CHARTS = new Set([
  'BarChart',
  'DonutChart',
  'LineChart',
  'AreaChart',
  'BarList',
  'BarSegment',
  'ScatterChart',
  'RadarChart',
  'Sparkline',
]);

const seriesKeys = (c: A2uiComponent): string[] =>
  (Array.isArray(c.series) ? (c.series as unknown[]) : []).flatMap(s =>
    isObject(s) && typeof s.key === 'string' ? [s.key] : [],
  );

/** The fields a chart reads: the category, the value fields, which format applies to which, and which hold money. */
function fieldsOf(c: A2uiComponent) {
  const x = str(c.x);
  const scatter = c.component === 'ScatterChart';
  const y = str(c.y);
  const numbers = unique([...(scatter && x ? [x] : []), ...(y ? [y] : []), ...seriesKeys(c)]);
  const shown = unique([...(y ? [y] : []), ...seriesKeys(c)]);
  const formats = [{format: c.format, fields: shown}, ...(scatter && x ? [{format: c.xFormat, fields: [x]}] : [])];
  const underMoney = new Set(formats.flatMap(f => (f.format === 'money' ? f.fields : [])));
  const money = numbers.filter(k => underMoney.has(k));
  return {
    named: unique([...(x ? [x] : []), ...numbers]),
    numbers: numbers.filter(k => !underMoney.has(k)),
    money,
    formats,
  };
}

/** Checks that every chart's bound rows exist, have the fields it names, hold numbers (or money in one currency, under money) where values are drawn, and fit a percent format. */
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
  const {named, numbers, money, formats} = fieldsOf(c);
  const missing = named.filter(k => !has(k));
  if (missing.length)
    out.push(
      `${name}, but its rows have fields [${have()}] and no ${missing.join(', ')} (x, y and every series key must be fields)`,
    );
  const inEveryRow = (k: string, ok: (v: unknown) => boolean) =>
    objects.length === rows.length && objects.every(r => ok(r[k]));
  const notNumbers = numbers.filter(k => has(k) && !inEveryRow(k, finite));
  if (notNumbers.length)
    out.push(
      `${name}, but ${notNumbers.join(', ')} is not a number in every row (rows have fields [${have()}]; y and every series key must hold numbers)`,
    );
  const notMoney = money.filter(k => has(k) && !inEveryRow(k, isMoney));
  if (notMoney.length)
    out.push(
      `${name}, but ${notMoney.join(', ')} is money, which reads {"minorUnits", "currency"}; for a plain number use currency`,
    );
  // In the order the rows hold them, the first being the chart's currency.
  const currencies = unique(
    objects.flatMap(r =>
      money.flatMap(k => {
        const v = r[k];
        return isMoney(v) ? [v.currency] : [];
      }),
    ),
  );
  if (currencies.length > 1)
    out.push(`${name}, but it mixes currencies ${listed(currencies)}; one chart shows one currency`);
  for (const {format, fields} of formats) {
    const values = fields.flatMap(k => objects.map(r => r[k])).filter(finite);
    if (format === 'percent' && values.length > 0 && values.every(v => v > 1)) {
      out.push(
        `${name}, but format is "percent" and every value of ${fields.join(', ')} is above 1: percent reads fractions; 0.25 means 25%`,
      );
    }
  }
  return out;
}
