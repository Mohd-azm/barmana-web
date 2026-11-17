#!/usr/bin/env bash
set -euo pipefail

if [[ "$(uname -s)" != Linux ]]; then
  printf '%s\n' 'Build the deployment artifact natively on Linux.' >&2
  exit 1
fi
if [[ "$(id -u)" == 0 ]]; then
  printf '%s\n' 'Build as the dedicated application/deployment user, not root.' >&2
  exit 1
fi
node -e 'if (require("./package.json").name !== "barmana-web") process.exit(1)'
export NEXT_TELEMETRY_DISABLED=1
export SITE_URL="${SITE_URL:-https://bog.co.ir}"
npm ci --no-audit
npm run test:unit
npm run lint
npm run typecheck
npm run build
npm run cms:bundle
npm run package:runtime
node -e 'if (!require("./.next/standalone/release-manifest.json").linuxArtifact) process.exit(1)'
mkdir -p .cache/deploy
artifact=".cache/deploy/barmana-linux-$(node -p 'process.arch').tar.gz"
tar -czf "$artifact" -C .next/standalone .
sha256sum "$artifact"
printf 'Linux runtime artifact: %s\n' "$artifact"
