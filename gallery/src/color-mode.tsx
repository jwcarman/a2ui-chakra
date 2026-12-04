// Light/dark mode the way the Chakra v3 docs wire it: next-themes toggles a `dark` class on <html>,
// which Chakra's semantic tokens follow.
import type {ReactNode} from 'react';
import {ThemeProvider, useTheme} from 'next-themes';

export function ColorModeProvider({children}: Readonly<{children: ReactNode}>) {
  return (
    <ThemeProvider attribute="class" disableTransitionOnChange>
      {children}
    </ThemeProvider>
  );
}

export type ColorMode = 'light' | 'dark';

export function useColorMode(): {colorMode: ColorMode; toggleColorMode: () => void} {
  const {resolvedTheme, setTheme, forcedTheme} = useTheme();
  const colorMode: ColorMode = (forcedTheme ?? resolvedTheme) === 'dark' ? 'dark' : 'light';
  return {colorMode, toggleColorMode: () => setTheme(colorMode === 'dark' ? 'light' : 'dark')};
}
