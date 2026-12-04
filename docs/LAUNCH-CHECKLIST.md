# Launch checklist (James)

Nothing here has been done for you: no repo exists on GitHub, nothing is pushed, enabled or published.

1. **Create the public GitHub repo** `jwcarman/a2ui-chakra` and push the code (CI runs on the push; the Pages workflow triggers on pushes to `main`, so push that branch name or run it by hand).
2. **Enable GitHub Pages**: repo Settings > Pages > Source: GitHub Actions. Run the "Gallery" workflow (workflow_dispatch) if it has not deployed.
3. **Confirm the `@jwcarman` npm scope** exists and that you own it (npm user or org).
4. **Configure trusted publishing** on npmjs.com for each of the three packages: `@jwcarman/a2ui-chakra`, `@jwcarman/a2ui-chakra-data`, `@jwcarman/a2ui-chakra-charts`. For each: repository `jwcarman/a2ui-chakra`, workflow `release.yml`. A package must exist on npm before it can be configured; if npm requires that, publish a placeholder once by hand, then configure trusted publishing.
5. **Create the GitHub Release `v0.1.0`** (tag `v0.1.0`, publish it). That triggers `release.yml`, which builds, tests and publishes core, then data, then charts, with provenance.
6. **Verify**: the three packages on npm at 0.1.0 (with provenance badges), and the gallery at <https://jwcarman.github.io/a2ui-chakra/>.
