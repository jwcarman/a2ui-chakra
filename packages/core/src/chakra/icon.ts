import {useA2uiTheme} from '../theme';
import type {IconComponent} from '../icons';

/** The icon for a catalog icon name, or nothing for a missing or unknown name. */
export function useIcon(name: unknown): IconComponent | undefined {
  const icons = useA2uiTheme().icons as Partial<Record<string, IconComponent>>;
  return typeof name === 'string' && Object.hasOwn(icons, name) ? icons[name] : undefined;
}
