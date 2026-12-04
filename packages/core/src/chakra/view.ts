import type {ReactA2uiComponentProps} from '@a2ui/react';
import type {ComponentApi, InferredComponentApiSchemaType, ResolveA2uiProps} from '@a2ui/web_core';

/**
 * What a Chakra catalog component's view receives: its resolved props, `buildChild` and the accessibility refs. The
 * views are exported so the basic adapter can render the same components from the basic catalog's props.
 */
export type ViewProps = ReactA2uiComponentProps<ResolveA2uiProps<InferredComponentApiSchemaType<ComponentApi>>>;
