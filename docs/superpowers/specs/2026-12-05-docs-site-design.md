# Docs site — design

Date: 2026-12-05
Status: approved by James

## Why

The gallery is a2ui-chakra's only browsable documentation, and the README is long and hard to navigate.
James's other libraries each have a docs site. a2ui-chakra should have one that looks and deploys like theirs.

## Goals

- An MkDocs Material site, built and deployed the same way as a2ui-schema-form, the closest sibling (also a
  TypeScript library with a Vite demo).
- Pages:
  - Home
  - Getting Started
  - Providers & Settings (theming and icons included)
  - Components: one page each for Layout, Text, Inputs, Overlays, Navigation, Status, Data and Charts
  - Formats
  - Forms & Validation
  - Extending the Catalog
  - Changelog
- Live examples come from the existing gallery, which moves to `/a2ui-chakra/gallery/`. Pages deep-link into it
  through its hash routes (`gallery/#/Button`).
- `/llms.txt` and `/llms-full.txt` through the llmstxt plugin, as in the sibling repos.
- The README shrinks to a five-minute getting started plus the usual open-source sections (install, links to the
  site and gallery, development, license and credits).

## Non-goals and anti-goals

- No second copy of the gallery's samples, and no gallery frames embedded in pages.
- No hand-copied changelog: the page includes `CHANGELOG.md` so the two can't drift.
- No generator other than MkDocs Material. a2ui-chakra must not look different from James's other libraries.

## Approaches considered

1. **MkDocs Material, copied from a2ui-schema-form.** Chosen. It matches every sibling and keeps one workflow
   shape; the gallery is copied into `site/gallery/`.
2. VitePress or Starlight. These could render live React in pages, but would break consistency, and the gallery
   already does the live part.
3. MkDocs with the gallery embedded in frames. Every frame loads the whole Chakra and Recharts bundle, which is
   heavy for no gain over a link.

## Decisions

- **Branch:** `docs-site`, in the worktree `../a2ui-chakra-docs` off `main`. Another session has uncommitted
  work in the main checkout.
- **Layout:**
  - Copied from a2ui-schema-form: `mkdocs.yml`, `docs/requirements.in` and `docs/requirements.txt` (hash-pinned),
    `docs/stylesheets/jwcarman.css`, and `docs/assets/favicon.svg`.
  - A project stylesheet, `docs/stylesheets/a2ui-chakra.css`, if one is needed.
- **Existing internal docs** (`docs/design.md`, `docs/plan.md`, `docs/collections-design.md`,
  `docs/notes-a2ui-0.17.md`, `docs/LAUNCH-CHECKLIST.md` and `docs/superpowers/`) stay where they are. They are
  left out of the site with `exclude_docs`, and the workflow ignores changes to them.
- **Content sources:**
  - `README.md`, `packages/core/README.md`, `packages/charts/README.md` and `CHANGELOG.md`.
  - The component descriptions in `packages/core/src/catalog/chakra/*.ts`.
  - Each component page lists its components with their properties, and links each one to its gallery route.
- **Deploy:**
  - A new `.github/workflows/docs.yml` copies a2ui-schema-form's shape and action pins:
    1. `mkdocs build --strict`
    2. `npm ci`
    3. Build the core and charts packages.
    4. Build the gallery.
    5. Copy `gallery/dist` into `site/gallery`.
    6. Upload and deploy.
  - `.github/workflows/pages.yml` is deleted.
  - The gallery's Vite `base` becomes `/a2ui-chakra/gallery/`.
  - The workflow triggers on pushes to `main` that touch the docs, the packages, the gallery, `CHANGELOG.md`,
    `mkdocs.yml` or the workflow, and on `workflow_dispatch`.
- **Money, phone, email and URL** are on the unmerged `money-phone-email-url` branch. The Formats page covers what
  is on `main`; that branch's README section is folded in after it merges.

## Left to the builder

- Wording, and how a component page is ordered.
- Whether a component's properties appear as a table or as a list.
- The site description and llmstxt sections.
- Small CSS touches.
