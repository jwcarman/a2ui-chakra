import {z} from 'zod';
import {CommonSchemas as C} from '@a2ui/web_core/v1_0';
import {rowsAt} from '../define';
import type {A2uiComponent, ComponentApi, Validator} from '../define';
import {
  COMMON,
  CONTACT_CASES,
  CURRENCY_OR_MONEY,
  MONEY_SCHEMA,
  NUMBER_CASES,
  SHAPE_CASES,
  STAT_FORMAT,
  TEMPORAL_CASES,
  TONE,
  TREND,
  VALUE_FORMAT,
  VALUE_OPTIONS,
  conditional,
  listOf,
  misplacedOptions,
  valueSchema,
} from './rules';

// The data family: headline numbers and tables of records. Only Zod schemas live here (no React).

export const StatApi = {
  name: 'Stat',
  schema: z
    .object({
      label: C.DynamicString.describe('Short caption above the value, e.g. "Open orders".'),
      value: z
        .union([C.DynamicString, C.DynamicNumber])
        .describe(
          'The headline: a number, shown with format, or short text of 16 characters max such as "6.1 days". Never a sentence. May be bound with {"@path": "/some/path"} to a number or string in the data model.',
        ),
      format: STAT_FORMAT.optional().describe(
        `How to show the value: integer, decimal, currency, percent or compact read a number; money reads an amount bound from the data model. ${CURRENCY_OR_MONEY} A value its format cannot read is shown as it is.`,
      ),
      description: C.DynamicString.optional().describe('Supporting line under the value, e.g. "Since Monday".'),
      change: C.DynamicString.optional().describe(
        'A short comparison with its own figure, shown with an arrow under the value: "vs 1,110 last year", "+12.4% vs 2024". Never a single word like "up", and do not repeat the value. Set trend with it.',
      ),
      trend: conditional(TREND)
        .optional()
        .describe(
          'Arrow direction for change: "up", "down" or "flat", or a list of {"if", "then"} rules. Its colour follows tone: up with tone "success" is green, down with tone "error" is red.',
        ),
      tone: conditional(TONE)
        .optional()
        .describe(
          'Colours the value and the change: "success" for an improving figure, "error" for a worsening one, "warning" for one needing attention. Default "neutral".',
        ),
      ...COMMON,
    })
    .strict()
    .describe('One headline number with a label, for a row of key figures.'),
  // A number-formatted value is a number and a money one the money object; without a format it may be a number or a short text.
  metadata: valueSchema({
    value: {select: '/format', cases: {...NUMBER_CASES, money: MONEY_SCHEMA}, default: {type: ['string', 'number']}},
  }),
};

const COLUMN = z
  .object({
    key: z.string().describe('The field of each row to show in this column.'),
    label: z.string().describe('The heading shown above the column.'),
    align: z
      .enum(['left', 'right'])
      .optional()
      .describe('Use "right" for numbers. Default right for a number format or money, left otherwise.'),
    format: VALUE_FORMAT.optional().describe(
      `How to show the cells: integer, decimal, currency, percent or compact read numbers; money reads amounts; phone (an E.164 number such as "+16145550142"), email and url (http or https) read text and show links; date ("2026-11-30" or an instant), dateTime (an instant or "2026-11-30T09:30") and time ("16:30") read text; badge shows the value as a coloured label (see tones and labels); list reads an array and joins it with commas; boolean shows Yes or No. ${CURRENCY_OR_MONEY} A cell its format cannot read is shown as it is.`,
    ),
    ...VALUE_OPTIONS,
  })
  .strict();

export const DataTableApi = {
  name: 'DataTable',
  schema: z
    .object({
      data: listOf(z.record(z.string(), z.unknown())).describe(
        'The rows, 15 or fewer: an array of objects keyed by column key, or a binding like {"@path": "/orders"} to such an array in the data model.',
      ),
      columns: z.array(COLUMN).describe('The columns, in display order. Every key must be a field of the rows.'),
      title: C.DynamicString.optional().describe('Title shown above the table.'),
      highlightRow: z.number().optional().describe('Zero-based index of the row to emphasise.'),
      ...COMMON,
    })
    .strict()
    .describe('Rows of records shown as a table, with formatted columns.'),
  // Each column names a field of every row; a number-formatted column holds numbers, a money one money objects, a phone,
  // email or url one strings, and any other is shown as it is. An empty cell is null.
  metadata: valueSchema({
    data: {
      container: 'array',
      fields: [
        {
          name: '/columns/*/key',
          select: '/columns/*/format',
          cases: {...NUMBER_CASES, money: MONEY_SCHEMA, ...CONTACT_CASES, ...TEMPORAL_CASES, ...SHAPE_CASES},
          default: {type: ['string', 'number', 'boolean']},
          nullable: true,
        },
      ],
    },
  }),
};

export const DATA_APIS: ComponentApi[] = [StatApi, DataTableApi];

/** What holds for the whole family. It names no component, so excluding one leaves nothing that points at it. */
export const DATA_INTRO = 'Data: show numbers and records from the data model.';

