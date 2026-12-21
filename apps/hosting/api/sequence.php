<?php
if (!isset($db)) {
    exit();
}
// A sequential attempt may only move forward. The stored layout excludes skipped branches.
function clockStart($a, $from)
{
    query("DELETE FROM step_clock WHERE attempt=?", $a["id"]);
    $seconds = questions($a)[$a["cursor"]]["seconds"] ?? 0;
    if ($seconds > 0 && $a["state"] === "active") {
        query(
            "INSERT INTO step_clock VALUES(?,?,?)",
            $a["id"],
            $a["cursor"],
            $from + $seconds,
        );
    }
}
function advance($a, $at, $timeout)
{
    $qs = questions($a);
    $current = $a["cursor"];
    $next = $current + 1;
    $layout = dec($a["layout"]);
    $answer = dec($a["answers"])[$current] ?? "";
    if ($timeout) {
        logEvent($a["id"], "questionTimeout");
    }
    // Conditional questions are optional follow-ups to the preceding single choice.
    if (
        isset($qs[$next]) &&
        ($qs[$next]["when"] ?? "") !== "" &&
        $answer !== $qs[$next]["when"]
    ) {
        array_splice($layout, $next, 1);
    }
    $a["layout"] = encode($layout);
    $a["cursor"] = min($next, count($layout) - 1);
    query(
        "UPDATE attempts SET layout=?,cursor=?,revision=revision+? WHERE id=?",
        $a["layout"],
        $a["cursor"],
        (int) $timeout,
        $a["id"],
    );
    if (!isset($layout[$next])) {
        finish($a, $timeout ? "questionTimeoutEnd" : "submit");
        return;
    }
    clockStart($a, $at);
}
function advanceExpired($a)
{
    while (
        $a["state"] === "active" &&
        ($clock = one(
            "SELECT * FROM step_clock WHERE attempt=? AND deadline<=?",
            $a["id"],
            time(),
        ))
    ) {
        advance($a, $clock["deadline"], true);
        $a = one("SELECT * FROM attempts WHERE id=?", $a["id"]);
    }
    return $a;
}
function pruneAttempts()
{
    // Remove completed attempts only where retention has explicitly been enabled.
    query(
        "DELETE FROM attempts WHERE id IN (SELECT a.id FROM attempts a JOIN versions v ON v.exam=a.exam AND v.n=a.version WHERE a.state='done' AND json_extract(v.body,'$.retention') BETWEEN 1 AND 3650 AND a.finished+86400*json_extract(v.body,'$.retention')<=? LIMIT 200)",
        time(),
    );
    query("DELETE FROM resume_links WHERE expires<?", time());
}
