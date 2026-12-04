import {rowsAt} from '@jwcarman/a2ui-chakra/catalog';
import type {A2uiComponent, Validator} from '@jwcarman/a2ui-chakra/catalog';

const isObject = (v: unknown): v is Record<string, unknown> => v != null && typeof v === 'object';

/** Checks that every DataTable's bound rows exist and carry every column key. */
export const validate: Validator = (components: A2uiComponent[], dataModel: unknown) => {
  const out: string[] = [];
  for (const c of components) {
    if (c.component !== 'DataTable') continue;
    const ref = isObject(c.rows) ? c.rows['@path'] : undefined;
    if (typeof ref !== 'string' || !ref) continue;
    const name = `DataTable "${c.id}" reads ${ref}`;
    const rows = rowsAt(dataModel, ref);
    if (!Array.isArray(rows) || rows.length === 0) {
      out.push(`${name}, but nothing was ever put there`);
      continue;
    }
    const first = isObject(rows[0]) ? rows[0] : {};
    const have = Object.keys(first).join(', ');
    const wanted = (Array.isArray(c.columns) ? (c.columns as unknown[]) : []).flatMap(col => (isObject(col) && typeof col.key === 'string' ? [col.key] : []));
    const missing = wanted.filter(k => !(k in first));
    if (missing.length) out.push(`${name}, but its rows have fields [${have}] and no ${missing.join(', ')} (every column key must be a field)`);
  }
  return out;
};
