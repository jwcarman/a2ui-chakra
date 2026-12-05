import {createContext, useContext} from 'react';
import type {MouseEvent} from 'react';

// A Dialog or Drawer renders its trigger Button in place. The overlay's trigger props (its id, aria-haspopup,
// aria-expanded, aria-controls and the click that opens it) belong on that Button itself, not on a wrapper, so the
// overlay hands them down here and the Button's shell spreads them on.

/** The trigger props of the overlay whose trigger is being rendered; undefined anywhere else. */
export type TriggerProps = Record<string, unknown> & {onClick?: (event: MouseEvent<HTMLButtonElement>) => void};

export const OverlayTriggerContext = createContext<TriggerProps | undefined>(undefined);

/** The trigger props for the Button being rendered, when it is an overlay's trigger. */
export const useOverlayTrigger = (): TriggerProps | undefined => useContext(OverlayTriggerContext);
