import {rowsAt} from '@jwcarman/a2ui-chakra/catalog';
import type {A2uiComponent, Validator} from '@jwcarman/a2ui-chakra/catalog';

type Row = Record<string, unknown>;
const isObject = (v: unknown): v is Row => v != null && typeof v === 'object';
const finite = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const seriesKeys = (c: A2uiComponent) => (Array.isArray(c.series) ? (c.series as unknown[]) : []).flatMap(s => (isObject(s) && typeof s.key === 'string' ? [s.key] : []));

/** What a chart check sees: the component, its bound rows, and the start of every problem message. */
type Bound = {c: A2uiComponent; rows: unknown[]; first: Row; name: string; have: string};
/** A problem with a chart's rows, or undefined when they fit. */
type Check = (b: Bound) => string | undefined;

const every = (rows: unknown[], test: (r: Row) => boolean) => rows.every(r => isObject(r) && test(r));

const labelValueRows: Check = ({c, rows, name, have}) =>
  every(rows, r => 'label' in r && finite(r.value)) ? undefined : `${name}, but its rows have fields [${have}]: ${c.component} rows must be {label, value} with a numeric value`;

/** Every series key, and the category field named by the component's `field` property, must be fields of the rows. */
const seriesRows = (field: 'x' | 'axis'): Check => ({c, first, name, have}) => {
  const lost = [String(c[field]), ...seriesKeys(c)].filter(k => !(k in first));
  return lost.length ? `${name}, but its rows have fields [${have}] and are missing ${lost.join(', ')} (${field} and every series key must be fields)` : undefined;
};

const sparklineRows: Check = ({c, rows, name, have}) => {
  const y = typeof c.y === 'string' ? c.y : 'value';
  return every(rows, r => finite(r[y])) ? undefined : `${name}, but its rows have fields [${have}] and need a numeric "${y}" field`;
};

const scatterRows: Check = ({c, rows, name, have}) => {
  const x = String(c.x);
  const y = String(c.y);
  return every(rows, r => finite(r[x]) && finite(r[y])) ? undefined : `${name}, but its rows have fields [${have}]: every row needs numeric "${x}" and "${y}" fields (x and y must be fields)`;
};

const CHECKS = new Map<string, Check>([
  ['Chart', labelValueRows],
  ['BarList', labelValueRows],
  ['BarSegment', labelValueRows],
  ['LineChart', seriesRows('x')],
  ['AreaChart', seriesRows('x')],
  ['Sparkline', sparklineRows],
  ['ScatterChart', scatterRows],
  ['RadarChart', seriesRows('axis')],
]);

/** Checks that every chart's bound rows exist and have the fields that chart reads. */
export const validate: Validator = (components: A2uiComponent[], dataModel: unknown) => {
  const out: string[] = [];
  for (const c of components) {
    const check = CHECKS.get(c.component);
    const ref = isObject(c.data) ? c.data['@path'] : undefined;
    if (!check || typeof ref !== 'string' || !ref) continue;
    const name = `${c.component} "${c.id}" reads ${ref}`;
    const rows = rowsAt(dataModel, ref);
    if (!Array.isArray(rows) || rows.length === 0) {
      out.push(`${name}, but nothing was ever put there`);
      continue;
    }
    const first = isObject(rows[0]) ? rows[0] : {};
    const problem = check({c, rows, first, name, have: Object.keys(first).join(', ')});
    if (problem) out.push(problem);
  }
  return out;
};
