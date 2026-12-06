// Look and feel. Components use only Chakra's semantic tokens (fg, bg, border, ...), the app's palette (inherited
// from its own `colorPalette` on `html` or a parent) and the theme context, so an app restyles every screen by changing
// its palette, what it passes to <A2uiChakraProvider>, or by building its own Chakra system with createA2uiSystem().
import {createContext, useContext} from 'react';
import {createSystem, defaultConfig, defineConfig} from '@chakra-ui/react';
import {LUCIDE_ICONS, type IconSet} from './icons';

export type A2uiTheme = {
  /**
   * Chart series colors, in order. Chakra color tokens, so they follow the theme. The default is a fixed list, the same
   * in every app: a palette's own solid can be near-black (gray), so it never leads unless the app puts
   * `colorPalette.solid` here itself.
   */
  chartColors: string[];
  /** BCP 47 locale for numbers, and for a DateTimeInput's date; undefined uses the browser's. */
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
   * Replacement texts: the email, url and amount validation messages, the words `boolean` shows ("Yes", "No"), what a
   * chart with no rows says ("No data yet"), and the searchable choosers' texts: a search with no results ("No
   * matches"), the start of a chip's remove button's name ("Remove"), the mark after a chosen inactive option
   * ("(inactive)") and what a MultiSelect at its `max` says ("Up to {max}", with `{max}` replaced by the number).
   */
  messages?: {
    email?: string;
    url?: string;
    amount?: string;
    yes?: string;
    no?: string;
    noData?: string;
    noMatches?: string;
    remove?: string;
    inactive?: string;
    maxChoices?: string;
  };
  /** Icon components by catalog name. */
  icons: IconSet;
};

export const DEFAULT_THEME: A2uiTheme = {
  chartColors: [
    'blue.solid',
    'orange.solid',
    'green.solid',
    'red.solid',
    'purple.solid',
    'cyan.solid',
    'pink.solid',
    'teal.solid',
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
