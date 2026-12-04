import type {ReactComponentImplementation} from '@a2ui/react';
import type {Family} from '../catalog/index';
import {LAYOUT_UI} from './layout';
import {TEXT_UI} from './text';

export {paletteFor} from './tone';
export {readList} from './lists';
export {ContainerShell, InputShell, useInputValue} from './shells';

/** The React implementation of every component of each family; the component modules add to these lists. */
export const FAMILY_UI: Record<Family, ReactComponentImplementation[]> = {
  layout: LAYOUT_UI,
  text: TEXT_UI,
  inputs: [],
  overlays: [],
  navigation: [],
  status: [],
  data: [],
};
