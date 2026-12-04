import {describe, expect, it} from 'vitest';
import {render} from '@testing-library/react';
import {A2uiSurface} from '@a2ui/react';
import type {ReactCatalogComponent} from '@a2ui/react';
import {MessageProcessor} from '@a2ui/web_core/v1_0';
import type {ProcessableMessagePayload} from '@a2ui/web_core/v1_0';
import {A2uiChakraProvider, createChakraCatalog} from '../src/index';
import {surface} from '../src/testing';

// Mirrors the README quick start. Typechecking this file is the test: it fails to compile if createChakraCatalog's
// return type stops being assignable to the processor's catalog list or to what A2uiSurface needs.
describe('README quick start', () => {
  it('compiles and renders', () => {
    const onAction = (action: unknown): void => void action;
    const processor = new MessageProcessor<ReactCatalogComponent>([createChakraCatalog()], onAction);
    processor.processMessages(surface([{id: 'root', component: 'Text', text: 'Hello'}]) as ProcessableMessagePayload);
    const {container} = render(
      <A2uiChakraProvider accent="teal">
        {Array.from(processor.model.surfacesMap.values()).map(s => (
          <A2uiSurface key={s.id} surface={s} />
        ))}
      </A2uiChakraProvider>,
    );
    expect(container.textContent).toContain('Hello');
  });
});
