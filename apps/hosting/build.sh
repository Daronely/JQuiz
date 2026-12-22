#!/bin/sh
set -eu

# One namespace for this release. Nothing about the URL changes on a page visit.
export NEXT_PUBLIC_JQUIZ_ROOT="/releases/$(node -p "require('node:crypto').randomBytes(8).toString('hex')")"
next build apps/web --webpack
cp -R apps/hosting/api apps/hosting/.htaccess apps/hosting/index.php apps/web/out/
cp packages/database/*.sql apps/web/out/api/
node apps/hosting/release.mjs
node apps/hosting/csp.mjs
