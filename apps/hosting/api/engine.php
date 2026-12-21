<?php
defined("PHP_VERSION") or exit();
function version($a)
{
    return dec(
        one(
            "SELECT body FROM versions WHERE exam=? AND n=?",
            $a["exam"],
            $a["version"],
        )["body"],
    );
}
function questions($a)
{
    $all = version($a)["questions"];
    $list = [];
    foreach (dec($a["layout"]) as $i) {
        if (!is_array($i)) {
            $list[] = $all[$i];
            continue;
        }
        [$index, $order] = $i;
        $q = $all[$index];
        $key = explode(",", $q["key"]);
        $mapped = [];
        foreach ($order as $j => $k) {
            $q["options"][$j] = $all[$index]["options"][$k];
            if (in_array((string) $k, $key, true)) {
                $mapped[] = $j;
            }
        }
        $q["key"] = implode(",", $mapped);
        $list[] = $q;
    }
    return $list;
}
function mark($q, $v)
{
    $s = $q["score"];
    $key = trim($q["key"]);
    if ($key === "" || in_array($q["type"], ["essay", "code"])) {
        return null;
    }
    if (trim($v) === "") {
        return 0;
    }
    if ($q["type"] === "multi") {
        $good = array_unique(explode(",", $key));
        $given = array_unique(explode(",", $v));
        $n = count(array_intersect($good, $given));
        $wrong = count($given) - $n;
        if ($q["partial"] && $n > $wrong) {
            return round(($s * ($n - $wrong)) / count($good), 2);
        }
        $ok = $n === count($good) && !$wrong;
    } elseif ($q["type"] === "number") {
        $ok = is_numeric($v) && is_numeric($key) && (float) $v === (float) $key;
    } else {
        $ok = strtolower(trim($v)) === strtolower($key);
    }
    return $ok ? $s : -$q["penalty"];
}
function logEvent($id, $kind, $policy = [], $action = "log", $client = null)
{
    query(
        "INSERT INTO events VALUES(?,?,?,?,?,?,?)",
        token(),
        $id,
        $kind,
        time(),
        $client,
        encode($policy),
        $action,
    );
}
function finish($a, $why)
{
    if ($a["state"] === "done") {
        return;
    }
    $ans = dec($a["answers"]);
    $g = [];
    foreach (questions($a) as $i => $q) {
        $g[] = ["score" => mark($q, $ans[$i] ?? ""), "feedback" => ""];
    }
    query(
        "UPDATE attempts SET state='done',finished=?,grades=? WHERE id=?",
        min(time(), $a["deadline"]),
        encode($g),
        $a["id"],
    );
    logEvent($a["id"], $why);
}
function expire()
{
    foreach (
        query(
            "SELECT * FROM attempts WHERE state!='done' AND deadline<=? LIMIT 100",
            time(),
        )->fetchAll()
        as $a
    ) {
        finish($a, "timeout");
    }
}
function getAttempt($id)
{
    $a = one("SELECT * FROM attempts WHERE id=?", $id);
    check($a, "gone", 404);
    if ($a["state"] !== "done" && $a["deadline"] <= time()) {
        finish($a, "timeout");
        return getAttempt($id);
    }
    return $a;
}
function cleanExam($d)
{
    unset($d["password"], $d["whitelist"], $d["questions"]);
    return $d;
}
function snapshot($a, $e)
{
    $d = version($a);
    $out = array_intersect_key(
        $a,
        array_flip([
            "started",
            "state",
            "deadline",
            "message",
            "revision",
            "cursor",
        ]),
    );
    $out["exam"] = cleanExam($d);
    if (
        $a["state"] === "active" ||
        ($a["state"] === "done" && $e["released"])
    ) {
        $out["answers"] = dec($a["answers"]);
        $qs = questions($a);
        foreach ($qs as &$q) {
            if ($a["state"] !== "done" || !$d["showKey"]) {
                unset($q["key"], $q["explanation"]);
            }
            unset($q["rubric"]);
        }
        $out["questions"] = $qs;
        if ($a["state"] === "done") {
            $out["grades"] = dec($a["grades"]);
        }
    }
    done($out);
}
