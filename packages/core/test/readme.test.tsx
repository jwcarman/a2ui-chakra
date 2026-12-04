import {describe, expect, it} from 'vitest';
import {render} from '@testing-library/react';
import {A2uiSurface} from '@a2ui/react';
import type {ReactCatalogComponent} from '@a2ui/react';
import {MessageProcessor} from '@a2ui/web_core/v1_0';
import type {ProcessableMessagePayload} from '@a2ui/web_core/v1_0';
import {A2uiChakraProvider, createBasicCatalog, createChakraCatalog} from '../src/index';
import {defineChakraCatalog} from '../src/catalog/index';
import {surface} from '../src/testing';

// Mirrors the README. Typechecking this file is the test: it fails to compile if a catalog factory's return type stops
// being assignable to the processor's catalog list or to what A2uiSurface needs.
const mount = (processor: MessageProcessor<ReactCatalogComponent>) =>
  render(
    <A2uiChakraProvider accent="teal">
      {Array.from(processor.model.surfacesMap.values()).map(s => (
        <A2uiSurface key={s.id} surface={s} />
      ))}
    </A2uiChakraProvider>,
  );

describe('README', () => {
  it('quick start: the Chakra catalog compiles and renders', () => {
    const onAction = (action: unknown): void => void action;
    const catalogDef = defineChakraCatalog({id: 'https://myapp.example/catalog/v1'});
    const processor = new MessageProcessor<ReactCatalogComponent>([createChakraCatalog(catalogDef)], onAction);
    processor.processMessages(surface([{id: 'root', component: 'Heading', text: 'Hello'}], {}, catalogDef.id) as ProcessableMessagePayload);
    expect(mount(processor).container.textContent).toContain('Hello');
  });

  it('basic catalog: compiles and renders', () => {
    const onAction = (action: unknown): void => void action;
    const processor = new MessageProcessor<ReactCatalogComponent>([createBasicCatalog()], onAction);
    processor.processMessages(surface([{id: 'root', component: 'Text', text: 'Hello'}]) as ProcessableMessagePayload);
    expect(mount(processor).container.textContent).toContain('Hello');
  });
});
