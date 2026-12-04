# Launch checklist (James)

Nothing here has been done for you: no repo exists on GitHub, nothing is pushed, enabled or published.

1. **Create the public GitHub repo** `jwcarman/a2ui-chakra` and push the code (CI runs on the push; the Pages workflow triggers on pushes to `main`, so push to that branch name: `git push origin initial-implementation:main`, or run the workflow by hand).
2. **Enable GitHub Pages**: repo Settings > Pages > Source: GitHub Actions. Run the "Gallery" workflow (workflow_dispatch) if it has not deployed.
3. **Confirm the `@jwcarman` npm scope** exists and that you own it (npm user or org).
4. **Configure trusted publishing** on npmjs.com for each of the three packages: `@jwcarman/a2ui-chakra`, `@jwcarman/a2ui-chakra-data`, `@jwcarman/a2ui-chakra-charts`. A package must exist on npm before it can be configured, so publish a placeholder once by hand for each, at version `0.0.0` (or a prerelease such as `0.0.0-placeholder.0` on a non-`latest` dist-tag, e.g. `npm publish --tag placeholder`). Never publish `0.1.0` by hand: it would collide with the release in step 5. Then on npmjs.com open the package > Settings > Trusted Publisher > GitHub Actions and enter: owner `jwcarman`, repository `a2ui-chakra`, workflow `release.yml`, environment blank.
5. **Create the GitHub Release `v0.1.0`** (tag `v0.1.0`, publish it). That triggers `release.yml`, which builds, tests and publishes core, then data, then charts, with provenance.
6. **Verify**: the three packages on npm at 0.1.0 (with provenance badges), and the gallery at <https://jwcarman.github.io/a2ui-chakra/>.
