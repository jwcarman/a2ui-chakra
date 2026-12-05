# Release checklist: 0.4.0 (James)

0.3.0 is on npm for both packages, published by `release.yml` with trusted publishing; the scope and the
trusted-publisher setup need nothing, and the workflow is proven, so no release candidate is needed. This release is
**0.4.0**: conditional tone and Stat trend, Card tone and header actions, instant datetimes with the provider's
`timeZone`, and zod 3 as a dependency. It publishes two packages, in this order (charts peer-depends on the core):
`@jwcarman/a2ui-chakra`, `@jwcarman/a2ui-chakra-charts`.

## How the release fires

`.github/workflows/release.yml` runs when a **GitHub Release is published** (`on: release: types: [published]`). Pushing
a tag alone does nothing, and neither does saving a draft release. Its `verify` job refuses a tag that is not a
version (`v0.4.0`, or `v0.4.0-rc.1` for a pre-release), a tag that does not match the three package.json versions and
`VERSION`, a charts peer range other than `^MAJOR.MINOR.0`, and a CHANGELOG with no `## <version>` heading (a
pre-release may still be under `## Unreleased`). It then builds, typechecks, lints, tests and rehearses the publish. The
`npm` job packs each package once, publishes `packages/core` and then `packages/charts` through OIDC (no npm token,
provenance automatic; a pre-release goes under the `next` dist-tag) and signs both tarballs with a SLSA attestation. The
`assets` job attaches the tarballs and `attestation.sigstore.json` to the GitHub Release. Check one with
`gh attestation verify <tarball> -R jwcarman/a2ui-chakra`.

## Steps

1. **Check the versions.** On `main`, the root, `packages/core`, `packages/charts` and `gallery` package.json files are
   `0.4.0`, `VERSION` in `packages/core/src/index.ts` is `0.4.0`, charts peer-depends on `@jwcarman/a2ui-chakra`
   `^0.4.0`, and the CHANGELOG has a `## 0.4.0` entry. CI is green and SonarCloud shows no open issues on the commit
   you will tag. (The `verify` job checks all of this again and refuses to publish otherwise.)
2. **Check two repository settings** (Settings → Code security): code scanning accepts uploads (CodeQL and Scorecard
   upload to it), and private vulnerability reporting is on (`SECURITY.md` sends reporters there).
3. **Publish the GitHub Release `v0.4.0`**: tag `v0.4.0` on `main`, title `v0.4.0`, notes from the CHANGELOG's 0.4.0
   entry, then **Publish release**. Watch the Release workflow run in the Actions tab.
4. **Verify** both packages are at 0.4.0 with a provenance badge, that `latest` points at 0.4.0, and that the release
   has both tarballs and `attestation.sigstore.json` attached:

   ```bash
   npm view @jwcarman/a2ui-chakra dist-tags
   npm view @jwcarman/a2ui-chakra-charts dist-tags
   ```

5. **Tell roux** that 0.4.0 is on npm, so it can move off main.
