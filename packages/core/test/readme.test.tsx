import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {describe, expect, it} from 'vitest';
import {render, screen} from '@testing-library/react';
import {A2uiSurface} from '@a2ui/react';
import type {ReactCatalogComponent} from '@a2ui/react';
import {MessageProcessor} from '@a2ui/web_core/v1_0';
import type {ProcessableMessagePayload} from '@a2ui/web_core/v1_0';
import {A2uiChakraProvider, createBasicCatalog, createChakraCatalog} from '../src/index';
import {defineChakraCatalog} from '../src/catalog/index';
import {surface} from '../src/testing';

// Mirrors the README. Typechecking this file is the test: it fails to compile if a catalog factory's return type stops
// being assignable to the processor's catalog list or to what A2uiSurface needs.
const mount = (processor: MessageProcessor<ReactCatalogComponent>, locale?: string) =>
  render(
    <A2uiChakraProvider accent="teal" locale={locale}>
      {Array.from(processor.model.surfacesMap.values()).map(s => (
        <A2uiSurface key={s.id} surface={s} />
      ))}
    </A2uiChakraProvider>,
  );

// The money guide on the docs site holds the MoneyInput example.
const formatsGuide = readFileSync(join(import.meta.dirname, '../../../docs/guides/formats.md'), 'utf8');

/** The formats guide's ```json example for `component`, parsed, so a test of it cannot drift from the docs. */
function jsonExample(component: string): Record<string, unknown> {
  const blocks = [...formatsGuide.matchAll(/```json\n([\s\S]*?)```/g)].map(m => m[1] ?? '');
  const block = blocks.find(b => b.includes(`"component": "${component}"`));
  if (block === undefined) throw new Error(`docs/guides/formats.md has no JSON example of a ${component}.`);
  return JSON.parse(block) as Record<string, unknown>;
}

describe('README', () => {
  it('quick start: the Chakra catalog compiles and renders', () => {
    const onAction = (action: unknown): void => void action;
    const catalogDef = defineChakraCatalog({id: 'https://myapp.example/catalog/v1'});
    const processor = new MessageProcessor<ReactCatalogComponent>([createChakraCatalog(catalogDef)], onAction);
    processor.processMessages(
      surface([{id: 'root', component: 'Heading', text: 'Hello'}], {}, catalogDef.id) as ProcessableMessagePayload,
    );
    expect(mount(processor).container.textContent).toContain('Hello');
  });

  it('basic catalog: compiles and renders', () => {
    const onAction = (action: unknown): void => void action;
    const processor = new MessageProcessor<ReactCatalogComponent>([createBasicCatalog()], onAction);
    processor.processMessages(surface([{id: 'root', component: 'Text', text: 'Hello'}]) as ProcessableMessagePayload);
    expect(mount(processor).container.textContent).toContain('Hello');
  });

  it("money: the formats guide's MoneyInput example renders", () => {
    const catalogDef = defineChakraCatalog({id: 'https://myapp.example/catalog/v1'});
    const processor = new MessageProcessor<ReactCatalogComponent>([createChakraCatalog(catalogDef)], () => undefined);
    const example = {...jsonExample('MoneyInput'), id: 'root'};
    processor.processMessages(
      surface(
        [example as {id: string; component: string}],
        {price: {minorUnits: 15000, currency: 'USD'}},
        catalogDef.id,
      ) as ProcessableMessagePayload,
    );
    mount(processor, 'en-US');
    expect((screen.getByLabelText(/^Price/) as HTMLInputElement).value).toBe('150.00');
    expect(screen.getByText('$')).toBeDefined();
  });
});
