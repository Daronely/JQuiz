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
        if (in_array($q["type"], ["order", "match"], true)) {
            $positions = array_flip($order);
            $q["items"] = array_map(fn($k) => $q["items"][$k], $order);
            $q["key"] = implode(
                ",",
                array_map(fn($k) => $positions[(int) $k], $key),
            );
            $list[] = $q;
            continue;
        }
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
function digits($s)
{
    return strtr(
        trim($s),
        array_combine(
            preg_split("//u", "۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩٫", -1, PREG_SPLIT_NO_EMPTY),
            str_split("01234567890123456789."),
        ),
    );
}
// Only normalize writing conventions for classroom text, never choice IDs or code.
function classroomText($v)
{
    $v = strtr(digits($v), ["ي" => "ی", "ك" => "ک"]);
    return strtolower(trim(preg_replace("/[\s\x{200C}]+/u", " ", $v)));
}
function mark($q, $v)
{
    $s = $q["score"];
    $key = trim($q["key"]);
    if ($key === "" || in_array($q["type"], ["essay", "code"])) {
        return trim($v) === "" ? 0 : null;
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
        $v = digits($v);
        $key = digits($key);
        $ok = is_numeric($v) && is_numeric($key) && (float) $v === (float) $key;
    } elseif (in_array($q["type"], ["short", "blank"], true)) {
        $ok = classroomText($v) === classroomText($key);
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
    query("DELETE FROM step_clock WHERE attempt=?", $a["id"]);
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
            "SELECT a.* FROM step_clock t JOIN attempts a ON a.id=t.attempt WHERE a.state='active' AND t.deadline<=? AND a.deadline>? LIMIT 100",
            time(),
            time(),
        )->fetchAll()
        as $a
    ) {
        advanceExpired($a);
    }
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
    return advanceExpired($a);
}
function cleanExam($d)
{
    unset($d["password"], $d["whitelist"], $d["questions"]);
    return $d;
}
// Only expose the submitted name on this participant's own receipt.
function participantName($fields, $person)
{
    $parts = [];
    foreach ($fields as $i => $field) {
        $label = strtolower(trim($field["label"]));
        $label = preg_replace("/[\s‌_*:：]+/u", "", $label);
        $value = trim($person[$i] ?? "");
        if ($value === "") {
            continue;
        }
        if (
            in_array(
                $label,
                [
                    "نامونامخانوادگی",
                    "نامکامل",
                    "نامدانشآموز",
                    "نامونامخانوادگیدانشآموز",
                    "fullname",
                    "studentname",
                ],
                true,
            )
        ) {
            return $value;
        }
        if (
            in_array(
                $label,
                ["نام", "اسمت", "اسم", "نامکوچک", "name", "firstname"],
                true,
            )
        ) {
            $parts[0] = $value;
        }
        if (
            in_array(
                $label,
                ["فامیلی", "نامخانوادگی", "lastname", "surname", "familyname"],
                true,
            )
        ) {
            $parts[1] = $value;
        }
    }
    ksort($parts);
    return implode(" ", $parts);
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
    // Let this tab recognize its own committed save after a lost response.
    if (
        $a["state"] === "active" &&
        ($_SESSION["savedRev"][$a["id"]] ?? null) === $a["revision"]
    ) {
        $out["lastChange"] = $_SESSION["saved"][$a["id"]] ?? null;
    }
    if ($a["state"] === "done") {
        $out["displayName"] = participantName($d["fields"], dec($a["person"]));
    }
    $out["questionDeadline"] =
        one("SELECT deadline FROM step_clock WHERE attempt=?", $a["id"])[
            "deadline"
        ] ?? 0;
    if (
        $a["state"] === "active" ||
        ($a["state"] === "done" && $e["released"])
    ) {
        $out["answers"] = dec($a["answers"]);
        $qs = questions($a);
        foreach ($qs as $j => &$q) {
            if (!$d["back"] && $a["state"] === "active" && $j > $a["cursor"]) {
                $q = [
                    "title" => "",
                    "score" => $q["score"],
                    "type" => "hidden",
                ];
                continue;
            }
            unset($q["when"]);
            if (
                $j === $a["cursor"] &&
                isset($qs[$j + 1]) &&
                $j + 2 === count($qs) &&
                ($qs[$j + 1]["when"] ?? "") !== ""
            ) {
                $out["finalWhen"] = $qs[$j + 1]["when"];
            }
            if ($a["state"] !== "done" || !$d["showKey"]) {
                unset($q["key"]);
            }
            if (
                $a["state"] !== "done" ||
                !($d["showExplanation"] ?? $d["showKey"])
            ) {
                unset($q["explanation"]);
            }
            unset($q["rubric"]);
        }
        $out["questions"] = $qs;
        if ($a["state"] === "done") {
            $out["grades"] = dec($a["grades"]);
            if (!($d["showFeedback"] ?? true)) {
                foreach ($out["grades"] as &$grade) {
                    unset($grade["feedback"]);
                }
            }
        }
    }
    done($out);
}
