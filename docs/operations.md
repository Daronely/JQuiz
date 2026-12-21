# Operations

Build with pnpm build. Copy all contents of apps/web/out including both .htaccess files to a dedicated empty Apache or LiteSpeed document root. Use 0755 for directories and 0644 for web files. Preserve host-specific PHP directives. Enable mod_rewrite, headers and AllowOverride. Require TLS, disable directory listing and disable caching of API responses. Verify /api/v1.php?health, a guest link, the static chunks and that /api/001.sql is forbidden.

The default database is in .jquiz-data one directory above the document root. Use JQUIZ_DATA to override. Never put this path under a publicly served directory. Schema migrations run on first request in numeric order. Set PUBLIC_URL to the HTTPS origin and configure a local mail transport for verification and password recovery. Docker needs a mail relay configured separately. Do a delivery test with your own mailbox.

For unattended timeout finalization run PHP CLI against the deployed api/v1.php once per minute with the same data directory and OS user. Regular API requests also finalize expired attempts. A late save cannot change the server deadline. Run a single application instance. Transactions serialize writes and reports can grow large. Load test a realistic cohort first.

To bootstrap an administrator set ADMIN_EMAIL and a random ADMIN_KEY on the server and send the signup request with matching email and key over HTTPS through a trusted client. Remove the bootstrap values after registration. Teachers cannot promote themselves through the interface.

## Backup and recovery

Use SQLite's online backup API or pause writes and take a consistent snapshot. For example, from a private directory with umask 077 run `sqlite3 /private/path/db.sqlite ".backup 'jquiz.bak'"`. Store encrypted backups separately with an agreed retention period. Check `sqlite3 jquiz.bak 'PRAGMA integrity_check;'` returns ok. For recovery stop writers, keep the current database and journal together in a protected rollback directory, restore the verified backup as db.sqlite with application ownership and 0600 permissions, then restart and verify sign-in, a draft and a sample result. Restore code and schema from compatible releases.
