# Operations

Build with pnpm build. Copy all contents of apps/web/out including .htaccess files at the root and in api/ and releases/ to a dedicated Apache or LiteSpeed document root. Use 0755 for directories and 0644 for web files. Preserve host-specific PHP directives. Enable mod_rewrite, headers and AllowOverride. Require TLS, disable directory listing and disable caching of API responses. Verify /api/v1.php?health, a guest link, the static chunks and that /api/001.sql is forbidden.

Each build creates a new directory under `/releases/` for both clients, styles, fonts and illustrations. Upload this directory before replacing the entry pages and root .htaccess. Keep earlier release directories while exams opened before the update may still request their assets. A visit should load only the HTML and current dynamic data again. The same browser can reuse versioned assets until the next deployment. Ensure proxies respect the no-store policy on the front controller and API. Do not cache HTML at a CDN.

The PHP front controller chooses the compatible bundle for older iOS browsers, Safari before 16.4 and Chromium or Firefox before 111. Both clients use the same React screens and PHP session. Append `?compat=1` to test the compatible client, or `&compat=1` if a link already contains a query. Preserve any fragment. If the main client fails to start the loader will try the compatible client once. Check a normal visit, a forced compatible visit and a direct student URL after updating.

The default database is in .jquiz-data one directory above the document root. Use JQUIZ_DATA to override. Never put this path under a publicly served directory. Schema migrations run on first request in numeric order. Set PUBLIC_URL to the HTTPS origin and configure a local mail transport for verification and password recovery. Docker needs a mail relay configured separately. Do a delivery test with your own mailbox.

For unattended timeout finalization run PHP CLI against the deployed api/v1.php once per minute with the same data directory and OS user. Regular API requests also finalize expired attempts. A late save cannot change the server deadline. Run a single application instance. Transactions serialize writes and reports can grow large. Load test a realistic cohort first.

To bootstrap an administrator set ADMIN_EMAIL and a random ADMIN_KEY on the server and send the signup request with matching email and key over HTTPS through a trusted client. Remove the bootstrap values after registration. Teachers cannot promote themselves through the interface.

## Backup and recovery

Use SQLite's online backup API or pause writes and take a consistent snapshot. For example, from a private directory with umask 077 run `sqlite3 /private/path/db.sqlite ".backup 'jquiz.bak'"`. Store encrypted backups separately with an agreed retention period. Check `sqlite3 jquiz.bak 'PRAGMA integrity_check;'` returns ok. For recovery stop writers, keep the current database and journal together in a protected rollback directory, restore the verified backup as db.sqlite with application ownership and 0600 permissions, then restart and verify sign-in, a draft and a sample result. Restore code and schema from compatible releases.
