# Launch checklist (James)

Steps 1 and 2 are done: the repo is public at https://github.com/jwcarman/a2ui-chakra and the gallery deploys to
<https://jwcarman.github.io/a2ui-chakra/> on every push to `main`. Nothing is on npm yet.

The packages, in release order (charts peer-depends on the core):

`@jwcarman/a2ui-chakra`, `@jwcarman/a2ui-chakra-charts`

The 0.1 collection packages (`@jwcarman/a2ui-chakra-data`, `-status`, `-content`, `-forms`, `-navigation`) are retired
in 0.2: they get no new release, only an npm deprecation notice pointing at `@jwcarman/a2ui-chakra`.

1. ~~Create the public GitHub repo and push.~~ Done.
2. ~~Enable GitHub Pages.~~ Done.
3. **Confirm the `@jwcarman` npm scope** exists and that you own it (npm user or org).
4. **Publish placeholders.** npm only lets you configure trusted publishing on a package that already exists. From the
   repo root, logged in (`npm login`):

   ```bash
   scripts/publish-placeholders.sh --dry-run
   scripts/publish-placeholders.sh
   ```

   It publishes `0.0.0-placeholder.0` on the `placeholder` dist-tag (a package.json and a README, no code) for every
   package not yet on npm, and skips the rest, so it is also the step for any future collection. Never publish `0.1.0`
   by hand: it would collide with the release in step 6.
5. **Configure trusted publishing** for each package on npmjs.com: package > Settings > Trusted Publisher > GitHub
   Actions, with owner `jwcarman`, repository `a2ui-chakra`, workflow `release.yml`, environment blank.
6. **Create the GitHub Release `v0.1.0`** (tag `v0.1.0`, publish it). That triggers `release.yml`, which builds, tests
   and publishes every package in the order above, with provenance, using OIDC (no npm token).
7. **Verify**: every package on npm at 0.1.0 with a provenance badge, and `latest` pointing at 0.1.0 rather than the
   placeholder (`npm view @jwcarman/a2ui-chakra dist-tags`). Optionally deprecate the placeholders:
   `npm deprecate @jwcarman/a2ui-chakra@0.0.0-placeholder.0 "Placeholder; use 0.1.0 or later"` (once per package).
