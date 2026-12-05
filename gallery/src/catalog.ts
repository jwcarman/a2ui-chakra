import type {ReactCatalogComponent} from '@a2ui/react';
import {MessageProcessor, STRICT_VALIDATION} from '@a2ui/web_core/v1_0';
import type {ProcessableMessagePayload} from '@a2ui/web_core/v1_0';
import {createBasicCatalog, createChakraCatalog} from '@jwcarman/a2ui-chakra';
import {defineChakraCatalog} from '@jwcarman/a2ui-chakra/catalog';
import {chartsUi} from '@jwcarman/a2ui-chakra-charts';
import {charts} from '@jwcarman/a2ui-chakra-charts/catalog';

/** The gallery's catalog: the Chakra catalog, every family plus the charts extension. */
export const GALLERY_CATALOG_ID = 'https://jwcarman.github.io/a2ui-chakra/gallery/v1';

const galleryDefinition = defineChakraCatalog({id: GALLERY_CATALOG_ID, extensions: [charts]});

/** The gallery's catalog and the basic catalog (`BASIC_CATALOG_ID`, rendered through the adapters), so either id renders. */
const CATALOGS = [createChakraCatalog(galleryDefinition, [chartsUi]), createBasicCatalog()];

export type ActionListener = (action: unknown) => void;

export type Processed =
  {processor: MessageProcessor<ReactCatalogComponent>; error?: undefined} | {processor?: undefined; error: string};

/** Feeds `messages` to a fresh processor that checks them against the catalog. A processing error is returned, never thrown. */
export function processMessages(messages: unknown[], onAction: ActionListener): Processed {
  const processor = new MessageProcessor<ReactCatalogComponent>(CATALOGS, onAction, {
    validationConfig: STRICT_VALIDATION,
  });
  try {
    processor.processMessages(messages as ProcessableMessagePayload);
    return {processor};
  } catch (e) {
    return {error: e instanceof Error ? e.message : String(e)};
  }
}
