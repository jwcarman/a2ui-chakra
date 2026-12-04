import type {ReactCatalogComponent} from '@a2ui/react';
import {MessageProcessor, STRICT_VALIDATION} from '@a2ui/web_core/v1_0';
import type {ProcessableMessagePayload} from '@a2ui/web_core/v1_0';
import {createChakraCatalog, layoutUi} from '@jwcarman/a2ui-chakra';
import {defineCatalog, defineChakraCatalog, layout} from '@jwcarman/a2ui-chakra/catalog';
import {chartsUi} from '@jwcarman/a2ui-chakra-charts';
import {charts} from '@jwcarman/a2ui-chakra-charts/catalog';
import {dataUi} from '@jwcarman/a2ui-chakra-data';
import {data} from '@jwcarman/a2ui-chakra-data/catalog';
import {statusUi} from '@jwcarman/a2ui-chakra-status';
import {status} from '@jwcarman/a2ui-chakra-status/catalog';
import {contentUi} from '@jwcarman/a2ui-chakra-content';
import {content} from '@jwcarman/a2ui-chakra-content/catalog';
import {formsUi} from '@jwcarman/a2ui-chakra-forms';
import {forms} from '@jwcarman/a2ui-chakra-forms/catalog';
import {navigationUi} from '@jwcarman/a2ui-chakra-navigation';
import {navigation} from '@jwcarman/a2ui-chakra-navigation/catalog';

export const GALLERY_CATALOG_ID = 'https://jwcarman.github.io/a2ui-chakra/gallery/v1';

/** The Chakra catalog (every family plus the charts extension, no basic components): its own id, so samples written for it render beside the older groups. */
export const GALLERY_CHAKRA_CATALOG_ID = 'https://jwcarman.github.io/a2ui-chakra/gallery/chakra/v1';

const chakraDefinition = defineChakraCatalog({id: GALLERY_CHAKRA_CATALOG_ID, extensions: [charts]});

const galleryDefinition = defineCatalog({id: GALLERY_CATALOG_ID, collections: [layout, data, status, content, forms, navigation]});

/** The basic catalog (`BASIC_CATALOG_ID`), the gallery's catalog (basic + layout + data + status + content + forms + navigation) and the Chakra catalog, so each id renders. */
const CATALOGS = [createChakraCatalog(), createChakraCatalog(galleryDefinition, [layoutUi, dataUi, statusUi, contentUi, formsUi, navigationUi]), createChakraCatalog(chakraDefinition, [chartsUi])];

export type ActionListener = (action: unknown) => void;

export type Processed = {processor: MessageProcessor<ReactCatalogComponent>; error?: undefined} | {processor?: undefined; error: string};

/** Feeds `messages` to a fresh processor that checks them against the catalog. A processing error is returned, never thrown. */
export function processMessages(messages: unknown[], onAction: ActionListener): Processed {
  const processor = new MessageProcessor<ReactCatalogComponent>(CATALOGS, onAction, {validationConfig: STRICT_VALIDATION});
  try {
    processor.processMessages(messages as ProcessableMessagePayload);
    return {processor};
  } catch (e) {
    return {error: e instanceof Error ? e.message : String(e)};
  }
}
