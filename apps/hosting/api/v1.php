<?php
declare(strict_types=1);
ini_set("display_errors", "0");
umask(0077);
$local = in_array(
    $_SERVER["HTTP_HOST"] ?? "",
    ["localhost:3000", "127.0.0.1:3000", "127.0.0.1:3010"],
    true,
);
header("Content-Type: application/json; charset=utf-8");
header("Cache-Control: no-store");
header("X-Content-Type-Options: nosniff");
function encode($x)
{
    return json_encode($x, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
}
function fail($code = "invalid", $status = 422)
{
    http_response_code($status);
    exit(encode(["error" => $code]));
}
function check($ok, $code = "invalid", $status = 422)
{
    if (!$ok) {
        fail($code, $status);
    }
}
function query($s, ...$p)
{
    global $db;
    $q = $db->prepare($s);
    $q->execute($p);
    return $q;
}
function one($s, ...$p)
{
    return query($s, ...$p)->fetch() ?: null;
}
function token()
{
    return bin2hex(random_bytes(18));
}
function dec($s)
{
    return json_decode($s, true, 32, JSON_THROW_ON_ERROR);
}
function audit($act, $target, $detail = [])
{
    query(
        "INSERT INTO audit VALUES(?,?,?,?,?,?)",
        token(),
        $_SESSION["user"] ?? null,
        $act,
        $target,
        encode($detail),
        time(),
    );
}
function done($data = [])
{
    global $db;
    $db->exec("COMMIT");
    exit(encode(["data" => $data, "now" => time()]));
}
set_exception_handler(function (Throwable $e) {
    error_log("JQuiz " . get_class($e) . " line " . $e->getLine());
    fail("server", 500);
});
$path = getenv("JQUIZ_DATA") ?: dirname(__DIR__, 2) . "/.jquiz-data";
if (!is_dir($path)) {
    mkdir($path, 0700, true);
}
$db = new PDO("sqlite:$path/db.sqlite", null, null, [
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
]);
$db->exec("PRAGMA foreign_keys=ON;PRAGMA busy_timeout=6500;");
if (!$db->query("PRAGMA user_version")->fetchColumn()) {
    $db->exec(
        file_get_contents(__DIR__ . "/001.sql") . "PRAGMA user_version=1;",
    );
}
if ((int) $db->query("PRAGMA user_version")->fetchColumn() < 2) {
    $db->exec(
        file_get_contents(__DIR__ . "/002.sql") . "PRAGMA user_version=2;",
    );
}
if ((int) $db->query("PRAGMA user_version")->fetchColumn() < 3) {
    $db->exec(
        file_get_contents(__DIR__ . "/003.sql") . "PRAGMA user_version=3;",
    );
}
require __DIR__ . "/engine.php";
require __DIR__ . "/sequence.php";
if (PHP_SAPI === "cli") {
    $db->exec("BEGIN IMMEDIATE");
    expire();
    pruneAttempts();
    done();
}
if ($_SERVER["REQUEST_METHOD"] === "GET" && isset($_GET["health"])) {
    echo '{"ok":true}';
    exit();
}
check(
    $_SERVER["REQUEST_METHOD"] === "POST" &&
        ($_SERVER["HTTP_X_JQUIZ"] ?? "") === "1" &&
        (!isset($_SERVER["HTTP_ORIGIN"]) ||
            $_SERVER["HTTP_ORIGIN"] ===
                ($local ? "http://" : "https://") . $_SERVER["HTTP_HOST"]),
    "origin",
    403,
);
check(($_SERVER["CONTENT_LENGTH"] ?? 0) < 800000);
$b = json_decode(file_get_contents("php://input"), true, 32);
check(is_array($b) && is_string($b["op"] ?? null));
$op = $b["op"];
// A concurrent guest profile check must never overwrite the new exam session cookie.
if ($op === "me" && empty($_COOKIE["jqsession"])) {
    exit(encode(["data" => null, "now" => time()]));
}
session_name("jqsession");
ini_set("session.use_strict_mode", "1");
ini_set("session.gc_maxlifetime", "86400");
session_set_cookie_params([
    "secure" => !$local,
    "httponly" => true,
    "samesite" => "Lax",
    "path" => "/",
]);
session_start();
if (($_SESSION["since"] ?? time()) < time() - 86400) {
    $_SESSION = [];
    session_regenerate_id(true);
}
$_SESSION["since"] ??= time();
$now = time();
$id = $b["id"] ?? "";
check(is_string($id));
if (
    in_array($op, [
        "login",
        "signup",
        "join",
        "reset",
        "recover",
        "verifyMail",
        "otpStart",
        "otpToggle",
        "account",
        "removeAccount",
        "access",
    ])
) {
    $bucket = hash("sha256", $_SERVER["REMOTE_ADDR"] . $op . floor($now / 600));
    query("DELETE FROM limits WHERE expires<?", $now);
    query(
        "INSERT INTO limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1",
        $bucket,
        $now + 600,
    );
    check(
        one("SELECT hits FROM limits WHERE bucket=?", $bucket)["hits"] <=
            ($op === "access" || $op === "join" ? 500 : 30),
        "slow",
        429,
    );
}
$db->exec("BEGIN IMMEDIATE");
expire();
$uid = $_SESSION["user"] ?? "";
$user = one(
    "SELECT u.id,name,email,role,verified,otp IS NOT NULL hasOtp FROM users u LEFT JOIN security s ON u.id=s.uid WHERE u.id=? AND blocked=0 AND COALESCE(s.epoch,0)=CAST(? AS INTEGER)",
    $uid,
    (int) ($_SESSION["epoch"] ?? 0),
);
if (!$user && $uid) {
    unset($_SESSION["user"]);
    $uid = "";
}
require __DIR__ . "/security.php";
if ($op === "me") {
    done($user);
}
if ($op === "logout") {
    $_SESSION = [];
    session_regenerate_id(true);
    done();
}
if (in_array($op, ["login", "signup"])) {
    $email = strtolower(trim($b["email"] ?? ""));
    $pass = $b["password"] ?? "";
    check(
        filter_var($email, FILTER_VALIDATE_EMAIL) &&
            is_string($pass) &&
            strlen($pass) <= 256,
    );
    $u = one("SELECT * FROM users WHERE email=?", $email);
    if ($op === "signup") {
        check(
            !one(
                "SELECT key FROM settings WHERE key='pauseSignup' AND value='1'",
            ),
            "disabled",
            403,
        );
        check(!$u, "taken");
        check(
            strlen($pass) >= 10 &&
                trim($b["name"]) !== "" &&
                strlen($b["name"]) <= 150,
        );
        $uid = token();
        $role =
            $email === getenv("ADMIN_EMAIL") &&
            getenv("ADMIN_KEY") &&
            hash_equals(getenv("ADMIN_KEY"), $b["key"] ?? "")
                ? "admin"
                : ($b["student"] ?? false
                    ? "student"
                    : "teacher");
        query(
            "INSERT INTO users VALUES(?,?,?,?,?,0,?)",
            $uid,
            $email,
            password_hash($pass, PASSWORD_ARGON2ID),
            trim($b["name"]),
            $role,
            $now,
        );
    } else {
        check(
            $u && !$u["blocked"] && password_verify($pass, $u["hash"]),
            "credentials",
            401,
        );
        $uid = $u["id"];
    }
    signIn($uid, $b["otp"] ?? "");
    audit($op, $uid);
    done(profile($uid));
}
if (
    in_array($op, [
        "access",
        "join",
        "pulse",
        "save",
        "event",
        "submit",
        "upload",
    ])
) {
    require __DIR__ . "/student.php";
}
check($user, "login", 401);
if ($op === "account") {
    check(strlen($b["password"]) <= 256);
    check(
        password_verify(
            $b["old"],
            one("SELECT hash FROM users WHERE id=?", $uid)["hash"],
        ) && strlen($b["password"]) >= 10,
        "credentials",
    );
    query(
        "UPDATE users SET hash=? WHERE id=?",
        password_hash($b["password"], PASSWORD_ARGON2ID),
        $uid,
    );
    revokeOthers($uid);
    audit($op, $uid);
    done();
}
if ($user["role"] === "admin") {
    if ($op === "registration") {
        query(
            "INSERT OR REPLACE INTO settings VALUES('pauseSignup',?)",
            $b["pause"] ?? false ? "1" : "0",
        );
        audit("registration", $uid, ["paused" => $b["pause"] ?? false]);
        done();
    }
    if ($op === "admin") {
        done([
            "paused" => !!one(
                "SELECT key FROM settings WHERE key='pauseSignup' AND value='1'",
            ),
            "active" => one(
                "SELECT count(*) n FROM attempts WHERE state='active'",
            )["n"],
            "storage" => round(filesize($path . "/db.sqlite") / 1048576, 2),
            "mail" => function_exists("mail"),
            "users" => query(
                "SELECT id,name,email,role,blocked FROM users LIMIT 500",
            )->fetchAll(),
            "logs" => query(
                "SELECT * FROM audit ORDER BY stamp DESC LIMIT 100",
            )->fetchAll(),
            "exams" => one("SELECT COUNT(*) n FROM exams")["n"],
        ]);
    }
    if ($op === "block") {
        query(
            "UPDATE security SET epoch=epoch+1 WHERE uid IN (SELECT id FROM users WHERE id=? AND role!='admin')",
            $id,
        );
        query(
            "UPDATE users SET blocked=1-blocked WHERE id=? AND role!='admin'",
            $id,
        );
        audit($op, $id);
        done();
    }
}
check($user["role"] !== "student", "denied", 403);
require __DIR__ . "/teacher.php";
