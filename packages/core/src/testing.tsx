import type {ReactNode} from 'react';
import {render} from '@testing-library/react';
import type {RenderResult} from '@testing-library/react';
import {A2uiSurface, MarkdownContext} from '@a2ui/react';
import type {ReactCatalogComponent} from '@a2ui/react';
import {MessageProcessor} from '@a2ui/web_core/v1_0';
import type {Catalog as WebCatalog, ProcessableMessagePayload} from '@a2ui/web_core/v1_0';
import {renderMarkdown} from '@a2ui/markdown-it';
import {A2uiChakraProvider} from './provider';
import type {A2uiChakraProviderProps} from './provider';
import {createBasicCatalog} from './create-catalog';
import type {A2uiComponent} from './catalog/define';
import {BASIC_CATALOG_ID} from './catalog/define';

/** Builds the `createSurface` + `updateDataModel` messages for surface `s1`, so tests stay short. */
export function surface(
  components: A2uiComponent[],
  data: Record<string, unknown> = {},
  catalogId: string = BASIC_CATALOG_ID,
): unknown[] {
  return [
    {version: '1.0', createSurface: {surfaceId: 's1', catalogId, components}},
    {version: '1.0', updateDataModel: {surfaceId: 's1', path: '/', value: data}},
  ];
}

/**
 * Mounts the provider and a message processor (the basic catalog unless `opts.catalog` is given), feeds it `messages`,
 * and renders every surface. `actions` collects what the user triggers. Markdown is wired to `@a2ui/markdown-it`.
 * `opts.wrap` puts something around the surfaces, inside the provider (a `A2uiFormProvider`, say).
 */
export function renderMessages(
  messages: unknown[],
  opts: {
    catalog?: WebCatalog<ReactCatalogComponent>;
    theme?: Omit<A2uiChakraProviderProps, 'children'>;
    wrap?: (surfaces: ReactNode) => ReactNode;
  } = {},
): {actions: unknown[]; processor: MessageProcessor} & RenderResult {
  const actions: unknown[] = [];
  const processor = new MessageProcessor<ReactCatalogComponent>([opts.catalog ?? createBasicCatalog()], a => {
    actions.push(a);
  });
  processor.processMessages(messages as ProcessableMessagePayload);
  const surfaces = Array.from(processor.model.surfacesMap.values()).map(s => <A2uiSurface key={s.id} surface={s} />);
  const result = render(
    <A2uiChakraProvider {...opts.theme}>
      <MarkdownContext.Provider value={renderMarkdown}>
        {opts.wrap ? opts.wrap(surfaces) : surfaces}
      </MarkdownContext.Provider>
    </A2uiChakraProvider>,
  );
  return {actions, processor, ...result};
}

export {checkRules} from './rules';
