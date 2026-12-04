import {rowsAt} from '@jwcarman/a2ui-chakra/catalog';
import type {A2uiComponent, Validator} from '@jwcarman/a2ui-chakra/catalog';

const CHARTS = ['Chart', 'BarList', 'BarSegment', 'LineChart', 'AreaChart', 'Sparkline', 'ScatterChart', 'RadarChart'];
const isObject = (v: unknown): v is Record<string, unknown> => v != null && typeof v === 'object';
const finite = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const seriesKeys = (c: A2uiComponent) => (Array.isArray(c.series) ? (c.series as unknown[]) : []).flatMap(s => (isObject(s) && typeof s.key === 'string' ? [s.key] : []));

/** Checks that every chart's bound rows exist and have the fields that chart reads. */
export const validate: Validator = (components: A2uiComponent[], dataModel: unknown) => {
  const out: string[] = [];
  for (const c of components) {
    if (!CHARTS.includes(c.component)) continue;
    const ref = isObject(c.data) ? c.data['@path'] : undefined;
    if (!ref) continue;
    const name = `${c.component} "${c.id}" reads ${String(ref)}`;
    const rows = rowsAt(dataModel, ref);
    if (!Array.isArray(rows) || rows.length === 0) {
      out.push(`${name}, but nothing was ever put there`);
      continue;
    }
    const first = isObject(rows[0]) ? rows[0] : {};
    const have = Object.keys(first).join(', ');
    const missing = (keys: string[]) => keys.filter(k => !(k in first));
    const every = (test: (r: Record<string, unknown>) => boolean) => rows.every(r => isObject(r) && test(r));
    if (c.component === 'Chart' || c.component === 'BarList' || c.component === 'BarSegment') {
      if (!every(r => 'label' in r && finite(r.value))) out.push(`${name}, but its rows have fields [${have}]: ${c.component} rows must be {label, value} with a numeric value`);
    } else if (c.component === 'LineChart' || c.component === 'AreaChart') {
      const lost = missing([String(c.x), ...seriesKeys(c)]);
      if (lost.length) out.push(`${name}, but its rows have fields [${have}] and are missing ${lost.join(', ')} (x and every series key must be fields)`);
    } else if (c.component === 'Sparkline') {
      const y = typeof c.y === 'string' ? c.y : 'value';
      if (!every(r => finite(r[y]))) out.push(`${name}, but its rows have fields [${have}] and need a numeric "${y}" field`);
    } else if (c.component === 'ScatterChart') {
      const x = String(c.x);
      const y = String(c.y);
      if (!every(r => finite(r[x]) && finite(r[y]))) out.push(`${name}, but its rows have fields [${have}]: every row needs numeric "${x}" and "${y}" fields (x and y must be fields)`);
    } else {
      const lost = missing([String(c.axis), ...seriesKeys(c)]);
      if (lost.length) out.push(`${name}, but its rows have fields [${have}] and are missing ${lost.join(', ')} (axis and every series key must be fields)`);
    }
  }
  return out;
};
