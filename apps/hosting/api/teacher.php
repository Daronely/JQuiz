<?php
if (!isset($db)) {
    exit();
}
if ($op === "list") {
    $rows = query(
        "SELECT e.*,(SELECT COUNT(*) FROM attempts WHERE exam=e.id) participants FROM exams e WHERE owner=? ORDER BY modified DESC",
        $uid,
    )->fetchAll();
    foreach ($rows as &$row) {
        $row["draft"] = dec($row["draft"]);
        $row["draft"]["password"] = $row["draft"]["password"] ? "********" : "";
    }
    done($rows);
}
$e = one("SELECT * FROM exams WHERE id=? AND owner=?", $id, $uid);
if (in_array($op, ["draft", "publish"]) && $id === "") {
    $id = token();
    query(
        "INSERT INTO exams VALUES(?,?,?,'draft','{}',0,0,?)",
        $id,
        $uid,
        token(),
        $now,
    );
    $e = ["draft" => "{}", "version" => 0];
}
check($e, "gone", 404);
if (in_array($op, ["draft", "publish"])) {
    $d = $b["draft"];
    check(
        is_array($d) &&
            is_string($d["title"]) &&
            is_array($d["questions"]) &&
            count($d["questions"]) <= 150 &&
            count($d["fields"]) <= 30,
    );
    require __DIR__ . "/validation.php";
    if ($op === "publish") {
        validateExam($d);
    }
    $password = $d["password"];
    $old = dec($e["draft"]);
    $d["password"] =
        $password === "********"
            ? $old["password"] ?? ""
            : ($password
                ? password_hash($password, PASSWORD_ARGON2ID)
                : "");
    if ($op === "publish") {
        check(
            trim($d["title"]) !== "" &&
                count($d["questions"]) > 0 &&
                $d["minutes"] >= 1 &&
                $d["minutes"] <= 720 &&
                $d["attempts"] >= 1 &&
                (!$d["end"] || $d["end"] > $d["start"]),
        );
        foreach ($d["questions"] as $q) {
            check(
                trim($q["title"]) !== "" &&
                    is_numeric($q["score"]) &&
                    $q["score"] > 0 &&
                    $q["score"] <= 100000 &&
                    $q["penalty"] >= 0,
            );
            if (in_array($q["type"], ["single", "multi", "boolean", "image"])) {
                check(
                    count($q["options"]) >= 2 &&
                        count(array_filter($q["options"], "strlen")) ===
                            count($q["options"]),
                );
                foreach (explode(",", $q["key"]) as $n) {
                    check(isset($q["options"][$n]), "key");
                }
            }
        }
        foreach ($d["fields"] as $f) {
            check(trim($f["label"]) !== "");
        }
        $version = $e["version"] + 1;
        query("INSERT INTO versions VALUES(?,?,?)", $id, $version, encode($d));
        query(
            "UPDATE exams SET status='published',version=?,released=? WHERE id=?",
            $version,
            (int) $d["release"],
            $id,
        );
    }
    query(
        "UPDATE exams SET draft=?,modified=? WHERE id=?",
        encode($d),
        $now,
        $id,
    );
    if ($op === "publish") {
        audit($op, $id);
    }
    done(["id" => $id]);
}
if ($op === "file") {
    $file = one(
        "SELECT mime,content FROM attachments f JOIN attempts a ON f.attempt=a.id WHERE f.id=? AND a.exam=?",
        $b["file"],
        $id,
    );
    check($file, "gone", 404);
    audit("download", $id);
    done($file);
}
if ($op === "report") {
    $rows = query(
        "SELECT * FROM attempts WHERE exam=? ORDER BY seen DESC",
        $id,
    )->fetchAll();
    foreach ($rows as &$a) {
        $a["questions"] = questions($a);
        $a["fields"] = version($a)["fields"];
        unset($a["secret"], $a["identity_key"], $a["layout"]);
        foreach (["person", "answers", "grades"] as $k) {
            $a[$k] = dec($a[$k]);
        }
        $a["events"] = query(
            "SELECT * FROM events WHERE attempt=? ORDER BY stamp DESC LIMIT 300",
            $a["id"],
        )->fetchAll();
    }
    done($rows);
}
audit($op, $id, ["attempt" => $b["attempt"] ?? null]);
switch ($op) {
    case "invite":
        $t = token();
        query("INSERT INTO invites VALUES(?,?,0)", hash("sha256", $t), $id);
        done($t);
    case "rotate":
        query("UPDATE exams SET slug=? WHERE id=?", token(), $id);
        query("DELETE FROM invites WHERE exam=?", $id);
        break;
    case "release":
        query("UPDATE exams SET released=1-released WHERE id=?", $id);
        break;
    case "archive":
    case "close":
        query("UPDATE exams SET status=? WHERE id=?", $op, $id);
        break;
    case "delete":
        query("DELETE FROM exams WHERE id=?", $id);
        break;
    case "duplicate":
        query(
            "INSERT INTO exams VALUES(?,?,?,'draft',?,0,0,?)",
            token(),
            $uid,
            token(),
            $e["draft"],
            $now,
        );
        break;
    case "broadcast":
        query(
            "UPDATE attempts SET message=? WHERE exam=? AND state!='done'",
            substr($b["message"], 0, 500),
            $id,
        );
        break;
    case "manage":
        $a = getAttempt($b["attempt"]);
        check($a["exam"] === $id, "denied", 403);
        $aid = $a["id"];
        $act = $b["action"];
        audit($act, $aid);
        if ($act === "erase") {
            query("DELETE FROM attempts WHERE id=?", $aid);
            break;
        }
        if ($act === "grade") {
            check($a["state"] === "done");
            $grades = $b["grades"];
            $qs = questions($a);
            check(count($grades) === count($qs));
            foreach ($qs as $i => $q) {
                $score = $grades[$i]["score"];
                check(
                    is_numeric($score) &&
                        $score >= -$q["penalty"] &&
                        $score <= $q["score"] &&
                        is_string($grades[$i]["feedback"]),
                );
            }
            audit("override", $aid, [
                "before" => array_column(dec($a["grades"]), "score"),
                "after" => array_column($grades, "score"),
            ]);
            query(
                "UPDATE attempts SET grades=? WHERE id=?",
                encode($grades),
                $aid,
            );
        } elseif ($act === "review") {
            query("UPDATE attempts SET flag=0 WHERE id=?", $aid);
        } else {
            check($a["state"] !== "done");
            switch ($act) {
                case "revoke":
                    query(
                        "UPDATE attempts SET secret=?,state='locked' WHERE id=?",
                        token(),
                        $aid,
                    );
                    break;
                case "end":
                    finish($a, "teacher");
                    break;
                case "message":
                    query(
                        "UPDATE attempts SET message=? WHERE id=?",
                        $b["message"],
                        $aid,
                    );
                    break;
                case "extend":
                    check($b["minutes"] > 0 && $b["minutes"] <= 720);
                    query(
                        "UPDATE attempts SET deadline=deadline+? WHERE id=?",
                        $b["minutes"] * 60,
                        $aid,
                    );
                    break;
                case "lock":
                    check($a["state"] === "active");
                    query(
                        "UPDATE attempts SET state='locked' WHERE id=?",
                        $aid,
                    );
                    break;
                case "unlock":
                    if ($a["state"] === "waiting") {
                        $d = version($a);
                        check($now >= $d["start"], "early");
                        query(
                            "UPDATE attempts SET started=?,deadline=? WHERE id=?",
                            $now,
                            min(
                                $now + $d["minutes"] * 60,
                                $d["end"] ?: PHP_INT_MAX,
                            ),
                            $aid,
                        );
                    }
                    query(
                        "UPDATE attempts SET state='active' WHERE id=?",
                        $aid,
                    );
                    break;
                default:
                    fail();
            }
        }
        logEvent($aid, "teacher." . $act);
        break;
    default:
        fail();
}
done();
