import type {ReactComponentImplementation} from '@a2ui/react';
import type {Family} from '../catalog/index';
import {DATA_UI} from './data';
import {INPUTS_UI} from './inputs/index';
import {LAYOUT_UI} from './layout';
import {NAVIGATION_UI} from './navigation';
import {OVERLAYS_UI} from './overlays';
import {STATUS_UI} from './status';
import {TEXT_UI} from './text';

export {INSTANT_INPUTS_UI} from './inputs/index';
export {paletteFor} from './tone';
export {readList} from './lists';
export {ContainerShell, InputShell, useDisabled, useInputValue} from './shells';
export {OverlayContentContext, useCloseOverlay} from './overlays';
export {FormExtraActionsContext} from './inputs/actions';
export {ValueCell} from './value';

/** The React implementation of every component of each family; the component modules add to these lists. */
export const FAMILY_UI: Record<Family, ReactComponentImplementation[]> = {
  layout: LAYOUT_UI,
  text: TEXT_UI,
  inputs: INPUTS_UI,
  overlays: OVERLAYS_UI,
  navigation: NAVIGATION_UI,
  status: STATUS_UI,
  data: DATA_UI,
};
