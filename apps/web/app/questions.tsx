import { BodyEditor, PairEditor } from "./structured";
import { useRef, useState } from "react";
import {
  Sparkles,
  ClipboardPaste,
  Library,
  Plus,
  ChevronDown,
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
  Undo2,
  PenLine,
  Check as Tick,
} from "lucide-react";
import { aiPrompt } from "../../../packages/exam-engine/import";
import { question, Q, notify } from "../../../packages/shared";
import { num, t } from "../../../packages/i18n";
import { Input, Select, Check, N, choice, readable, rich } from "./common";
import type { Editor } from "./builder";
import AI from "./ai";
export function issue(q: Q, prior?: Q) {
  if (!q.title.trim()) return t("متن سؤال را بنویسید.", "Enter question text.");
  if (q.score < 0.01 || q.score > 100000)
    return t("نمره را بررسی کنید.", "Check points.");
  if (q.media && !/^https:\/\/[^\s]+$/.test(q.media))
    return t("لینک فایل باید با https شروع شود.", "Use an HTTPS media URL.");
  if (q.type === "blank" && q.title.split("___").length > 2)
    return t(
      "در هر سؤال فقط یک جای خالی بگذارید.",
      "Use one blank per question.",
    );
  if (
    q.type === "number" &&
    q.key &&
    !/^[+-]?(?:[0-9۰-۹٠-٩]+(?:[.٫][0-9۰-۹٠-٩]*)?|[.٫][0-9۰-۹٠-٩]+)$/.test(
      q.key.trim(),
    )
  )
    return t("کلید پاسخ باید عدد باشد.", "The key must be numeric.");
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
      new Set(q.items.map((x) => x.trim())).size !== q.items.length ||
      q.key.split(",").length !== q.items.length ||
      new Set(q.key.split(",")).size !== q.items.length ||
      q.key.split(",").some((x) => !x || !q.items[+x]) ||
      (q.type === "match" &&
        (q.options.length !== q.items.length ||
          new Set(q.options.map((x) => x.trim())).size !== q.options.length ||
          q.options.some((x) => !x.trim()))))
  )
    return t(
      "همهٔ ردیف‌ها را پر کنید. عبارت‌ها و پاسخ‌ها نباید تکراری باشند.",
      "Add distinct items and answers to each row.",
    );
  return "";
}
export default function Questions({
  d,
  change,
  bank,
  paste,
  back,
}: Editor & { bank: Q[]; paste: (v: boolean) => void; back: () => void }) {
  const qs = d.questions,
    [selected, pick] = useState(0),
    [mode, modeTo] = useState(qs.length ? "editor" : "ai"),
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
    change({ questions });
    pick(Math.max(index, 0));
    modeTo(questions.length ? "editor" : "ai");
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
    if (x.type === "image") x = { ...x, type: "single" };
    if (x.type === "math")
      x = { ...x, type: "short", title: "$" + x.title + "$" };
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
    modeTo(value === mode && qs.length ? "editor" : value);
  }
  return (
    <>
      <div className="methods entry-methods">
        <button disabled={qs.length >= 150} onClick={() => append(question())}>
          {qs.length ? <Plus /> : <PenLine />}
          {qs.length
            ? t("افزودن سؤال", "Add question")
            : t("نوشتن دستی", "Write manually")}
        </button>
        <button
          aria-pressed={mode === "ai"}
          onClick={() => {
            if (mode !== "ai") switchMode("ai");
          }}
        >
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
      {mode === "editor" && qs.length > 0 && (
        <div className="row fast-import">
          <button
            className="flat"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(aiPrompt());
                notify(t("پرامپت کپی شد", "Prompt copied"));
              } catch {
                switchMode("ai");
              }
            }}
          >
            <Sparkles />
            {t("کپی پرامپت", "Copy prompt")}
          </button>
          <button
            className="flat"
            onClick={async () => {
              switchMode("ai");
              try {
                const text = await navigator.clipboard.readText();
                if (text.trim()) {
                  write(text);
                  paste(true);
                }
              } catch {
                notify(t("پاسخ را داخل کادر بچسبانید.", "Paste into the box."));
              }
            }}
          >
            <ClipboardPaste />
            {t("چسباندن پاسخ", "Paste response")}
          </button>
        </div>
      )}
      {mode === "ai" ? (
        <>
          <AI
            response={buffer}
            write={(val) => {
              write(val);
              paste(!!val.trim());
            }}
            existing={qs.length}
            apply={(list, append) => {
              write("");
              paste(false);
              replace(append ? [...qs, ...list] : list, append ? qs.length : 0);
            }}
          />
          <button className="flat" onClick={() => back()}>
            {t("قبلی", "Back")}
          </button>
          {(qs.length > 0 || !!buffer) && (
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
                  modeTo(qs.length ? "editor" : "ai");
                }
              }}
            >
              {qs.length
                ? t("بازگشت به سؤال‌ها", "Return to questions")
                : t("پاک کردن پاسخ", "Clear response")}
            </button>
          )}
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

                  "code",
                  "order",
                  "match",
                  "file",
                ]}
                on={(type) =>
                  update({
                    type,
                    key: ["order", "match"].includes(type) ? "0,1" : "",
                    items: ["order", "match"].includes(type) ? ["", ""] : [],
                    partial: false,
                    options:
                      type === "match"
                        ? ["", ""]
                        : type === "order"
                          ? []
                          : type === "boolean"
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
            <BodyEditor q={q} update={update} render={rich} />
            {q.type === "boolean" ? (
              <div className="stack">
                <b>{t("پاسخ درست کدام است؟", "Which answer is correct?")}</b>
                <div className="truth-key">
                  {q.options.map((o, j) => (
                    <button
                      key={j}
                      aria-pressed={q.key === String(j)}
                      onClick={() => update({ key: String(j) })}
                    >
                      {q.key === String(j) && <Tick />}
                      {o}
                    </button>
                  ))}
                </div>
              </div>
            ) : choice(q) ? (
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
              <PairEditor q={q} update={update} />
            ) : !["essay", "code", "file"].includes(q.type) ? (
              <Input
                name={t(
                  q.type === "number"
                    ? "عدد درست (اختیاری)"
                    : q.type === "blank"
                      ? "پاسخ جای خالی"
                      : "پاسخ دقیق (خالی برای تصحیح دستی)",
                  q.type === "number"
                    ? "Correct number (optional)"
                    : q.type === "blank"
                      ? "Missing word"
                      : "Exact answer (leave blank for manual grading)",
                )}
                value={q.key}
                on={(key) => update({ key })}
              />
            ) : (
              <p>
                {t(
                  q.type === "file"
                    ? "دانش‌آموز یک تصویر یا PDF تا ۵۰۰ کیلوبایت می‌فرستد. نمره را شما می‌دهید."
                    : q.type === "code"
                      ? "پاسخ در ویرایشگر کد نوشته می‌شود. اجرای کد غیرفعال است و شما نمره می‌دهید."
                      : "پاسخ تشریحی را پس از تحویل نمره دهید.",
                  q.type === "file"
                    ? "Students upload one PDF or image up to 500 KB. Grade manually."
                    : q.type === "code"
                      ? "Students use a code editor. Review manually without running code."
                      : "Grade this answer manually after submission.",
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
                  ["section", "description", "rubric", "explanation"] as const
                ).map((k, j) => (
                  <Input
                    key={k}
                    name={
                      [
                        t("بخش", "Section"),
                        t("توضیح", "Description"),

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
      </div>
    </>
  );
}
