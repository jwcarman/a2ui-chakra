import {useSignalValue} from '@a2ui/react';
import type {NodeViewProps, ReactComponentImplementation} from '@a2ui/react';
import {ResolvedBinding} from '@a2ui/web_core';
import type {ComponentNode} from '@a2ui/web_core';

// Every catalog component takes `visible`. It is applied here, once, around each implementation's node view, so a
// component's own view never sees it and an extension gets it without doing anything.

/** True when a node's resolved `visible` is false. Left out, it shows; bound to a path that holds nothing, it resolves to false and hides. */
export function isHidden(resolved: Record<string, unknown> | undefined): boolean {
  const raw = resolved?.visible;
  const value = raw instanceof ResolvedBinding ? (raw.value as unknown) : raw;
  return value === false;
}

/** True while `node`'s `visible` resolves to false; follows the data as it changes. */
export function useHidden(node: ComponentNode): boolean {
  return isHidden(useSignalValue(node.props) as Record<string, unknown> | undefined);
}

/** `impl` with `visible` applied: while it is false the component renders nothing, children included. */
export function withVisible(impl: ReactComponentImplementation): ReactComponentImplementation {
  const BaseView = impl.view;
  if (!BaseView) throw new Error(`${impl.name} has no node view, so its "visible" cannot be applied`);
  const View = (props: NodeViewProps) => (useHidden(props.node) ? null : <BaseView {...props} />);
  View.displayName = `${impl.name}.visible`;
  return {...impl, view: View};
}
