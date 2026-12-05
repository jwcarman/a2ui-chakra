import {createContext, useContext, useMemo} from 'react';
import {useA2uiSurface} from '@a2ui/react';
import type {NodeViewProps, ReactComponentImplementation} from '@a2ui/react';
import {DataContext, WritableBinding, peekValue} from '@a2ui/web_core';
import type {ComponentNode} from '@a2ui/web_core';

// A component's own node, for the hooks its view calls: its component id, its data scope and its resolved props. The
// view props' `context` is deprecated in @a2ui/react, so every catalog implementation is wrapped once to put its node
// here, and the hooks read it from here instead.

const NodeContext = createContext<ComponentNode | undefined>(undefined);

/** The node of the component being rendered; undefined outside a catalog surface (a view rendered on its own). */
export function useComponentNode(): ComponentNode | undefined {
  return useContext(NodeContext);
}

/** `impl` with its node available to `useComponentNode` in its view and everything it renders. */
export function withNode(impl: ReactComponentImplementation): ReactComponentImplementation {
  const BaseView = impl.view;
  if (!BaseView)
    throw new Error(`${impl.name} has no node view: build it with createComponentImplementation from @a2ui/react`);
  const View = (props: NodeViewProps) => (
    <NodeContext.Provider value={props.node}>
      <BaseView {...props} />
    </NodeContext.Provider>
  );
  View.displayName = `${impl.name}.node`;
  return {...impl, view: View};
}

/** A data context at the node's scope: paths resolve against its row, and its row index is the scope's last segment. */
export function useNodeDataContext(): DataContext | undefined {
  const node = useComponentNode();
  const surface = useA2uiSurface();
  const dataPath = node?.dataPath;
  return useMemo(
    () => (surface && dataPath !== undefined ? new DataContext(surface, dataPath) : undefined),
    [surface, dataPath],
  );
}

/** The absolute data-model path the component's `prop` (`value` by default) is bound to; undefined for a literal or outside a surface. */
export function useBoundPath(prop = 'value'): string | undefined {
  const node = useComponentNode();
  const data = useNodeDataContext();
  const binding = node ? (peekValue(node.props) as Record<string, unknown>)[prop] : undefined;
  return binding instanceof WritableBinding && data ? data.resolvePath(binding.path) : undefined;
}
