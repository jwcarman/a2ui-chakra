import type {ComponentApi} from '@a2ui/web_core';
import type {ViewProps} from '../chakra/view';

/** What an adapter hands the Chakra view besides the props: the same `buildChild` and accessibility refs. */
export type PassedOn = Omit<ViewProps<ComponentApi>, 'props' | 'metadata'>;

/** The parts of an adapter's render props that the Chakra view receives unchanged. */
export const passOn = ({buildChild, accessibilityRef, validationErrorsRef}: PassedOn): PassedOn => ({
  buildChild,
  accessibilityRef,
  validationErrorsRef,
});
