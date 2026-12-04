import {useMemo, type ReactNode} from 'react';
import {Box, ChakraProvider, type SystemContext} from '@chakra-ui/react';
import {FormatterContext, useCreateFormatter} from './format';
import {LUCIDE_ICONS, type IconSet} from './icons';
import {A2uiThemeContext, DEFAULT_THEME, defaultSystem, type A2uiTheme} from './theme';

export type A2uiChakraProviderProps = Partial<Omit<A2uiTheme, 'icons'>> & {
  icons?: Partial<IconSet>;
  children: ReactNode;
  system?: SystemContext;
};

/** Mount once, above every <A2uiSurface>. Supplies Chakra, and the accent, chart colors, locale, currency and icons the components use. */
export function A2uiChakraProvider({
  children, system = defaultSystem, accent = DEFAULT_THEME.accent, chartColors = DEFAULT_THEME.chartColors,
  locale, currency = DEFAULT_THEME.currency, icons,
}: A2uiChakraProviderProps) {
  const formatter = useCreateFormatter(locale, currency);
  const theme = useMemo<A2uiTheme>(
    () => ({accent, chartColors, locale, currency, icons: {...LUCIDE_ICONS, ...icons}}),
    [accent, chartColors, locale, currency, icons],
  );
  return (
    <ChakraProvider value={system}>
      <A2uiThemeContext.Provider value={theme}>
        <FormatterContext.Provider value={formatter}>
          {/* colorPalette is inherited, so every component picks up the accent without being told */}
          <Box colorPalette={accent} display="contents">{children}</Box>
        </FormatterContext.Provider>
      </A2uiThemeContext.Provider>
    </ChakraProvider>
  );
}
