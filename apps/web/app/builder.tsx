import { useEffect, useRef, useState } from "react";
import {
  Plus,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  GripVertical,
} from "lucide-react";
import {
  api,
  blank,
  Draft,
  Exam,
  field,
  question,
  Q,
  Rule,
  warn,
  notify,
} from "../../../packages/shared";
import { signals } from "../../../packages/guard";
import { t, num, label } from "../../../packages/i18n";
import { Input, Select, Check, N, Fields, Answer, choice } from "./common";
export default function Builder({
  exam,
  bank,
  back,
  published,
}: {
  exam?: Exam;
  bank: Q[];
  back: () => void;
  published: (id: string) => void;
}) {
  const [d, set] = useState(exam?.draft || blank),
    [tab, show] = useState(0),
    [saving, status] = useState(""),
    [busy, wait] = useState(false);
  const id = useRef(exam?.id || ""),
    queue = useRef(Promise.resolve()),
    dirty = useRef(false),
    drag = useRef(0);
  function change(p: Partial<Draft>) {
    dirty.current = true;
    set({ ...d, ...p });
  }
  function save(op = "draft", exit = false) {
    queue.current = queue.current.then(async () => {
      status(t("ذخیره…", "Saving…"));
      try {
        const res = await api<{ id: string }>(op, { id: id.current, draft: d });
        id.current = res.id;
        status(t("ذخیره شد", "Saved"));
        if (op === "publish") published(res.id);
        else if (exit) back();
      } catch (e) {
        status(t("ذخیره نشد", "Save failed"));
        warn(e);
        wait(false);
      }
    });
  }
  useEffect(() => {
    if (!dirty.current || busy) return;
    const timer = setTimeout(() => save(), 900);
    return () => clearTimeout(timer);
  }, [d, busy]);
  const qs = d.questions,
    fs = d.fields;
  function move<T>(a: T[], i: number, j: number) {
    const list = a.slice();
    if (j >= 0 && j < a.length) list.splice(j, 0, ...list.splice(i, 1));
    return list;
  }
  const tabs = [
    t("سؤالات", "Questions"),
    t("فرم شرکت", "Registration"),
    t("تنظیمات", "Settings"),
    "Guard",
    t("پیش‌نمایش", "Preview"),
  ];
  return (
    <div className="stack">
      <div className="between">
        <button
          disabled={busy}
          onClick={() => {
            wait(true);
            save("draft", true);
          }}
        >
          {t("ذخیره و بازگشت", "Save & exit")}
        </button>
        <small>{saving}</small>
        <button
          className="primary"
          disabled={busy}
          onClick={() => {
            wait(true);
            save("publish");
          }}
        >
          {t("انتشار آزمون", "Publish exam")}
        </button>
      </div>
      <fieldset disabled={busy} className="stack">
        <div className="panel stack">
          <Input
            name={t("عنوان آزمون", "Exam title")}
            value={d.title}
            on={(title) => change({ title })}
          />
          <div className="between">
            <div className="row">
              {tabs.map((s, i) => (
                <button
                  key={i}
                  className={tab === i ? "chosen" : ""}
                  onClick={() => show(i)}
                >
                  {s}
                </button>
              ))}
            </div>
            <b>
              {num(qs.reduce((n, q) => n + q.score, 0))} {t("امتیاز", "pts")}
            </b>
          </div>
        </div>
        {tab === 0 && (
          <>
            {qs.map((q, i) => {
              function update(p: Partial<Q>) {
                change({
                  questions: qs.map((x, j) => (i === j ? { ...q, ...p } : x)),
                });
              }
              return (
                <div
                  className="panel stack"
                  key={i}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() =>
                    change({ questions: move(qs, drag.current, i) })
                  }
                >
                  <div className="between">
                    <div className="row">
                      <span draggable onDragStart={() => (drag.current = i)}>
                        <GripVertical />
                      </span>
                      <b>
                        {t("سؤال", "Question")} {num(i + 1)}
                      </b>
                    </div>
                    <div className="row">
                      <button
                        aria-label="Up"
                        onClick={() =>
                          change({ questions: move(qs, i, i - 1) })
                        }
                      >
                        <ArrowUp />
                      </button>
                      <button
                        aria-label="Down"
                        onClick={() =>
                          change({ questions: move(qs, i, i + 1) })
                        }
                      >
                        <ArrowDown />
                      </button>
                      <button
                        aria-label="Duplicate"
                        onClick={() => change({ questions: [...qs, q] })}
                      >
                        <Copy />
                      </button>
                      <button
                        aria-label="Delete"
                        onClick={() =>
                          change({ questions: qs.filter((_, j) => i !== j) })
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
                          options:
                            type === "boolean"
                              ? [t("درست", "True"), t("نادرست", "False")]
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
                  {choice(q) ? (
                    <>
                      <small>
                        {t("پاسخ درست را علامت بزنید", "Mark correct options")}
                      </small>
                      {q.options.map((o, k) => {
                        const a = q.key ? q.key.split(",") : [],
                          yes = a.includes(String(k));
                        return (
                          <div className="option" key={k}>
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
                              value={o}
                              onChange={(e) =>
                                update({
                                  options: q.options.map((x, l) =>
                                    k === l ? e.target.value : x,
                                  ),
                                })
                              }
                            />
                            {q.options.length > 2 && (
                              <button
                                aria-label="Remove"
                                onClick={() =>
                                  update({
                                    options: q.options.filter(
                                      (_, l) => k !== l,
                                    ),
                                    key: "",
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
                          onClick={() =>
                            update({ options: [...q.options, ""] })
                          }
                        >
                          {t("گزینه بیشتر", "Add option")}
                        </button>
                      )}
                    </>
                  ) : (
                    !["essay", "code", "file"].includes(q.type) && (
                      <Input
                        name={t(
                          "پاسخ دقیق (خالی برای تصحیح دستی)",
                          "Exact answer (leave blank for manual grading)",
                        )}
                        value={q.key}
                        on={(key) => update({ key })}
                      />
                    )
                  )}
                  <Check
                    name={t("پاسخ الزامی", "Required")}
                    value={q.required}
                    on={(required) => update({ required })}
                  />
                  <details>
                    <summary>{t("تنظیمات بیشتر", "More options")}</summary>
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
                    </div>
                  </details>
                </div>
              );
            })}
            <div className="row">
              <button
                className="primary"
                onClick={() => change({ questions: [...qs, question()] })}
              >
                <Plus />
                {t("افزودن سؤال", "Add question")}
              </button>
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value)
                    change({ questions: [...qs, bank[+e.target.value]] });
                }}
              >
                <option value="">
                  {t("بانک سؤالات من", "My question bank")}
                </option>
                {bank.map((q, i) => (
                  <option key={i} value={i}>
                    {q.title}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
        {tab === 1 && (
          <div className="grid2">
            <div className="stack">
              <p>
                {t(
                  "اولین فیلد شناسه شرکت‌کننده است. از شناسه یکتا استفاده کنید.",
                  "First field identifies each guest. Use a unique ID.",
                )}
              </p>
              {fs.map((f, i) => {
                function update(p: Partial<typeof f>) {
                  change({
                    fields: fs.map((x, j) => (i === j ? { ...f, ...p } : x)),
                  });
                }
                return (
                  <div key={i} className="panel stack">
                    <Input
                      name={t("برچسب", "Label")}
                      value={f.label}
                      on={(label) => update({ label })}
                    />
                    <Select
                      name={t("نوع", "Type")}
                      values={[
                        "text",
                        "number",
                        "email",
                        "tel",
                        "date",
                        "select",
                      ]}
                      value={f.type}
                      on={(type) => update({ type })}
                    />
                    {f.type === "select" && (
                      <Input
                        name={t("گزینه‌ها با |", "Options separated by |")}
                        value={f.options}
                        on={(options) => update({ options })}
                      />
                    )}
                    <Input
                      name={t("مثال", "Placeholder")}
                      value={f.placeholder}
                      on={(placeholder) => update({ placeholder })}
                    />
                    <Input
                      name={t("راهنما", "Hint")}
                      value={f.hint}
                      on={(hint) => update({ hint })}
                    />
                    <Check
                      name={t("الزامی", "Required")}
                      value={f.required}
                      on={(required) => update({ required })}
                    />
                    <Check
                      name={t("یکتا", "Unique")}
                      value={f.unique}
                      on={(unique) => update({ unique })}
                    />
                    <div className="row">
                      <button
                        onClick={() => change({ fields: move(fs, i, i - 1) })}
                      >
                        ↑
                      </button>
                      <button
                        onClick={() =>
                          change({ fields: fs.filter((_, j) => j !== i) })
                        }
                      >
                        ×
                      </button>
                    </div>
                  </div>
                );
              })}
              <button
                onClick={() =>
                  change({ fields: [...fs, { ...field(), label: "" }] })
                }
              >
                {t("افزودن فیلد", "Add field")}
              </button>
            </div>
            <div className="panel stack">
              <h3>{tabs[4]}</h3>
              <Fields fields={fs} />
            </div>
          </div>
        )}
        {tab === 2 && (
          <div className="panel grid2">
            {(
              [
                "description",
                "instructions",
                "completion",
                "whitelist",
                "password",
              ] as const
            ).map((k, i) => (
              <Input
                key={k}
                type={k === "password" ? "password" : "area"}
                name={
                  [
                    t("توضیحات", "Description"),
                    t("قوانین", "Instructions"),
                    t("پیام پایان", "Completion message"),
                    t(
                      "شناسه‌های مجاز، هر خط یکی",
                      "Allowed first field values, one per line",
                    ),
                    t("رمز آزمون", "Exam password"),
                  ][i]
                }
                value={d[k]}
                on={(v) => change({ [k]: v })}
              />
            ))}
            {(
              ["minutes", "attempts", "capacity", "sample", "pass"] as const
            ).map((k, i) => (
              <N
                key={k}
                name={
                  [
                    t("زمان (دقیقه)", "Duration (minutes)"),
                    t("تعداد دفعات", "Attempts"),
                    t("ظرفیت (۰ نامحدود)", "Capacity (0 unlimited)"),
                    t("انتخاب تصادفی (۰ همه)", "Sample (0 all)"),
                    t("درصد قبولی", "Pass %"),
                  ][i]
                }
                value={d[k]}
                on={(v) => change({ [k]: v })}
              />
            ))}
            {(["start", "end"] as const).map((k) => (
              <Input
                key={k}
                type="datetime-local"
                name={
                  (k === "start" ? t("شروع", "Start") : t("پایان", "End")) +
                  " · " +
                  Intl.DateTimeFormat().resolvedOptions().timeZone
                }
                value={
                  d[k]
                    ? new Date(
                        (d[k] -
                          new Date(d[k] * 1000).getTimezoneOffset() * 60) *
                          1000,
                      )
                        .toISOString()
                        .slice(0, 16)
                    : ""
                }
                on={(s) => change({ [k]: s ? Date.parse(s) / 1000 : 0 })}
              />
            ))}
            {(
              [
                "waiting",
                "private",
                "account",
                "back",
                "skip",
                "all",
                "shuffle",
                "shuffleOptions",
                "release",
                "showKey",
              ] as const
            ).map((k, i) => (
              <Check
                key={k}
                name={
                  [
                    t("اتاق انتظار با تأیید معلم", "Teacher admission"),
                    t("فقط دعوت‌نامه", "Invitation only"),
                    t("حساب الزامی", "Account required"),
                    t("اجازه بازگشت", "Back navigation"),
                    t("اجازه رد کردن", "Allow skipping"),
                    t(
                      "همه سؤالات (با امکان بازگشت)",
                      "All questions (requires back navigation)",
                    ),
                    t("ترتیب تصادفی", "Shuffle questions"),
                    t("ترتیب تصادفی گزینه‌ها", "Shuffle options"),
                    t("نمایش فوری نمره", "Immediate scores"),
                    t("نمایش کلید با کارنامه", "Show key with grades"),
                  ][i]
                }
                value={d[k]}
                on={(v) => change({ [k]: v })}
              />
            ))}
          </div>
        )}
        {tab === 3 && (
          <>
            <p>
              {t(
                "رویدادها نشانه‌اند و به تنهایی تقلب را اثبات نمی‌کنند.",
                "Events are signals, never proof of cheating.",
              )}
            </p>
            {signals.map((k) => {
              const r = d.guard[k];
              function patch(p: Partial<Rule>) {
                change({ guard: { ...d.guard, [k]: { ...r, ...p } } });
              }
              return (
                <div className="panel stack" key={k}>
                  <Check
                    name={label(k)}
                    value={!!r}
                    on={(v) => {
                      const guard = { ...d.guard };
                      if (v)
                        guard[k] = {
                          action: "log",
                          limit: 1,
                          cooldown: 3,
                          grace: 0,
                          severity: "normal",
                          message: "",
                          prevent: false,
                        };
                      else delete guard[k];
                      change({ guard });
                    }}
                  />
                  {r && (
                    <div className="grid2">
                      <Select
                        name={t("اقدام", "Action")}
                        values={[
                          "log",
                          "warn",
                          "confirm",
                          "flag",
                          "lock",
                          "submit",
                        ]}
                        value={r.action}
                        on={(action) => patch({ action })}
                      />
                      <Select
                        name={t("شدت", "Severity")}
                        values={["low", "normal", "high"]}
                        value={r.severity}
                        on={(severity) => patch({ severity })}
                      />
                      <N
                        name={t("آستانه", "Threshold")}
                        value={r.limit}
                        on={(limit) => patch({ limit })}
                      />
                      <N
                        name={t("فاصله ثبت (ثانیه)", "Cooldown (s)")}
                        value={r.cooldown}
                        on={(cooldown) => patch({ cooldown })}
                      />
                      <N
                        name={t("مهلت اولیه (ثانیه)", "Initial grace (s)")}
                        value={r.grace}
                        on={(grace) => patch({ grace })}
                      />
                      <Input
                        name={t("پیام", "Message")}
                        value={r.message}
                        on={(message) => patch({ message })}
                      />
                      {[
                        "paste",
                        "copy",
                        "cut",
                        "shortcut",
                        "selectstart",
                        "contextmenu",
                      ].includes(k) && (
                        <Check
                          name={t("جلوگیری", "Prevent")}
                          value={r.prevent}
                          on={(prevent) => patch({ prevent })}
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}
        {tab === 4 && (
          <>
            <h2>{d.title}</h2>
            <p>{d.instructions}</p>
            <Fields fields={fs} />
            {qs.map((q, i) => (
              <Answer
                q={q}
                key={i}
                i={i}
                v={q.key}
                on={() => notify(t("پیش‌نمایش کلید", "Key preview"))}
              />
            ))}
          </>
        )}
      </fieldset>
    </div>
  );
}
