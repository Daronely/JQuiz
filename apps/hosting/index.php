<?php
// Serve one application at the same URL. Keep invitation, exam and recovery links intact.
declare(strict_types=1);
function needsCompatibleClient(string $ua): bool
{
    // All browsers on iOS 15 use WebKit, even when the browser brand is different.
    if (
        preg_match("/(?:iPhone|iPad|iPod).*?OS (\d+)[._](\d+)/i", $ua, $v) ||
        preg_match("~Version/(\d+)\.(\d+).*Safari/~i", $ua, $v)
    ) {
        return (int) $v[1] < 16 || ((int) $v[1] === 16 && (int) $v[2] < 4);
    }
    if (preg_match("~(?:Chrome|Chromium|Firefox)/(\d+)~i", $ua, $v)) {
        return (int) $v[1] < 111;
    }
    return false;
}
$compat =
    ($_GET["compat"] ?? "") === "1" ||
    needsCompatibleClient($_SERVER["HTTP_USER_AGENT"] ?? "");
header("Content-Type: text/html; charset=utf-8");
header("Cache-Control: no-store, max-age=0, must-revalidate");
header("Vary: User-Agent", false);
readfile(__DIR__ . ($compat ? "/compatible.html" : "/index.html"));
