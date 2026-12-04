import {afterEach, describe, expect, it} from 'vitest';
import {cleanup, fireEvent, render, screen} from '@testing-library/react';
import {A2uiChakraProvider} from '@jwcarman/a2ui-chakra';
import {BASIC_CATALOG_ID} from '@jwcarman/a2ui-chakra/catalog';
import {PastePanel, parseMessages} from '../src/PastePanel';
import {GALLERY_CATALOG_ID} from '../src/catalog';

afterEach(cleanup);

const surface = (catalogId: string, components: unknown[], value: unknown = {}) =>
  JSON.stringify([
    {version: '1.0', createSurface: {surfaceId: 'p', catalogId, components}},
    {version: '1.0', updateDataModel: {surfaceId: 'p', path: '/', value}},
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
    expect(parseMessages('[{"version":"1.0","createSurface":{"surfaceId":"p","catalogId":"x","components":[]}}]')).toHaveProperty('messages');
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

  it('renders the gallery catalog components', () => {
    mount();
    paste(surface(GALLERY_CATALOG_ID, [{id: 'root', component: 'Stat', label: 'Revenue', value: {'@path': '/v'}}], {v: '$1,000'}));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('Revenue')).toBeTruthy();
    expect(screen.getByText('$1,000')).toBeTruthy();
  });
});
