import {render, screen} from '@testing-library/react';
import {describe, expect, it} from 'vitest';
import {IconApi} from '@a2ui/web_core/catalogs/basic/v1';
import {A2uiChakraProvider, DEFAULT_THEME, LUCIDE_ICONS, useA2uiTheme, useFormatter} from '../src/index';
import type {IconComponent} from '../src/index';

const Custom: IconComponent = () => null;

describe('A2uiChakraProvider', () => {
  it('merges custom icons over the Lucide set', () => {
    let icons: ReturnType<typeof useA2uiTheme>['icons'] | undefined;
    const Probe = () => {
      icons = useA2uiTheme().icons;
      return null;
    };
    render(
      <A2uiChakraProvider icons={{star: Custom}}>
        <Probe />
      </A2uiChakraProvider>,
    );
    expect(icons?.star).toBe(Custom);
    expect(icons?.home).toBe(LUCIDE_ICONS.home);
  });

  it('has an icon for every catalog name', () => {
    const names = IconApi.schema.shape.name.options[0].options;
    expect(names.length).toBeGreaterThan(0);
    for (const n of names) expect(LUCIDE_ICONS[n]).toBeDefined();
    expect(LUCIDE_ICONS.fallback).toBeDefined();
  });

  it('formats with the provider locale and currency', () => {
    const Probe = () => <span data-testid="out">{useFormatter().format(1234, 'currency')}</span>;
    render(
      <A2uiChakraProvider locale="en-GB" currency="GBP">
        <Probe />
      </A2uiChakraProvider>,
    );
    expect(screen.getByTestId('out').textContent).toBe('£1,234');
  });

  it('exposes the accent, with a default', () => {
    const Probe = () => <span data-testid="accent">{useA2uiTheme().accent}</span>;
    const {unmount} = render(
      <A2uiChakraProvider accent="teal">
        <Probe />
      </A2uiChakraProvider>,
    );
    expect(screen.getByTestId('accent').textContent).toBe('teal');
    unmount();
    render(
      <A2uiChakraProvider>
        <Probe />
      </A2uiChakraProvider>,
    );
    expect(screen.getByTestId('accent').textContent).toBe(DEFAULT_THEME.accent);
  });

  it('exposes currencyDigits, phone and messages from its props', () => {
    let theme: ReturnType<typeof useA2uiTheme> | undefined;
    const Probe = () => {
      theme = useA2uiTheme();
      return null;
    };
    render(
      <A2uiChakraProvider currencyDigits={{HUF: 2}} phone={{northAmerican: false}} messages={{email: 'Bad email'}}>
        <Probe />
      </A2uiChakraProvider>,
    );
    expect(theme?.currencyDigits).toEqual({HUF: 2});
    expect(theme?.phone).toEqual({northAmerican: false});
    expect(theme?.messages).toEqual({email: 'Bad email'});
  });
});
