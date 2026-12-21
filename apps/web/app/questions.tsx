import { useRef, useState } from "react";
import {
  Sparkles,
  Library,
  Plus,
  ChevronDown,
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
  GripVertical,
  Undo2,
  PenLine,
  Check as Tick,
} from "lucide-react";
import { question, Q } from "../../../packages/shared";
import { num, t } from "../../../packages/i18n";
import { Input, Select, Check, N, choice, readable } from "./common";
import type { Editor } from "./builder";
import AI from "./ai";
export function issue(q: Q, prior?: Q) {
  if (!q.title.trim()) return t("متن سؤال را بنویسید.", "Enter question text.");
  if (q.score < 0.01 || q.score > 100000)
    return t("نمره را بررسی کنید.", "Check points.");
  if (choice(q)) {
    if (
      q.options.some((o) => !o.trim()) ||
      new Set(q.options.map((o) => o.trim())).size !== q.options.length
    )
      return t(
        "گزینه‌های خالی را پر یا حذف کنید. گزینه‌ها نباید تکراری باشند.",
        "Complete or remove empty choices and avoid duplicates.",
      );
    if (!q.key || q.key.split(",").some((n) => !q.options[+n]))
      return t("پاسخ درست را مشخص کنید.", "Mark the correct answer.");
  }
  if (q.seconds > 43200 || !Number.isInteger(q.seconds))
    return t(
      "زمان سؤال را به ثانیه وارد کنید.",
      "Set a valid number of seconds.",
    );
  if (
    q.when &&
    (!prior ||
      !choice(prior) ||
      prior.type === "multi" ||
      prior.when ||
      !prior.options[+q.when])
  )
    return t("شرط نمایش را بازبینی کنید.", "Check the condition.");
  if (["match", "order"].includes(q.type) && !q.items.length && !q.key)
    return t("فهرست گزینه‌ها را اضافه کنید.", "Add the list of items.");
  if (
    ["match", "order"].includes(q.type) &&
    q.items.length &&
    (q.items.length < 2 ||
      q.items.some((x) => !x.trim()) ||
      q.key.split(",").length !== q.items.length ||
      new Set(q.key.split(",")).size !== q.items.length ||
      q.key.split(",").some((x) => !x || !q.items[+x]) ||
      (q.type === "match" &&
        (q.options.length !== q.items.length ||
          q.options.some((x) => !x.trim()))))
  )
    return t(
      "فهرست و ترتیب صحیح را تکمیل کنید.",
      "Complete items and answer order.",
    );
  return "";
}
export default function Questions({
  d,
  change,
  bank,
  paste,
}: Editor & { bank: Q[]; paste: (v: boolean) => void }) {
  const qs = d.questions,
    [selected, pick] = useState(0),
    [mode, modeTo] = useState(qs.length ? "editor" : "new"),
    [before, remember] = useState<Q[] | null>(null),
    [search, find] = useState("");
  const [buffer, write] = useState("");
  const drag = useRef(-1),
    panel = useRef<HTMLDivElement>(null);
  const q = qs[selected],
    prev = qs[selected - 1];
  function center() {
    requestAnimationFrame(() =>
      panel.current?.scrollIntoView({ block: "start" }),
    );
  }
  function replace(questions: Q[], index: number) {
    remember(qs);
    change({ questions, sample: Math.min(d.sample, questions.length) });
    pick(Math.max(index, 0));
    modeTo(questions.length ? "editor" : "new");
    center();
  }
  function update(p: Partial<Q>) {
    change({
      questions: qs.map((x, j) => (j === selected ? { ...q, ...p } : x)),
    });
  }
  function move(i: number, j: number) {
    if (i < 0 || j < 0 || j >= qs.length || i === j) return;
    const next = qs.slice();
    next.splice(j, 0, ...next.splice(i, 1));
    replace(next, j);
  }
  function append(x: Q) {
    if (
      buffer &&
      !confirm(
        t("پاسخ واردنشده کنار گذاشته شود؟", "Discard unimported response?"),
      )
    )
      return;
    write("");
    paste(false);
    replace([...qs, { ...question(), ...x, when: "" }], qs.length);
  }
  function switchMode(value: string) {
    if (
      buffer &&
      !confirm(
        t("پاسخ واردنشده کنار گذاشته شود؟", "Discard unimported response?"),
      )
    )
      return;
    write("");
    paste(false);
    modeTo(value === mode ? "editor" : value);
  }
  const advanced = qs.some((x) => x.when || x.seconds),
    conditional = qs.some((x) => x.when);
  return (
    <>
      <div className={"methods " + (!qs.length ? "start" : "")}>
        <button disabled={qs.length >= 150} onClick={() => append(question())}>
          {qs.length ? <Plus /> : <PenLine />}
          {qs.length
            ? t("افزودن سؤال", "Add question")
            : t("نوشتن دستی", "Write manually")}
        </button>
        <button aria-pressed={mode === "ai"} onClick={() => switchMode("ai")}>
          <Sparkles />
          {t("هوش مصنوعی", "AI import")}
        </button>
        <button
          aria-pressed={mode === "bank"}
          onClick={() => switchMode("bank")}
        >
          <Library />
          {t("بانک سؤال", "Question bank")}
        </button>
      </div>
      {mode === "ai" ? (
        <>
          <AI
            response={buffer}
            write={(val) => {
              write(val);
              paste(!!val);
            }}
            existing={qs.length}
            apply={(list, append) => {
              write("");
              paste(false);
              replace(append ? [...qs, ...list] : list, append ? qs.length : 0);
            }}
          />
          <button
            className="flat"
            onClick={() => {
              if (
                !buffer ||
                confirm(
                  t(
                    "متن واردنشده کنار گذاشته شود؟",
                    "Discard the unused response?",
                  ),
                )
              ) {
                write("");
                paste(false);
                modeTo(qs.length ? "editor" : "new");
              }
            }}
          >
            {t("انصراف و بازگشت به سؤال‌ها", "Cancel and return to questions")}
          </button>
        </>
      ) : mode === "bank" ? (
        <section className="panel stack">
          <Input
            name={t(
              "جستجو در سؤال‌های آزمون‌های من",
              "Find questions in my exams",
            )}
            value={search}
            on={find}
          />
          {!bank.length && (
            <p>
              {t(
                "پس از ذخیرهٔ اولین آزمون، سؤال‌های آن اینجا در دسترس‌اند.",
                "Saved questions from your exams appear here.",
              )}
            </p>
          )}
          {bank
            .filter((x) => x.title.includes(search))
            .map((x, i) => (
              <button
                disabled={qs.length >= 150}
                key={i}
                onClick={() => append(x)}
              >
                <Plus />
                {x.title}
              </button>
            ))}
        </section>
      ) : !qs.length ? (
        <div className="panel empty">
          <Library />
          <h3>{t("اولین سؤال را اضافه کنید", "Add your first question")}</h3>
          <p>
            {t(
              "برای ورود گروهی سؤالات، «هوش مصنوعی» را انتخاب کنید.",
              "Pick AI import to paste a whole set.",
            )}
          </p>
        </div>
      ) : null}
      <div
        ref={panel}
        hidden={mode === "ai" || mode === "bank"}
        className="stack question-workspace"
      >
        {before && (
          <button
            className="flat undo"
            onClick={() => {
              replace(before, 0);
              remember(null);
            }}
          >
            <Undo2 />
            {t("برگرداندن تغییر قبلی", "Undo list change")}
          </button>
        )}
        {!!qs.length && (
          <>
            <div className="between">
              <b>
                {num(qs.length)} {t("سؤال", "questions")} ·{" "}
                {num(qs.reduce((n, x) => n + x.score, 0))} {t("امتیاز", "pts")}
              </b>
              <select
                aria-label={t("رفتن به سؤال", "Select question")}
                className="picker"
                value={selected}
                onChange={(e) => pick(+e.target.value)}
              >
                {qs.map((x, i) => (
                  <option key={i} value={i}>
                    {num(i + 1)}.{" "}
                    {x.title.slice(0, 40) || t("بدون عنوان", "Untitled")}
                  </option>
                ))}
              </select>
            </div>
            <div className="q-strip">
              {qs.map((x, i) => (
                <button
                  draggable
                  onDragStart={() => (drag.current = i)}
                  onDragEnd={() => (drag.current = -1)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => move(drag.current, i)}
                  aria-pressed={i === selected}
                  title={x.title}
                  key={i}
                  onClick={() => pick(i)}
                  className={issue(x, qs[i - 1]) ? "incomplete" : ""}
                >
                  {num(i + 1)}
                </button>
              ))}
            </div>
          </>
        )}
        {q && (
          <section className="stack panel question-editor" key={selected}>
            <div className="between">
              <h3>
                {t("سؤال", "Question")} {num(selected + 1)}
              </h3>
              <div className="row tools">
                <button
                  aria-label="Up"
                  disabled={!selected}
                  onClick={() => move(selected, selected - 1)}
                >
                  <ArrowUp />
                </button>
                <button
                  aria-label="Down"
                  disabled={selected === qs.length - 1}
                  onClick={() => move(selected, selected + 1)}
                >
                  <ArrowDown />
                </button>
                <button
                  aria-label="Duplicate"
                  disabled={qs.length >= 150}
                  onClick={() => append(q)}
                >
                  <Copy />
                </button>
                <button
                  aria-label="Delete"
                  onClick={() =>
                    replace(
                      qs.filter((_, i) => i !== selected),
                      Math.min(selected, qs.length - 2),
                    )
                  }
                >
                  <Trash2 />
                </button>
              </div>
            </div>
            <div className="grid2">
              <Select
                name={t("نوع سؤال", "Type")}
                value={q.type}
                values={[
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
                ]}
                on={(type) =>
                  update({
                    type,
                    key: "",
                    items: [],
                    options:
                      type === "boolean"
                        ? [t("درست", "True"), t("نادرست", "False")]
                        : choice(q) && q.type !== "boolean"
                          ? q.options
                          : question().options,
                  })
                }
              />
              <N
                name={t("امتیاز", "Points")}
                value={q.score}
                on={(score) => update({ score })}
              />
            </div>
            <Input
              name={t("متن سؤال", "Question text")}
              type="area"
              value={q.title}
              on={(title) => update({ title })}
            />
            <small>
              {q.type === "math"
                ? "LaTeX"
                : t(
                    "برای متن پررنگ از **متن** و برای فرمول از $x$ استفاده کنید.",
                    "Use **bold** or $x$ for math.",
                  )}
            </small>
            {choice(q) ? (
              <>
                <b>{t("گزینه‌ها", "Choices")}</b>
                <small>
                  {t(
                    "برای تعیین پاسخ درست، دایره یا مربع کنار گزینه را بزنید.",
                    "Mark the correct choice beside its text.",
                  )}
                </small>
                {q.options.map((o, k) => {
                  const a = q.key ? q.key.split(",") : [],
                    yes = a.includes(String(k));
                  return (
                    <div className={"option " + (yes ? "chosen" : "")} key={k}>
                      <input
                        aria-label={"Key " + (k + 1)}
                        type={q.type === "multi" ? "checkbox" : "radio"}
                        checked={yes}
                        onChange={() =>
                          update({
                            key:
                              q.type === "multi"
                                ? (yes
                                    ? a.filter((x) => +x !== k)
                                    : [...a, String(k)]
                                  ).join(",")
                                : String(k),
                          })
                        }
                      />
                      <input
                        aria-label={"Option " + (k + 1)}
                        placeholder={t("گزینهٔ ", "Option ") + num(k + 1)}
                        value={o}
                        onChange={(e) =>
                          update({
                            options: q.options.map((x, l) =>
                              k === l ? e.target.value : x,
                            ),
                          })
                        }
                      />
                      {yes && <Tick />}
                      {q.options.length > 2 && (
                        <button
                          className="flat"
                          aria-label="Remove"
                          onClick={() =>
                            update({
                              options: q.options.filter((_, l) => k !== l),
                              key: a
                                .map(Number)
                                .filter((x) => x !== k)
                                .map((x) => (x > k ? x - 1 : x))
                                .join(","),
                            })
                          }
                        >
                          ×
                        </button>
                      )}
                    </div>
                  );
                })}
                {q.type !== "boolean" && (
                  <button
                    disabled={q.options.length >= 100}
                    className="add"
                    onClick={() => update({ options: [...q.options, ""] })}
                  >
                    <Plus />
                    {t("افزودن گزینه", "Add option")}
                  </button>
                )}
                {q.key && (
                  <small className="correct">
                    {t("پاسخ درست", "Answer")} · {readable(q, q.key)}
                  </small>
                )}
              </>
            ) : ["order", "match"].includes(q.type) ? (
              <>
                {q.type === "match" && (
                  <Input
                    type="area"
                    name={t(
                      "ستون سمت راست، هر سطر یک عبارت",
                      "Prompts, one per line",
                    )}
                    value={q.options.join("\n")}
                    on={(v) => update({ options: v.split("\n") })}
                  />
                )}
                <Input
                  type="area"
                  name={t(
                    "گزینه‌ها به ترتیب نمایش، هر سطر یکی",
                    "Items in display order, one per line",
                  )}
                  value={q.items.join("\n")}
                  on={(v) => update({ items: v.split("\n") })}
                />
                <Input
                  name={t(
                    "ترتیب درست شماره‌ها از ۱، مانند ۲،۳،۱",
                    "Correct indices starting at 1, e.g. 2,3,1",
                  )}
                  value={
                    q.key
                      ? q.key
                          .split(",")
                          .map((n) => (n === "" ? "" : +n + 1))
                          .join(",")
                      : ""
                  }
                  on={(v) =>
                    update({
                      key: v
                        .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) % 16))
                        .split(/[,،]/)
                        .map((n) => (n.trim() === "" ? "" : +n - 1))
                        .join(","),
                    })
                  }
                />
              </>
            ) : !["essay", "code", "file"].includes(q.type) ? (
              <Input
                name={t(
                  "پاسخ دقیق (خالی برای تصحیح دستی)",
                  "Exact answer (leave blank for manual grading)",
                )}
                value={q.key}
                on={(key) => update({ key })}
              />
            ) : (
              <p>
                {t(
                  "این سؤال را بعد از آزمون دستی تصحیح می‌کنید.",
                  "Grade this answer manually after submission.",
                )}
              </p>
            )}
            <Check
              name={t("پاسخ الزامی", "Required")}
              value={q.required}
              on={(required) => update({ required })}
            />
            <details>
              <summary>
                {t(
                  "زمان، نمرهٔ منفی و تنظیمات بیشتر",
                  "Question and grading options",
                )}
                <ChevronDown />
              </summary>
              <div className="grid2">
                {(
                  [
                    "section",
                    "description",
                    "media",
                    "rubric",
                    "explanation",
                  ] as const
                ).map((k, j) => (
                  <Input
                    key={k}
                    name={
                      [
                        t("بخش", "Section"),
                        t("توضیح", "Description"),
                        t(
                          "لینک HTTPS تصویر، mp3 یا mp4",
                          "HTTPS image, mp3 or mp4",
                        ),
                        t("راهنمای تصحیح", "Grading rubric"),
                        t("توضیح پاسخ", "Explanation"),
                      ][j]
                    }
                    value={q[k]}
                    on={(v) => update({ [k]: v })}
                  />
                ))}
                <N
                  name={t("نمره منفی", "Penalty")}
                  value={q.penalty}
                  on={(penalty) => update({ penalty })}
                />
                {q.type === "multi" && (
                  <Check
                    name={t("نمره جزئی", "Partial credit")}
                    value={q.partial}
                    on={(partial) => update({ partial })}
                  />
                )}
                <N
                  name={t(
                    "زمان سؤال (ثانیه، ۰ آزاد)",
                    "Question seconds (0 unlimited)",
                  )}
                  value={q.seconds}
                  on={(seconds) => {
                    change({
                      questions: qs.map((x, j) =>
                        j === selected ? { ...q, seconds } : x,
                      ),
                      ...(seconds ? { back: false, all: false } : {}),
                    });
                  }}
                />
                {(!!q.when ||
                  (prev &&
                    choice(prev) &&
                    prev.type !== "multi" &&
                    !prev.when)) && (
                  <label>
                    {t(
                      "شرط نمایش از سؤال قبل",
                      "Show based on previous answer",
                    )}
                    <select
                      value={q.when}
                      onChange={(e) => {
                        const when = e.target.value;
                        change({
                          questions: qs.map((x, j) =>
                            j === selected ? { ...q, when } : x,
                          ),
                          ...(when
                            ? {
                                shuffle: false,
                                sample: 0,
                                shuffleOptions: false,
                                back: false,
                                all: false,
                              }
                            : {}),
                        });
                      }}
                    >
                      <option value="">{t("همیشه", "Always")}</option>
                      {prev?.options.map((x, j) => (
                        <option value={j} key={j}>
                          {x}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
              <small>
                {t(
                  "زمان اختصاصی یا شرط، حرکت را یک‌طرفه می‌کند. شرط، چیدمان تصادفی را هم خاموش می‌کند.",
                  "Timers and branching require forward-only mode. Branching also disables shuffling.",
                )}
              </small>
            </details>
            <div className="between">
              {selected > 0 && (
                <button
                  onClick={() => {
                    pick(selected - 1);
                    center();
                  }}
                >
                  {t("سؤال قبلی", "Previous")}
                </button>
              )}
              {selected + 1 < qs.length ? (
                <button
                  onClick={() => {
                    pick(selected + 1);
                    center();
                  }}
                >
                  {t("سؤال بعدی", "Next question")}
                </button>
              ) : (
                <button
                  className="chosen"
                  disabled={qs.length >= 150}
                  onClick={() => append(question())}
                >
                  <Plus />
                  {t("سؤال جدید", "New question")}
                </button>
              )}
            </div>
          </section>
        )}
        {!!qs.length && (
          <details className="panel">
            <summary>
              <GripVertical />
              {t("چیدمان سؤالات", "Ordering and sampling")}
              <ChevronDown />
            </summary>
            {conditional ? (
              <p>
                {t(
                  "برای حفظ شرط، ترتیب ثابت است.",
                  "Branching keeps a fixed order.",
                )}
              </p>
            ) : (
              <div className="stack">
                <Check
                  name={t("ترتیب تصادفی سؤال‌ها", "Shuffle questions")}
                  value={d.shuffle}
                  on={(shuffle) => change({ shuffle })}
                />
                <Check
                  name={t("ترتیب تصادفی گزینه‌ها", "Shuffle choices")}
                  value={d.shuffleOptions}
                  on={(shuffleOptions) => change({ shuffleOptions })}
                />
                <N
                  name={t(
                    "چند سؤال به هر نفر برسد؟ (۰ یعنی همه)",
                    "Sample size (0 all)",
                  )}
                  value={d.sample}
                  on={(sample) => change({ sample })}
                />
              </div>
            )}
            {advanced && (
              <small>
                {t("مسیر یک‌طرفه است.", "Forward-only navigation.")}
              </small>
            )}
          </details>
        )}
      </div>
    </>
  );
}
