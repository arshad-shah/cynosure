#!/usr/bin/env bash
# Publishes the version in package.json to npm through trusted publishing (OIDC from GitHub Actions): no token is
# stored anywhere, and npm attaches provenance itself. Then tags the commit `v<version>`, makes the GitHub release
# from that version's changelog entry, and asks the arshad-shah/docs repository to pin this commit, so
# https://docs.arshadshah.com/cynosure/ is rebuilt from the very commit that is on npm.
#
# Changesets runs this after the version pull request is merged, and also on every other push to `main`, so each step
# first checks whether it is already done: a version already on npm is not published again, an existing tag or
# release is left alone. A run that failed half-way is finished by the next one.
#
# The tag and release are made here, not by the Changesets action (`create-github-releases: false` and `push-git-tags: false` in release.yml):
# with the documentation site in the workspace the action expects a tag named `<package>@<version>`, and this
# repository's tags are `v<version>`.
set -euo pipefail
name=$(node -p "require('./package.json').name")
version=$(node -p "require('./package.json').version")
tag="v$version"

published=""
if npm view "$name@$version" version >/dev/null 2>&1; then
  echo "$name@$version is already on npm; nothing to publish."
else
  npm publish --access public --provenance
  published=yes
fi

if git ls-remote --exit-code --tags origin "refs/tags/$tag" >/dev/null 2>&1; then
  echo "Tag $tag already exists."
else
  git tag "$tag"
  git push origin "$tag"
fi

if gh release view "$tag" >/dev/null 2>&1; then
  echo "Release $tag already exists."
else
  # This version's entry in the changelog, without the commit each line came from.
  notes=$(awk -v v="## $version" '$0 == v { on = 1; next } /^## / { on = 0 } on' CHANGELOG.md | sed -E 's/^- [0-9a-f]{7,}: /- /')
  gh release create "$tag" --title "$tag" --notes "$notes" --verify-tag --latest
fi

# The documentation (https://docs.arshadshah.com/cynosure/) is built by arshad-shah/docs from the Cynosure commit
# pinned in its sources.json. Its "Docs sync" workflow moves the pin and opens a pull request there when it receives a
# `docs-sync` repository_dispatch. GITHUB_TOKEN cannot dispatch to another repository, so this needs DOCS_DISPATCH_TOKEN
# (fine-grained, arshad-shah/docs only, Contents read and write). Without it, or if the call fails, the release is
# still good: the pin is moved by hand (`node scripts/pin.mjs cynosure <sha>` in the docs repository).
if [ -n "$published" ]; then
  sha=$(git rev-parse HEAD)
  if [ -z "${DOCS_DISPATCH_TOKEN:-}" ]; then
    echo "::notice::DOCS_DISPATCH_TOKEN is not set; pin $sha in arshad-shah/docs by hand."
  elif GH_TOKEN="$DOCS_DISPATCH_TOKEN" gh api repos/arshad-shah/docs/dispatches -f event_type=docs-sync \
    -F "client_payload[project]=cynosure" -F "client_payload[ref]=$sha" >/dev/null; then
    echo "Asked arshad-shah/docs to pin $sha."
  else
    echo "::warning::Could not ask arshad-shah/docs to pin $sha; pin it by hand."
  fi
fi

# Changesets reads this line to know a version went out.
if [ -n "$published" ]; then echo "New tag: $name@$version"; fi
