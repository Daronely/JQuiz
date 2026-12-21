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
                ["text", "number", "date", "tel", "email", "select"],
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
                ],
                true,
            ),
        );
        check(
            in_array(
                $r["action"],
                ["log", "warn", "confirm", "flag", "lock", "submit"],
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
    foreach ($d["questions"] as $q) {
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
        foreach ($q["options"] as $option) {
            check(is_string($option));
        }
    }
}
