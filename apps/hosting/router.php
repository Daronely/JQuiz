<?php
$path = parse_url($_SERVER["REQUEST_URI"], PHP_URL_PATH);
if (
    in_array($path, ["/", "/index.html"], true) ||
    str_starts_with($path, "/e/")
) {
    require $_SERVER["DOCUMENT_ROOT"] . "/index.php";
    exit();
}
if (str_ends_with($path, ".sql")) {
    http_response_code(403);
    exit();
}
if (
    preg_match(
        "~^/releases/[a-f0-9]{16}/(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_.-]+$~D",
        $path,
    ) &&
    is_file($_SERVER["DOCUMENT_ROOT"] . $path)
) {
    // Match the hosting cache policy in local browser tests.
    $types = [
        "js" => "text/javascript",
        "css" => "text/css",
        "woff2" => "font/woff2",
        "webp" => "image/webp",
    ];
    $ext = pathinfo($path, PATHINFO_EXTENSION);
    if (isset($types[$ext])) {
        header("Content-Type: " . $types[$ext]);
        header("Cache-Control: public, max-age=31536000, immutable");
        readfile($_SERVER["DOCUMENT_ROOT"] . $path);
        exit();
    }
}
return false;
