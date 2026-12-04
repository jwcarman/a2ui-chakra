import {Fragment, type ReactNode} from 'react';

// A child reference is an id, or {id, basePath} for the items of a templated list.
export type Kid = string | {id: string; basePath?: string};
export type Build = (id: string, basePath?: string) => ReactNode;

/** Renders one child reference, or nothing when there is none. */
export function one(c: Kid | undefined, build: Build): ReactNode {
  if (c == null) return null;
  return typeof c === 'string' ? build(c) : build(c.id, c.basePath);
}

/** Renders a list of child references; anything that is not a list renders nothing. */
export const many = (list: unknown, build: Build) =>
  (Array.isArray(list) ? (list as Kid[]) : []).map(c => (
    <Fragment key={typeof c === 'string' ? c : `${c.basePath ?? ''}/${c.id}`}>{one(c, build)}</Fragment>
  ));
