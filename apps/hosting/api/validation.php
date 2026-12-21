<?php
if (!isset($db)) {
    exit();
}
function bounded($n, $lo, $hi)
{
    return (is_int($n) || is_float($n)) && $n >= $lo && $n <= $hi;
}
function strings($row, $names)
{
    foreach ($names as $name) {
        check(is_string($row[$name] ?? null) && strlen($row[$name]) <= 32000);
    }
}
function validateExam($d)
{
    strings($d, [
        "title",
        "description",
        "password",
        "instructions",
        "completion",
        "whitelist",
    ]);
    check(
        bounded($d["pass"], 0, 100) &&
            bounded($d["capacity"], 0, 100000) &&
            bounded($d["sample"], 0, count($d["questions"])),
    );
    foreach (
        ["start", "end", "minutes", "attempts", "capacity", "sample"]
        as $name
    ) {
        check(is_int($d[$name]) && $d[$name] >= 0);
    }
    foreach (
        [
            "back",
            "skip",
            "all",
            "shuffle",
            "waiting",
            "private",
            "account",
            "release",
            "showKey",
        ]
        as $name
    ) {
        check(is_bool($d[$name]));
    }
    check(
        is_array($d["guard"]) &&
            count($d["guard"]) <= 20 &&
            array_is_list($d["questions"]) &&
            array_is_list($d["fields"]),
    );
    foreach ($d["fields"] as $f) {
        strings($f, ["label", "type", "hint", "options", "placeholder"]);
        check(
            in_array(
                $f["type"],
                [
                    "text",
                    "number",
                    "date",
                    "tel",
                    "email",
                    "select",
                    "radio",
                    "checkbox",
                ],
                true,
            ) &&
                is_bool($f["required"]) &&
                is_bool($f["unique"]),
        );
    }
    foreach ($d["guard"] as $key => $r) {
        check(
            in_array(
                $key,
                [
                    "hidden",
                    "visible",
                    "blur",
                    "focus",
                    "fullscreen",
                    "copy",
                    "cut",
                    "paste",
                    "contextmenu",
                    "selectstart",
                    "shortcut",
                    "offline",
                    "online",
                    "reload",
                    "concurrent",
                ],
                true,
            ),
        );
        check(
            in_array(
                $r["action"],
                ["log", "warn", "confirm", "flag", "lock", "submit", "notify"],
                true,
            ),
        );
        strings($r, ["message", "severity"]);
        check(
            bounded($r["limit"], 1, 1000) &&
                bounded($r["cooldown"], 0, 86400) &&
                bounded($r["grace"], 0, 86400),
        );
    }
    check(
        bounded($d["retention"] ?? 0, 0, 3650) &&
            bounded($d["late"] ?? 0, 0, 525600),
    );
    foreach ($d["questions"] as $j => $q) {
        $when = $q["when"] ?? "";
        check(
            is_int($q["seconds"] ?? 0) && bounded($q["seconds"] ?? 0, 0, 43200),
        );
        if ($when !== "" || !empty($q["seconds"])) {
            check(!$d["back"] && !$d["all"]);
        }
        if ($when !== "") {
            $prior = $d["questions"][$j - 1] ?? [];
            check(
                is_string($when) &&
                    !$d["shuffle"] &&
                    !$d["sample"] &&
                    empty($d["shuffleOptions"]) &&
                    isset($prior["options"][$when]) &&
                    in_array($prior["type"], ["single", "boolean", "image"]) &&
                    ($prior["when"] ?? "") === "",
            );
        }
        if ($q["type"] === "number" && trim($q["key"]) !== "") {
            check(is_numeric(digits($q["key"])));
        }
        strings($q, [
            "type",
            "title",
            "section",
            "description",
            "key",
            "media",
            "rubric",
            "explanation",
        ]);
        check(
            in_array(
                $q["type"],
                [
                    "single",
                    "multi",
                    "boolean",
                    "short",
                    "number",
                    "essay",
                    "blank",
                    "image",
                    "code",
                    "order",
                    "match",
                    "file",
                    "math",
                ],
                true,
            ),
        );
        check(
            is_bool($q["required"]) &&
                is_bool($q["partial"]) &&
                bounded($q["penalty"], 0, 100000) &&
                bounded($q["score"], 0.01, 100000),
        );
        check(
            is_array($q["options"]) &&
                array_is_list($q["options"]) &&
                count($q["options"]) <= 100,
        );
        if (!empty($q["items"])) {
            check(
                is_array($q["items"]) &&
                    count($q["items"]) <= 100 &&
                    count($q["items"]) >= 2,
            );
            check(
                in_array($q["type"], ["order", "match"], true) &&
                    array_is_list($q["items"]),
            );
            if ($q["type"] === "match") {
                check(count($q["options"]) === count($q["items"]));
            }
            $keys = explode(",", $q["key"]);
            check(
                count($keys) === count($q["items"]) &&
                    count($keys) === count(array_unique($keys)),
            );
            foreach ($keys as $k) {
                check(
                    isset($q["items"][$k]) &&
                        is_string($q["items"][$k]) &&
                        trim($q["items"][$k]) !== "",
                );
            }
        }
        foreach ($q["options"] as $option) {
            check(is_string($option));
        }
    }
}
