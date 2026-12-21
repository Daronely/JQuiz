<?php
if (str_starts_with($_SERVER["REQUEST_URI"], "/e/")) {
    readfile($_SERVER["DOCUMENT_ROOT"] . "/index.html");
    exit();
}
if (str_ends_with($_SERVER["REQUEST_URI"], ".sql")) {
    http_response_code(403);
    exit();
}
return false;
