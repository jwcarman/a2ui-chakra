import {rowsAt} from '@jwcarman/a2ui-chakra/catalog';
import type {A2uiComponent, Validator} from '@jwcarman/a2ui-chakra/catalog';

const isObject = (v: unknown): v is Record<string, unknown> => v != null && typeof v === 'object';

const isFact = (v: unknown): boolean => isObject(v) && typeof v.label === 'string' && v.label !== '' && v.value != null;

/** Checks that every DataList bound to a path finds an array of {label, value} there. */
export const validate: Validator = (components: A2uiComponent[], dataModel: unknown) => {
  const out: string[] = [];
  for (const c of components) {
    if (c.component !== 'DataList') continue;
    const ref = isObject(c.items) ? c.items['@path'] : undefined;
    if (typeof ref !== 'string' || !ref) continue;
    const name = `DataList "${c.id}" reads ${ref}`;
    const items = rowsAt(dataModel, ref);
    if (!Array.isArray(items)) {
      out.push(`${name}, but there is no array there (put an array of {label, value} objects at that path)`);
    } else if (!items.every(isFact)) {
      out.push(`${name}, but not every item has both a label and a value (each item must be {label, value})`);
    }
  }
  return out;
};
