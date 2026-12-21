<?php
if (!isset($db)) {
    exit();
}
function base32secret()
{
    $alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    $secret = "";
    for ($i = 0; $i < 32; $i++) {
        $secret .= $alphabet[random_int(0, 31)];
    }
    return $secret;
}
function otpCheck($secret, $code, $last)
{
    $bits = "";
    foreach (str_split($secret) as $char) {
        $bits .= sprintf(
            "%05b",
            strpos("ABCDEFGHIJKLMNOPQRSTUVWXYZ234567", $char),
        );
    }
    $key = implode(
        "",
        array_map("chr", array_map("bindec", str_split($bits, 8))),
    );
    $tick = intdiv(time(), 30);
    for ($i = $tick - 1; $i <= $tick + 1; $i++) {
        if ($i <= $last) {
            continue;
        }
        $hash = hash_hmac("sha1", pack("N2", 0, $i), $key, true);
        $offset = ord($hash[19]) & 15;
        $v = unpack("N", substr($hash, $offset, 4))[1] & 0x7fffffff;
        if (hash_equals(sprintf("%06d", $v % 1000000), $code)) {
            return $i;
        }
    }
    fail("otp", 401);
}
function profile($uid)
{
    return one(
        "SELECT u.id,name,email,role,verified,otp IS NOT NULL hasOtp FROM users u LEFT JOIN security s ON u.id=s.uid WHERE u.id=? AND blocked=0",
        $uid,
    );
}
function signIn($id, $code)
{
    query("INSERT OR IGNORE INTO security(uid) VALUES(?)", $id);
    $sec = one("SELECT * FROM security WHERE uid=?", $id);
    if ($sec["otp"]) {
        $tick = otpCheck($sec["otp"], $code, $sec["last_tick"]);
        query("UPDATE security SET last_tick=? WHERE uid=?", $tick, $id);
    }
    session_regenerate_id(true);
    $_SESSION["user"] = $id;
    $_SESSION["epoch"] = $sec["epoch"];
    $_SESSION["since"] = time();
}
function revokeOthers($id)
{
    query("UPDATE security SET epoch=epoch+1 WHERE uid=?", $id);
    $_SESSION["epoch"] = one("SELECT epoch FROM security WHERE uid=?", $id)[
        "epoch"
    ];
    session_regenerate_id(true);
}
if ($op === "recover" || $op === "verifyMail") {
    if ($op === "verifyMail") {
        check($user, "login", 401);
    }
    $u =
        $op === "verifyMail"
            ? $user
            : one(
                "SELECT * FROM users WHERE email=? AND blocked=0",
                strtolower(trim($b["email"] ?? "")),
            );
    if ($u && filter_var($u["email"], FILTER_VALIDATE_EMAIL)) {
        $code = token();
        query(
            "DELETE FROM recovery WHERE expires<? OR (uid=? AND purpose=?)",
            $now,
            $u["id"],
            $op,
        );
        query(
            "INSERT INTO recovery VALUES(?,?,?,?)",
            hash("sha256", $code),
            $u["id"],
            $op,
            $now + 900,
        );
        $url =
            (getenv("PUBLIC_URL") ?: "https://quiz.jx3.ir") .
            "/#" .
            $op .
            "=" .
            $code;
        if (function_exists("mail")) {
            mail(
                $u["email"],
                "JQuiz account confirmation",
                "Open this link within 15 minutes:\n" .
                    $url .
                    "\nIf unexpected, ignore this email.",
            );
        }
    }
    done();
}
if ($op === "reset" || $op === "verify") {
    $key = hash("sha256", $b["code"] ?? "");
    $row = one(
        "SELECT uid FROM recovery WHERE code=? AND expires>? AND purpose=?",
        $key,
        $now,
        $op === "reset" ? "recover" : "verifyMail",
    );
    check($row, "gone", 404);
    $target = $row["uid"];
    query("INSERT OR IGNORE INTO security(uid) VALUES(?)", $target);
    if ($op === "reset") {
        check(strlen($b["password"]) >= 10 && strlen($b["password"]) <= 256);
        query(
            "UPDATE users SET hash=? WHERE id=?",
            password_hash($b["password"], PASSWORD_ARGON2ID),
            $target,
        );
        query("UPDATE security SET epoch=epoch+1 WHERE uid=?", $target);
        $_SESSION = [];
        session_regenerate_id(true);
    } else {
        query("UPDATE security SET verified=1 WHERE uid=?", $target);
    }
    query("DELETE FROM recovery WHERE code=?", $key);
    audit($op, $target);
    done();
}
if (in_array($op, ["otpStart", "otpToggle", "revoke", "removeAccount"])) {
    check($user, "login", 401);
    if ($op === "revoke") {
        revokeOthers($uid);
        audit($op, $uid);
        done();
    }
    check(
        password_verify(
            $b["old"] ?? "",
            one("SELECT hash FROM users WHERE id=?", $uid)["hash"],
        ),
        "credentials",
        401,
    );
    if ($op === "removeAccount") {
        check(!one("SELECT id FROM exams WHERE owner=?", $uid), "invalid");
        query("DELETE FROM users WHERE id=?", $uid);
        $_SESSION = [];
        session_regenerate_id(true);
        done();
    }
    if ($op === "otpStart") {
        check(!$user["hasOtp"]);
        $_SESSION["setup"] = base32secret();
        done($_SESSION["setup"]);
    }
    $current = one("SELECT otp,last_tick FROM security WHERE uid=?", $uid);
    $secret = $current["otp"] ?: $_SESSION["setup"] ?? "";
    check($secret);
    $tick = otpCheck($secret, $b["otp"] ?? "", $current["last_tick"]);
    query(
        "UPDATE security SET otp=?,last_tick=? WHERE uid=?",
        $current["otp"] ? null : $secret,
        $tick,
        $uid,
    );
    unset($_SESSION["setup"]);
    revokeOthers($uid);
    audit($op, $uid);
    done(profile($uid));
}
