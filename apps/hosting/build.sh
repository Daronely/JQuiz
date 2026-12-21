#!/bin/sh
set -eu

cp -R apps/hosting/api apps/hosting/.htaccess apps/hosting/index.php apps/web/out/
cp packages/database/*.sql apps/web/out/api/
node apps/hosting/csp.mjs
