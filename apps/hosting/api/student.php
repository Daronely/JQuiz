<?php
if (!isset($db)) {
    exit();
}
$slug = $b["slug"] ?? "";
check(is_string($slug));
$e = one("SELECT * FROM exams WHERE slug=? AND version>0", $slug);
check($e, "gone", 404);
$exam = $e["id"];
$d = version(["exam" => $exam, "version" => $e["version"]]);
$ticket = $_SESSION["attempts"][$slug] ?? null;
$a = $ticket
    ? one(
        "SELECT * FROM attempts WHERE id=? AND secret=? AND exam=?",
        $ticket[0],
        $ticket[1],
        $exam,
    )
    : null;
if ($a) {
    $a = getAttempt($a["id"]);
    if (version($a)["account"]) {
        check($user && hash_equals($a["identity_key"], hash("sha256", $uid)), "login", 401);
    }
}
if ($op === "access" && $a && !($b["again"] ?? false)) {
    snapshot($a, $e);
}
if ($op === "access" || $op === "join") {
    check(
        $e["status"] === "published" && (!$d["end"] || $d["end"] > $now),
        "closed",
    );
    $invite = hash("sha256", $b["invite"] ?? "");
    if ($d["private"]) {
        check(
            one(
                "SELECT * FROM invites WHERE token=? AND exam=? AND used=0",
                $invite,
                $exam,
            ),
            "private",
            403,
        );
    }
    if ($op === "access") {
        done([
            "state" => "form",
            "exam" => cleanExam($d),
            "protected" => !!$d["password"],
            "count" => $d["sample"] ?: count($d["questions"]),
        ]);
    }
    check(!$a || $a["state"] === "done", "duplicate");
    check(!$d["start"] || $now >= $d["start"] || $d["waiting"], "early");
    check(!$d["account"] || $user, "login", 401);
    check(
        !$d["password"] ||
            password_verify($b["password"] ?? "", $d["password"]),
        "credentials",
        403,
    );
    $person = [];
    $identity = "";
    foreach ($d["fields"] as $i => $f) {
        $v = $b["person"][$i] ?? "";
        check(is_string($v) && strlen($v) <= 500);
        $v = trim($v);
        check(!$f["required"] || $v !== "");
        if ($v !== "") {
            if ($f["type"] === "email") {
                check(filter_var($v, FILTER_VALIDATE_EMAIL));
            }
            if ($f["type"] === "number") {
                check(is_numeric($v));
            }
            if ($f["type"] === "select") {
                check(in_array($v, explode("|", $f["options"]), true));
            }
            if ($f["unique"]) {
                check(
                    !one(
                        "SELECT id FROM attempts WHERE exam=? AND json_extract(person,?)=?",
                        $exam,
                        '$[' . $i . "]",
                        $v,
                    ),
                    "duplicate",
                );
            }
        }
        $person[] = $v;
    }
    $identity = strtolower($person[0] ?? "");
    check(
        !$d["whitelist"] ||
            in_array(
                $identity,
                array_map("trim", explode("\n", strtolower($d["whitelist"]))),
                true,
            ),
        "denied",
        403,
    );
    $key = hash("sha256", $d["account"] ? $uid : ($identity ?: session_id()));
    $stats = one(
        "SELECT count(*) n,sum(CASE WHEN state!='done' THEN 1 ELSE 0 END) live FROM attempts WHERE exam=? AND identity_key=?",
        $exam,
        $key,
    );
    check(!$stats["live"] && $stats["n"] < $d["attempts"], "duplicate");
    check(
        !$d["capacity"] ||
            one(
                "SELECT count(DISTINCT identity_key) n FROM attempts WHERE exam=?",
                $exam,
            )["n"] < $d["capacity"] ||
            $stats["n"],
        "full",
    );
    if ($d["private"]) {
        query("UPDATE invites SET used=1 WHERE token=?", $invite);
    }
    $layout = array_keys($d["questions"]);
    if ($d["shuffle"] || $d["sample"]) {
        shuffle($layout);
    }
    if ($d["sample"]) {
        $layout = array_slice($layout, 0, $d["sample"]);
    }
    if ($d["shuffleOptions"] ?? false) {
        foreach ($layout as &$index) {
            $q = $d["questions"][$index];
            if (!in_array($q["type"], ["single", "multi", "image"])) {
                continue;
            }
            $order = array_keys($q["options"]);
            shuffle($order);
            $index = [$index, $order];
        }
        unset($index);
    }
    $id = token();
    $secret = token();
    $start = max($now, $d["start"]);
    $until = min($start + $d["minutes"] * 60, $d["end"] ?: PHP_INT_MAX);
    $wait = $d["waiting"];
    query(
        "INSERT INTO attempts(id,exam,version,identity_key,person,secret,layout,state,started,deadline,seen,answers,grades) VALUES(?,?,?,?,?,?,?,?,?,?,?,'[]','[]')",
        $id,
        $exam,
        $e["version"],
        $key,
        encode($person),
        $secret,
        encode($layout),
        $wait ? "waiting" : "active",
        $start,
        $wait ? ($d["end"] ?: $start + 86400) : $until,
        $now,
    );
    $_SESSION["attempts"][$slug] = [$id, $secret];
    logEvent($id, $wait ? "waiting" : "start");
    snapshot(getAttempt($id), $e);
}
check($a, "gone", 404);
$id = $a["id"];
$d = version($a);
query("UPDATE attempts SET seen=? WHERE id=?", $now, $id);
if ($op === "pulse" || $a["state"] !== "active") {
    snapshot($a, $e);
}
if ($op === "upload") {
    $i = $b["question"] ?? -1;
    check(
        is_int($i) &&
            (questions($a)[$i]["type"] ?? "") === "file" &&
            ($d["back"] || $i === $a["cursor"]),
    );
    $data = base64_decode($b["base64"] ?? "", true);
    check($data && strlen($data) <= 512000);
    $mime = (new finfo(FILEINFO_MIME_TYPE))->buffer($data);
    check(
        in_array($mime, ["image/png", "image/jpeg", "application/pdf"], true),
    );
    if ($mime !== "application/pdf") {
        $size = getimagesizefromstring($data);
        check($size && $size[0] * $size[1] <= 20000000);
    }
    $fid = token();
    query("DELETE FROM attachments WHERE attempt=? AND question=?", $id, $i);
    query(
        "INSERT INTO attachments VALUES(?,?,?,?,?)",
        $fid,
        $id,
        $i,
        $mime,
        base64_encode($data),
    );
    done($fid);
}
if ($op === "event") {
    $kind = $b["kind"] ?? "";
    $policy = $d["guard"][$kind] ?? null;
    if ($policy) {
        $last = one(
            "SELECT max(stamp) last,count(*) n FROM events WHERE attempt=? AND kind=?",
            $id,
            $kind,
        );
        $recent = one(
            "SELECT max(stamp) last FROM events WHERE attempt=? AND kind IN ('blur','hidden','fullscreen')",
            $id,
        );
        if (
            $now - $last["last"] >= max(1, $policy["cooldown"]) &&
            (!in_array($kind, ["blur", "hidden", "fullscreen"]) ||
                $now - $recent["last"] >= 2) &&
            $now - $a["started"] >= $policy["grace"]
        ) {
            $action =
                $last["n"] + 1 >= $policy["limit"] ? $policy["action"] : "log";
            logEvent($id, $kind, $policy, $action, (int) ($b["client"] ?? 0));
            if ($action === "lock") {
                query("UPDATE attempts SET state='locked' WHERE id=?", $id);
            }
            if ($action === "flag") {
                query("UPDATE attempts SET flag=1 WHERE id=?", $id);
            }
            if ($action === "submit") {
                finish($a, "auto");
            }
            done(["action" => $action]);
        }
    }
    done(["action" => "log"]);
}
check(($b["revision"] ?? null) === $a["revision"], "conflict", 409);
$qs = questions($a);
$answers = dec($a["answers"]);
foreach ($b["answers"] ?? [] as $i => $v) {
    check(isset($qs[$i]) && is_string($v) && strlen($v) <= 16000);
    if ($qs[$i]["type"] === "file" && $v !== "") {
        check(
            one(
                "SELECT id FROM attachments WHERE id=? AND attempt=? AND question=?",
                $v,
                $id,
                $i,
            ),
        );
    }
    if (
        in_array($qs[$i]["type"], ["single", "multi", "boolean", "image"]) &&
        $v !== ""
    ) {
        $chosen = explode(",", $v);
        check(
            count($chosen) <= count($qs[$i]["options"]) &&
                ($qs[$i]["type"] === "multi" || count($chosen) === 1),
        );
        foreach ($chosen as $item) {
            check(isset($qs[$i]["options"][$item]));
        }
    }
    if (!$d["back"] && $i != $a["cursor"]) {
        check(($answers[$i] ?? "") === $v, "navigation");
    }
    if ($qs[$i]["type"] === "number" && $v !== "") {
        check(is_numeric($v));
    }
    $answers[$i] = $v;
}
$cursor = $b["cursor"] ?? $a["cursor"];
check(is_int($cursor) && isset($qs[$cursor]));
if (!$d["back"]) {
    check(
        $cursor === $a["cursor"] || $cursor === $a["cursor"] + 1,
        "navigation",
    );
}
if (!$d["skip"] && $cursor > $a["cursor"]) {
    for ($i = $a["cursor"]; $i < $cursor; $i++) {
        check(trim($answers[$i] ?? "") !== "", "required");
    };
}
if ($op === "submit" && !$d["back"]) {
    check($cursor === count($qs) - 1, "navigation");
}
if ($op === "submit") {
    foreach ($qs as $i => $q) {
        check(!$q["required"] || trim($answers[$i] ?? "") !== "", "required");
    };
}
check(strlen(encode($answers)) < 600000);
query(
    "UPDATE attempts SET answers=?,revision=revision+1,cursor=? WHERE id=?",
    encode($answers),
    $cursor,
    $id,
);
if ($op === "submit") {
    finish(getAttempt($id), "submit");
}
snapshot(getAttempt($id), $e);
