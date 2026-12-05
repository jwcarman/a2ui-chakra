// Look and feel. Components use only Chakra's semantic tokens (fg, bg, border, ...), the app's palette (inherited
// from its own `colorPalette` on `html` or a parent) and the theme context, so an app restyles every screen by changing
// its palette, what it passes to <A2uiChakraProvider>, or by building its own Chakra system with createA2uiSystem().
import {createContext, useContext} from 'react';
import {createSystem, defaultConfig, defineConfig} from '@chakra-ui/react';
import {LUCIDE_ICONS, type IconSet} from './icons';

export type A2uiTheme = {
  /**
   * Chart series colors, in order. Chakra color tokens, so they follow the theme. The default leads with the app's own
   * palette (`colorPalette.solid`).
   */
  chartColors: string[];
  /** BCP 47 locale for numbers; undefined uses the browser's. */
  locale?: string;
  /**
   * IANA time zone, e.g. "America/New_York", whose wall clock shows and takes datetime instants (a catalog defined with
   * `dateTime: "instant"`); undefined uses the browser's.
   */
  timeZone?: string;
  /** ISO 4217 currency code for the `currency` number format. */
  currency: string;
  /** Minor-unit digits by currency code, overriding Intl's (for example `{HUF: 2}`). */
  currencyDigits?: Record<string, number>;
  /** Phone entry: `northAmerican` (default true) reads ten digits as +1; `message` replaces the invalid-number text. */
  phone?: {northAmerican?: boolean; message?: string};
  /**
   * Replacement texts: the email, url and amount validation messages, the words `boolean` shows ("Yes", "No"), and what
   * a chart with no rows says ("No data yet").
   */
  messages?: {email?: string; url?: string; amount?: string; yes?: string; no?: string; noData?: string};
  /** Icon components by catalog name. */
  icons: IconSet;
};

export const DEFAULT_THEME: A2uiTheme = {
  chartColors: [
    'colorPalette.solid',
    // The palettes apps choose most (blue, purple) come last, so they repeat the lead colour only on a crowded chart.
    'orange.solid',
    'green.solid',
    'red.solid',
    'cyan.solid',
    'pink.solid',
    'purple.solid',
    'blue.solid',
  ],
  locale: undefined,
  currency: 'USD',
  icons: LUCIDE_ICONS,
};

export const A2uiThemeContext = createContext<A2uiTheme>(DEFAULT_THEME);
export const useA2uiTheme = (): A2uiTheme => useContext(A2uiThemeContext);

type SystemConfig = Parameters<typeof defineConfig>[0];

/**
 * A Chakra system for A2UI screens: Chakra's defaults plus your overrides, for example
 * `createA2uiSystem({theme: {tokens: {fonts: {body: {value: 'Inter, sans-serif'}}}}})`.
 * Chakra's CSS reset ("preflight") is on and page-wide: its components set a border width and rely on
 * the reset for border-style, so turning it off removes every border.
 */
export function createA2uiSystem(overrides: SystemConfig = {}) {
  return createSystem(defaultConfig, defineConfig({preflight: true, ...overrides}));
}

export const defaultSystem = createA2uiSystem();