/** One line per component, dropped with it when it is excluded. A line names no other component. */
export const DATA_GUIDANCE: Record<string, string> = {
  Stat: 'one headline figure with a label, for a row of key numbers; give it a number value and a format rather than pre-formatted text, and use change with trend for a comparison.',
  DataTable:
    'rows of records: put the rows in the data model and bind data to them with {"@path": "/..."}, then list columns as {key, label, align?, format?, labels?, tones?, emptyText?} where every key is a field of the rows; format numeric columns with format and right-align them.',
};

const isObject = (v: unknown): v is Record<string, unknown> => v != null && typeof v === 'object';

/** Every field any row has, for a message. */
const fieldsIn = (rows: unknown[]): string =>
  [...new Set(rows.filter(isObject).flatMap(r => Object.keys(r)))].join(', ');

/** Reports a column whose tones or labels go with a format other than its own. */
const misplacedColumnOptions = (table: A2uiComponent): string[] =>
  (Array.isArray(table.columns) ? (table.columns as unknown[]) : []).flatMap(col =>
    isObject(col) && typeof col.key === 'string'
      ? misplacedOptions(`DataTable "${table.id}" column ${col.key}`, col)
      : [],
  );

/** Checks that every DataTable's bound data holds rows and that every column key is a field of them. */
export const validateData: Validator = (components: A2uiComponent[], dataModel: unknown) => {
  const out: string[] = [];
  for (const c of components) {
    if (c.component !== 'DataTable') continue;
    out.push(...misplacedColumnOptions(c));
    const ref = isObject(c.data) ? c.data['@path'] : undefined;
    if (typeof ref !== 'string' || !ref) continue;
    const name = `DataTable "${c.id}" reads ${ref}`;
    const rows = rowsAt(dataModel, ref);
    if (!Array.isArray(rows)) {
      out.push(`${name}, but nothing was ever put there`);
      continue;
    }
    if (rows.length === 0) continue; // no rows is a real answer; there are no fields to check yet
    const wanted = (Array.isArray(c.columns) ? (c.columns as unknown[]) : []).flatMap(col =>
      isObject(col) && typeof col.key === 'string' ? [col.key] : [],
    );
    // A field any row has is a field: an optional one may be left out of the first rows. The search stops at the first
    // row that has it, so rows past the first are read only for a key the first lacks.
    const missing = wanted.filter(k => !rows.some(r => isObject(r) && k in r));
    if (missing.length)
      out.push(
        `${name}, but its rows have fields [${fieldsIn(rows)}] and no ${missing.join(', ')} (every column key must be a field)`,
      );
  }
  return out;
};

/** What a money or currency format reads, as the message words it. */
const READS = {
  money: 'reads {"minorUnits", "currency"}; for a plain number use currency',
  currency: 'reads a plain number; for {"minorUnits", "currency"} use money',
} as const;

/** A money object by its shape alone: the catalog layer imports nothing from outside src/catalog, so it does not use isMoney. */
const looksLikeMoney = (v: unknown): boolean =>
  isObject(v) && Number.isSafeInteger(v.minorUnits) && typeof v.currency === 'string' && /^[A-Z]{3}$/.test(v.currency);

/** Whether a value is the wrong shape for its format. Money reads only a money object, so anything else but an empty cell is wrong; currency reads a plain number, so any object is wrong. Other values are shown as they are. */
const wrongShape = (format: unknown, value: unknown): format is keyof typeof READS => {
  if (format === 'money') return value !== null && value !== undefined && value !== '' && !looksLikeMoney(value);
  return format === 'currency' && value !== null && typeof value === 'object';
};

const pathOf = (v: unknown): string => {
  const ref = isObject(v) ? v['@path'] : undefined;
  return typeof ref === 'string' ? ref : '';
};

/** Reports a Stat whose bound value is anything but money under money, or an object under currency. */
export const validateStatMoney: Validator = (components: A2uiComponent[], dataModel: unknown) => {
  const out: string[] = [];
  for (const c of components) {
    if (c.component !== 'Stat') continue;
    const ref = pathOf(c.value);
    const format = c.format;
    if (ref && wrongShape(format, rowsAt(dataModel, ref)))
      out.push(`Stat "${c.id}" reads ${ref}, but ${format} ${READS[format]}`);
  }
  return out;
};

/** The money and currency columns of a DataTable, as {key, format} pairs. */
function moneyColumns(columns: unknown): {key: string; format: keyof typeof READS}[] {
  const out: {key: string; format: keyof typeof READS}[] = [];
  for (const col of Array.isArray(columns) ? (columns as unknown[]) : []) {
    if (isObject(col) && typeof col.key === 'string' && (col.format === 'money' || col.format === 'currency'))
      out.push({key: col.key, format: col.format});
  }
  return out;
}

/** Reports a DataTable column that is money over plain numbers, or currency over money. Each column is read only until its first wrong cell. */
export const validateTableMoney: Validator = (components: A2uiComponent[], dataModel: unknown) => {
  const out: string[] = [];
  for (const c of components) {
    if (c.component !== 'DataTable') continue;
    const ref = pathOf(c.data);
    const rows = ref ? rowsAt(dataModel, ref) : undefined;
    if (!Array.isArray(rows)) continue; // validateData reports a path with no rows
    for (const {key, format} of moneyColumns(c.columns)) {
      if (rows.some(r => isObject(r) && wrongShape(format, r[key])))
        out.push(`DataTable "${c.id}" reads ${ref}, but its ${key} column is ${format}, which ${READS[format]}`);
    }
  }
  return out;
};
