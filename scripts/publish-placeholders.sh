#!/usr/bin/env bash
# Publishes an empty placeholder for every package that is not on npm yet, so its Trusted Publisher can be set up
# (npm only lets you configure trusted publishing on a package that already exists).
#
# Run it by hand, logged in to npm (`npm login`), from the repository root:
#   scripts/publish-placeholders.sh --dry-run   # show what would be published
#   scripts/publish-placeholders.sh             # publish
#
# Each placeholder is 0.0.0-placeholder.0 on the `placeholder` dist-tag: a package.json and a README, no code. It
# never collides with a real release, which comes from release.yml. Packages already on npm are skipped, so it is
# safe to run again after adding a collection.
set -euo pipefail

DRY_RUN=""
if [[ "${1:-}" == "--dry-run" ]]; then DRY_RUN="--dry-run"; fi

VERSION="0.0.0-placeholder.0"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

for manifest in "$ROOT"/packages/*/package.json; do
  name="$(node -p "require('$manifest').name")"
  if npm view "$name" version >/dev/null 2>&1; then
    echo "skip   $name (already on npm)"
    continue
  fi
  dir="$WORK/${name//\//_}"
  mkdir -p "$dir"
  node -e '
    const [manifest, out, version] = process.argv.slice(1);
    const src = require(manifest);
    const pkg = {
      name: src.name,
      version,
      description: "Placeholder so trusted publishing can be configured. Install 0.1.0 or later.",
      license: src.license,
      repository: src.repository,
      homepage: src.homepage,
      publishConfig: {access: "public"},
    };
    require("fs").writeFileSync(out + "/package.json", JSON.stringify(pkg, null, 2) + "\n");
    require("fs").writeFileSync(out + "/README.md", "# " + src.name + "\n\nPlaceholder release. See " + src.homepage + "\n");
  ' "$manifest" "$dir" "$VERSION"
  echo "publish $name@$VERSION"
  (cd "$dir" && npm publish --access public --tag placeholder $DRY_RUN)
done

if [[ -z "$DRY_RUN" ]]; then
  cat <<'EOF'

Next, for each package on npmjs.com: Settings > Trusted Publisher > GitHub Actions, with
owner jwcarman, repository a2ui-chakra, workflow release.yml, environment left blank.
EOF
fi
