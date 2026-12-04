# Alert and Grid Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A neutral `Alert` in the `status` collection and an opt-in `Grid` (core's `layout` collection).

**Architecture:** Alert follows the status package's pattern (zod API, Chakra implementation, samples, tests). Grid's
API lives in core's React-free `src/catalog/layout.ts`, its implementation in `src/layout.tsx`, and both are exported
as a collection (`layout`, `layoutUi`) that apps opt into.

**Tech Stack:** TypeScript, zod 3, @a2ui/react 0.17, Chakra UI v3, vitest.

**Spec:** `docs/superpowers/specs/2026-12-04-alert-and-grid-design.md`

## Global Constraints

- No warning suppression, no star imports, no `@ts-ignore`.
- Model-facing text has no analytics wording.
- `src/catalog/**` stays React-free; it may import siblings inside `src/catalog`, never `../`.
- Core's `samples/*.json` stays one file per basic component; Grid samples go in `packages/core/samples/layout/`.

## Review Focus

- Grid inside a narrow container drops to one column (container-sized template, not breakpoints).
- Grid with fewer children than columns keeps tile width (`auto-fill`).
- Grid with a templated `children` list renders every item.
- Alert with an unknown tone renders as info; missing title renders without throwing.
- An app that does not opt into `layout` gets exactly the 18 basic components, as before.

---

### Task 1: Alert

**Files:** `packages/status/src/catalog/apis.ts`, `src/catalog/index.ts`, `src/alert.tsx`, `src/index.ts`,
`samples/Alert.json`, `test/render.test.tsx`; `packages/data/src/catalog/apis.ts` (Insight describe only).

- [ ] Test: Alert shows title and text; an unknown tone looks like `info`; `good` and `bad` differ.
- [ ] `AlertApi` `{title, text?, tone?: info|good|warning|bad}`; add to `status.apis` and instructions.
- [ ] `ChakraAlert` (subtle Chakra Alert, `role="status"`); add to `statusUi`.
- [ ] Two samples (success after an action; warning before an irreversible one).
- [ ] Reword Insight's title describe to "a finding about the data shown".
- [ ] `npm test -w packages/status -w packages/data` passes.

### Task 2: Grid

**Files:** `packages/core/src/catalog/layout.ts`, `src/catalog/index.ts`, `src/layout.tsx`, `src/index.ts`,
`samples/layout/Grid.json`, `test/layout.test.tsx`, `test/define.test.ts` (relative-import rule).

- [ ] Test: Grid renders every child; its template contains `repeat(auto-fill` and the column count; `columns`
      defaults to 2; `layout` imports React-free; a catalog without `layout` still has 18 components.
- [ ] `GridApi` `{children: C.ChildList, columns?: 2|3|4}`; `layout: Collection` with instructions.
- [ ] `ChakraGrid`; `layoutUi: CollectionUi`.
- [ ] Samples: Cards in 3 columns; 2 children in a 4-column grid.
- [ ] `npm test -w packages/core` passes.

### Task 3: Wiring and docs

- [ ] Gallery: `layout`/`layoutUi` in its catalog; a Layout group reading `packages/core/samples/layout/`;
      non-basic sample ids remapped to the gallery catalog.
- [ ] `docs/design.md` and `docs/collections-design.md`: basic catalog is a starting point, not a contract.
- [ ] READMEs (core: layout collection; status: Alert), root README collection list, CHANGELOG `Unreleased`.
- [ ] `npm run build && npm run typecheck && npm run lint && npm test` pass; gallery pages render with no console
      errors.
