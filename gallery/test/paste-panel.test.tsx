import {afterEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen} from '@testing-library/react';
import type {ComponentProps} from 'react';
import {A2uiChakraProvider} from '@jwcarman/a2ui-chakra';
import {BASIC_CATALOG_ID} from '@jwcarman/a2ui-chakra/catalog';
import {PastePanel, parseMessages} from '../src/PastePanel';
import {GALLERY_CATALOG_ID, LEGACY_GALLERY_CATALOG_ID} from '../src/catalog';

// Forces a render-time throw for surface "boom", standing in for a component that crashes while rendering.
vi.mock('@a2ui/react', async importOriginal => {
  const original = await importOriginal<typeof import('@a2ui/react')>();
  const A2uiSurface = (props: ComponentProps<typeof original.A2uiSurface>) => {
    if (props.surface.id === 'boom') throw new Error('Component exploded while rendering');
    return <original.A2uiSurface {...props} />;
  };
  return {...original, A2uiSurface};
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const surface = (catalogId: string, components: unknown[], value: unknown = {}, surfaceId = 'p') =>
  JSON.stringify([
    {version: '1.0', createSurface: {surfaceId, catalogId, components}},
    {version: '1.0', updateDataModel: {surfaceId, path: '/', value}},
  ]);

const mount = () =>
  render(
    <A2uiChakraProvider>
      <PastePanel initialText="" onAction={() => undefined} />
    </A2uiChakraProvider>,
  );

const paste = (text: string) => {
  fireEvent.change(screen.getByLabelText('A2UI messages'), {target: {value: text}});
  fireEvent.click(screen.getByRole('button', {name: 'Render'}));
};

describe('parseMessages', () => {
  it('rejects text that is not JSON', () => {
    expect(parseMessages('not json')).toEqual({error: expect.stringContaining('JSON')});
  });

  it('rejects JSON that is not an array', () => {
    expect(parseMessages('{"version":"1.0"}')).toEqual({error: 'Expected a JSON array of A2UI messages'});
  });

  it('accepts an array of messages', () => {
    expect(
      parseMessages('[{"version":"1.0","createSurface":{"surfaceId":"p","catalogId":"x","components":[]}}]'),
    ).toHaveProperty('messages');
  });
});

describe('PastePanel', () => {
  it('shows a parse error and keeps working', () => {
    mount();
    paste('not json');
    expect(screen.getByRole('alert').textContent).toContain('JSON');
    paste('{"version":"1.0"}');
    expect(screen.getByRole('alert').textContent).toContain('Expected a JSON array of A2UI messages');
  });

  it("shows the processor's error for an unknown component, then renders a valid paste", () => {
    mount();
    paste(surface(BASIC_CATALOG_ID, [{id: 'root', component: 'NoSuchWidget'}]));
    expect(screen.getByRole('alert').textContent).toContain('NoSuchWidget');

    paste(surface(BASIC_CATALOG_ID, [{id: 'root', component: 'Text', text: 'Hello from the paste panel'}]));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('Hello from the paste panel')).toBeTruthy();
  });

  it('renders the gallery catalog (Chakra) components', () => {
    mount();
    paste(
      surface(GALLERY_CATALOG_ID, [{id: 'root', component: 'Stat', label: 'Revenue', value: {'@path': '/v'}}], {
        v: '$1,000',
      }),
    );
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('Revenue')).toBeTruthy();
    expect(screen.getByText('$1,000')).toBeTruthy();
  });

  it('still renders the deprecated jwcarman.github.io gallery catalog id', () => {
    mount();
    paste(surface(LEGACY_GALLERY_CATALOG_ID, [{id: 'root', component: 'Stat', label: 'Legacy', value: 'kept'}]));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('Legacy')).toBeTruthy();
    expect(screen.getByText('kept')).toBeTruthy();
  });

  it('shows a render-time error, then renders a valid paste', () => {
    // React and the boundary report the caught error on the console; keep the test output clean and check they did.
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mount();
    paste(surface(BASIC_CATALOG_ID, [{id: 'root', component: 'Text', text: 'Never shown'}], {}, 'boom'));
    expect(screen.getByRole('alert').textContent).toContain('Component exploded while rendering');
    expect(warn).toHaveBeenCalled();

    paste(surface(BASIC_CATALOG_ID, [{id: 'root', component: 'Text', text: 'Rendered after the crash'}]));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('Rendered after the crash')).toBeTruthy();
  });
});
