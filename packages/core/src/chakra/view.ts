import type {ReactA2uiComponentProps} from '@a2ui/react';
import type {ComponentApi, GenerateSetters, InferredComponentApiSchemaType, ResolveA2uiProps} from '@a2ui/web_core';

type Shape<Api extends ComponentApi> = InferredComponentApiSchemaType<Api>;

/**
 * The resolved props of `Api`, as its view reads them. The binder adds a setter for every bindable prop; a view only
 * calls the ones it needs (inputs call `setValue`), so here they are optional and an adapter passes just those.
 */
export type ViewPropsOf<Api extends ComponentApi> = Omit<
  ResolveA2uiProps<Shape<Api>>,
  keyof GenerateSetters<Shape<Api>>
> &
  Partial<GenerateSetters<Shape<Api>>>;

/**
 * What the view of a Chakra catalog component with API `Api` receives: its resolved props, `buildChild` and the
 * accessibility refs. Not the deprecated `context`: a view reads its node through `useComponentNode` and the hooks
 * built on it. The views are exported so the basic adapter can render the same components from the basic catalog's
 * props; typing them by their API makes an adapter's prop mapping a compile-time check.
 */
export type ViewProps<Api extends ComponentApi> = Omit<
  ReactA2uiComponentProps<ViewPropsOf<Api>>,
  'props' | 'context'
> & {props: ViewPropsOf<Api>};
