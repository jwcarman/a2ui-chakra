# Release checklist: 0.2.0 (James)

0.1.1 is already on npm for all seven 0.1 packages (`npm view @jwcarman/a2ui-chakra dist-tags` shows `latest: 0.1.1`),
published by `release.yml` with trusted publishing. The scope, the placeholders and the trusted-publisher setup are done,
so this release needs none of them. This release is **0.2.0**.

0.2.0 publishes two packages, in this order (charts peer-depends on the core):

`@jwcarman/a2ui-chakra`, `@jwcarman/a2ui-chakra-charts`

The five 0.1 collection packages are retired. They get no 0.2.0, only an npm deprecation notice (step 4):
`@jwcarman/a2ui-chakra-data`, `@jwcarman/a2ui-chakra-status`, `@jwcarman/a2ui-chakra-content`,
`@jwcarman/a2ui-chakra-forms` and `@jwcarman/a2ui-chakra-navigation`. Their components are in the Chakra catalog of
`@jwcarman/a2ui-chakra` 0.2.0. (There is no `@jwcarman/a2ui-chakra-core` package: the core package is
`@jwcarman/a2ui-chakra`.)

## How the release fires

`.github/workflows/release.yml` runs when a **GitHub Release is published** (`on: release: types: [published]`). Pushing
a tag alone does nothing, and neither does saving a draft release. Its `verify` job refuses a tag that is not a
version (`v0.3.0`, or `v0.3.0-rc.1` for a pre-release), a tag that does not match the three package.json versions and
`VERSION`, a charts peer range other than `^MAJOR.MINOR.0`, and a CHANGELOG with no `## <version>` heading (a
pre-release may still be under `## Unreleased`). It then builds, typechecks, lints, tests and rehearses the publish. The
`npm` job packs each package once, publishes `packages/core` and then `packages/charts` through OIDC (no npm token,
provenance automatic; a pre-release goes under the `next` dist-tag) and signs both tarballs with a SLSA attestation. The
`assets` job attaches the tarballs and `attestation.sigstore.json` to the GitHub Release. Check one with
`gh attestation verify <tarball> -R jwcarman/a2ui-chakra`.

## Steps

1. **Check the versions.** On `main`, the root, `packages/core` and `packages/charts` package.json files are `0.2.0`,
   `VERSION` in `packages/core/src/index.ts` is `0.2.0`, charts peer-depends on `@jwcarman/a2ui-chakra` `^0.2.0`, and
   the CHANGELOG has a `## 0.2.0` entry. CI is green on the commit you will tag.
2. **Publish the GitHub Release `v0.2.0`**: tag `v0.2.0` on that commit of `main`, title `v0.2.0`, notes from the
   CHANGELOG's 0.2.0 entry, then **Publish release**. Watch the Release workflow run in the Actions tab.
3. **Verify** both packages are at 0.2.0 with a provenance badge, and that `latest` points at 0.2.0:

   ```bash
   npm view @jwcarman/a2ui-chakra dist-tags
   npm view @jwcarman/a2ui-chakra-charts dist-tags
   ```

4. **Deprecate the five retired packages** (logged in with `npm login`; each command deprecates every version):

   ```bash
   npm deprecate @jwcarman/a2ui-chakra-data "Retired: its components are in the Chakra catalog of @jwcarman/a2ui-chakra 0.2.0. Install @jwcarman/a2ui-chakra@^0.2.0."
   npm deprecate @jwcarman/a2ui-chakra-status "Retired: its components are in the Chakra catalog of @jwcarman/a2ui-chakra 0.2.0. Install @jwcarman/a2ui-chakra@^0.2.0."
   npm deprecate @jwcarman/a2ui-chakra-content "Retired: its components are in the Chakra catalog of @jwcarman/a2ui-chakra 0.2.0. Install @jwcarman/a2ui-chakra@^0.2.0."
   npm deprecate @jwcarman/a2ui-chakra-forms "Retired: its components are in the Chakra catalog of @jwcarman/a2ui-chakra 0.2.0. Install @jwcarman/a2ui-chakra@^0.2.0."
   npm deprecate @jwcarman/a2ui-chakra-navigation "Retired: its components are in the Chakra catalog of @jwcarman/a2ui-chakra 0.2.0. Install @jwcarman/a2ui-chakra@^0.2.0."
   ```

   Check one: `npm view @jwcarman/a2ui-chakra-data deprecated`.
5. **Optionally deprecate the leftover pre-release versions** of the two live packages, so nobody installs them by
   accident:

   ```bash
   npm deprecate @jwcarman/a2ui-chakra@0.0.0-placeholder.0 "Placeholder; use 0.2.0 or later"
   npm deprecate @jwcarman/a2ui-chakra@0.0.0-stage "Pre-release; use 0.2.0 or later"
   npm deprecate @jwcarman/a2ui-chakra-charts@0.0.0-placeholder.0 "Placeholder; use 0.2.0 or later"
   npm deprecate @jwcarman/a2ui-chakra-charts@0.0.0-stage "Pre-release; use 0.2.0 or later"
   ```

6. **Move a2ui-agent off the local tarballs.** On its `chakra-catalog-0.2` branch, replace the two `file:` tarball
   dependencies with `"@jwcarman/a2ui-chakra": "^0.2.0"` and `"@jwcarman/a2ui-chakra-charts": "^0.2.0"`, run
   `npm install`, and check that the lockfile resolves both from `registry.npmjs.org`.
