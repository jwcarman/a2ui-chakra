import {useMemo, type ReactNode} from 'react';
import {ChakraProvider, type SystemContext} from '@chakra-ui/react';
import {FormatterContext, useCreateFormatter} from './format';
import {LUCIDE_ICONS, type IconComponent, type IconSet} from './icons';
import {assertTimeZone} from './zone';
import {A2uiThemeContext, DEFAULT_THEME, defaultSystem, type A2uiTheme} from './theme';

export type A2uiChakraProviderProps = Partial<Omit<A2uiTheme, 'icons'>> & {
  icons?: Partial<IconSet>;
  children: ReactNode;
  system?: SystemContext;
};

/** The Lucide set with `overrides` on top; an undefined override keeps the Lucide icon. */
function withIcons(overrides?: Partial<IconSet>): IconSet {
  const merged: IconSet = {...LUCIDE_ICONS};
  for (const [name, icon] of Object.entries(overrides ?? {}))
    if (icon) (merged as Record<string, IconComponent>)[name] = icon;
  return merged;
}

/**
 * Mount once, above every <A2uiSurface>. Supplies Chakra, and the chart colors, locale, time zone, currency and icons the
 * components use. Components take their palette from the app's own `colorPalette` (on `html` or any parent), as any
 * Chakra component does. Throws a RangeError when `timeZone` is not a time zone Intl knows.
 */
export function A2uiChakraProvider({
  children,
  system = defaultSystem,
  chartColors = DEFAULT_THEME.chartColors,
  locale,
  timeZone,
  currency = DEFAULT_THEME.currency,
  currencyDigits,
  phone,
  messages,
  icons,
}: A2uiChakraProviderProps) {
  if (timeZone !== undefined) assertTimeZone(timeZone);
  const formatter = useCreateFormatter(locale, currency, currencyDigits);
  const theme = useMemo<A2uiTheme>(
    () => ({chartColors, locale, timeZone, currency, currencyDigits, phone, messages, icons: withIcons(icons)}),
    [chartColors, locale, timeZone, currency, currencyDigits, phone, messages, icons],
  );
  return (
    <ChakraProvider value={system}>
      <A2uiThemeContext.Provider value={theme}>
        <FormatterContext.Provider value={formatter}>{children}</FormatterContext.Provider>
      </A2uiThemeContext.Provider>
    </ChakraProvider>
  );
}
