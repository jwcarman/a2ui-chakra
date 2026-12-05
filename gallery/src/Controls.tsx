import type {ReactNode} from 'react';
import {Box, HStack, IconButton, NativeSelect, Stack, Text} from '@chakra-ui/react';
import {LuMoon, LuSun} from 'react-icons/lu';
import {useColorMode} from './color-mode';

export type Settings = {palette: string; locale: string; currency: string};

export const DEFAULT_SETTINGS: Settings = {palette: 'blue', locale: '', currency: 'USD'};

const PALETTES = ['gray', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'cyan', 'purple', 'pink'];
const LOCALES = ['en-US', 'en-GB', 'de-DE', 'fr-FR', 'ja-JP'];
const CURRENCIES = ['USD', 'GBP', 'EUR', 'JPY'];

function Labeled({label, children}: Readonly<{label: string; children: ReactNode}>) {
  return (
    <Stack gap="1">
      <Text textStyle="xs" color="fg.muted">
        {label}
      </Text>
      {children}
    </Stack>
  );
}

/** Colour palette, light/dark, locale and currency: everything the provider takes that changes how samples look. */
export function Controls({settings, onChange}: Readonly<{settings: Settings; onChange: (s: Settings) => void}>) {
  const {colorMode, toggleColorMode} = useColorMode();
  return (
    <HStack gap="5" wrap="wrap" align="end">
      <Labeled label="Palette">
        <HStack gap="1" h="8" role="radiogroup" aria-label="Palette">
          {PALETTES.map(c => (
            <Box
              key={c}
              as="button"
              role="radio"
              aria-checked={settings.palette === c}
              aria-label={c}
              title={c}
              onClick={() => onChange({...settings, palette: c})}
              boxSize="5"
              rounded="full"
              bg={`${c}.solid`}
              cursor="pointer"
              outline="2px solid"
              outlineOffset="2px"
              outlineColor={settings.palette === c ? 'fg' : 'transparent'}
            />
          ))}
        </HStack>
      </Labeled>
      <Labeled label="Locale">
        <NativeSelect.Root size="sm" w="36">
          <NativeSelect.Field
            aria-label="Locale"
            value={settings.locale}
            onChange={e => onChange({...settings, locale: e.target.value})}
          >
            <option value="">Browser default</option>
            {LOCALES.map(l => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
      </Labeled>
      <Labeled label="Currency">
        <NativeSelect.Root size="sm" w="24">
          <NativeSelect.Field
            aria-label="Currency"
            value={settings.currency}
            onChange={e => onChange({...settings, currency: e.target.value})}
          >
            {CURRENCIES.map(c => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
      </Labeled>
      <IconButton
        aria-label={colorMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        variant="outline"
        size="sm"
        onClick={toggleColorMode}
      >
        {colorMode === 'dark' ? <LuSun /> : <LuMoon />}
      </IconButton>
    </HStack>
  );
}
