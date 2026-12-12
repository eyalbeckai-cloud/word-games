#!/usr/bin/env bash
# Builds both games as unsigned Android App Bundles (.aab).
# Runs on GitHub Actions (see .github/workflows/build.yml). Output goes to the
# "builds" branch; the bundles are signed with the upload key outside GitHub.
set -euo pipefail
ROOT=$(pwd)
VCODE=${VERSION_CODE:-${GITHUB_RUN_NUMBER:-1}}
mkdir -p out
for APP in cascade wheel; do
  echo "::group::$APP"
  cd "$ROOT/apps/$APP"
  npm ci --no-audit --no-fund
  rm -rf android
  npx cap add android
  python3 "$ROOT/tools/patch_android.py" . "$VCODE"
  npx cap sync android
  cd android
  chmod +x gradlew
  ./gradlew --no-daemon -q bundleRelease
  ID=$(python3 -c "import json;print(json.load(open('../capacitor.config.json'))['appId'])")
  cp app/build/outputs/bundle/release/app-release.aab "$ROOT/out/$ID-$VCODE-unsigned.aab"
  echo "::endgroup::"
done
ls -la "$ROOT/out"

# publish to the "builds" branch (keeps only the latest build)
cd "$ROOT/out"
git init -q -b builds
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
echo "versionCode $VCODE built from $(cd "$ROOT" && git rev-parse --short HEAD)" > BUILD.txt
git add -A && git commit -qm "Build $VCODE"
git push -f "https://x-access-token:${GITHUB_TOKEN}@github.com/${GITHUB_REPOSITORY}.git" builds
