import { useState } from "react";
import {
  Check as Tick,
  Shield,
  ShieldCheck,
  ShieldPlus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Plus,
  ChevronDown,
  CalendarDays,
  Settings2,
  KeyRound,
  GraduationCap,
} from "lucide-react";
import { field, Field, Rule } from "../../../packages/shared";
import { signals } from "../../../packages/guard";
import { t, label, num } from "../../../packages/i18n";
import { Input, Fields, N, Select, Check } from "./common";
import type { Editor } from "./builder";
export function Basics({ d, change }: Editor) {
  return (
    <>
      <section className="panel stack">
        <label>
          {t("عنوان آزمون", "Exam title")}
          <input
            maxLength={140}
            placeholder={t(
              "مثلاً ریاضی پایه نهم، فصل دوم",
              "e.g. Grade 9 · Algebra",
            )}
            value={d.title}
            onChange={(e) => change({ title: e.target.value })}
          />
        </label>
        <div className="grid2">
          <div className="stack">
            <N
              name={t("مدت آزمون (دقیقه)", "Duration (minutes)")}
              min={1}
              value={d.minutes}
              on={(minutes) => change({ minutes })}
            />
            <div className="segment">
              {[15, 30, 45, 60, 90].map((minutes) => (
                <button
                  type="button"
                  aria-pressed={d.minutes === minutes}
                  key={minutes}
                  onClick={() => change({ minutes })}
                >
                  {num(minutes)}
                </button>
              ))}
            </div>
          </div>
          <N
            name={t("دفعات مجاز شرکت", "Attempts per student")}
            min={1}
            value={d.attempts}
            on={(attempts) => change({ attempts })}
          />
        </div>
        <Input
          type="area"
          name={t("توضیح کوتاه (اختیاری)", "Short description (optional)")}
          value={d.description}
          on={(description) => change({ description })}
        />
      </section>
      <section className="panel folds">
        <details>
          <summary>
            <CalendarDays />
            {t("زمان‌بندی", "Schedule")}
            <small>
              {d.start || d.end
                ? t("زمان‌دار", "Scheduled")
                : t("پس از انتشار", "On publication")}
            </small>
            <ChevronDown />
          </summary>
          <div className="grid2">
            {(["start", "end"] as const).map((k) => (
              <Input
                key={k}
                type="datetime-local"
                name={k === "start" ? t("شروع", "Start") : t("پایان", "End")}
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
                on={(v) => change({ [k]: v ? Date.parse(v) / 1000 : 0 })}
              />
            ))}
            <N
              name={t(
                "مهلت ورود پس از شروع (دقیقه، ۰ آزاد)",
                "Late entry (minutes, 0 unlimited)",
              )}
              value={d.late}
              on={(late) => change({ late })}
            />
            <small>
              {t("منطقهٔ زمانی مرورگر", "Local timezone")} ·{" "}
              {Intl.DateTimeFormat().resolvedOptions().timeZone}
            </small>
          </div>
        </details>
        <details>
          <summary>
            <KeyRound />
            {t("دسترسی و ظرفیت", "Access and capacity")}
            <small>
              {d.private ? t("خصوصی", "Private") : t("لینک شرکت", "Share link")}
            </small>
            <ChevronDown />
          </summary>
          <div className="stack">
            <Check
              name={t(
                "فقط با دعوت‌نامه یک‌بارمصرف",
                "Single-use invitations only",
              )}
              value={d.private}
              on={(v) => change({ private: v })}
            />
            <Check
              name={t("ورود به حساب الزامی باشد", "Require an account")}
              value={d.account}
              on={(account) => change({ account })}
            />
            <Check
              name={t(
                "اتاق انتظار با تأیید معلم",
                "Waiting room with teacher admission",
              )}
              value={d.waiting}
              on={(waiting) => change({ waiting })}
            />
            <div className="grid2">
              <Input
                name={t("رمز آزمون (اختیاری)", "Exam password (optional)")}
                type="password"
                value={d.password}
                on={(password) => change({ password })}
              />
              <N
                name={t("ظرفیت (۰ بدون محدودیت)", "Capacity (0 unlimited)")}
                value={d.capacity}
                on={(capacity) => change({ capacity })}
              />
            </div>
            <Input
              type="area"
              name={t(
                "مقادیر مجاز برای فیلد اول فرم، هر خط یک مقدار",
                "Allowed first field values, one per line",
              )}
              value={d.whitelist}
              on={(whitelist) => change({ whitelist })}
            />
          </div>
        </details>
        <details>
          <summary>
            <Settings2 />
            {t("نمایش و حرکت بین سؤال‌ها", "Question navigation")}
            <small>
              {d.all ? t("همه با هم", "All") : t("یکی‌یکی", "One at a time")}
            </small>
            <ChevronDown />
          </summary>
          <div className="stack">
            <fieldset
              className="stack"
              disabled={d.questions.some((q) => q.when || q.seconds)}
            >
              {d.questions.some((q) => q.when || q.seconds) && (
                <small>
                  {t(
                    "زمان یا شرط اختصاصی سؤال‌ها نیاز به مسیر یک‌طرفه دارد.",
                    "Timed questions and branching require forward-only mode.",
                  )}
                </small>
              )}
              <Check
                name={t("اجازه بازگشت", "Allow back navigation")}
                value={d.back}
                on={(back) => change({ back, all: back && d.all })}
              />
              {d.back && (
                <Check
                  name={t("همهٔ سؤال‌ها در یک صفحه", "Show all on one page")}
                  value={d.all}
                  on={(all) => change({ all })}
                />
              )}
            </fieldset>
            <Check
              name={t(
                "اجازه رد کردن سؤالات اختیاری",
                "Allow skipping optional questions",
              )}
              value={d.skip}
              on={(skip) => change({ skip })}
            />
            <Check
              name={t("امکان علامت‌گذاری برای مرور", "Allow review flags")}
              value={d.review}
              on={(review) => change({ review })}
            />
            <Input
              type="area"
              name={t("دستورالعمل دانش‌آموز", "Student instructions")}
              value={d.instructions}
              on={(instructions) => change({ instructions })}
            />
          </div>
        </details>
        <details>
          <summary>
            <GraduationCap />
            {t("نمره و کارنامه", "Grading and results")}
            <small>
              {d.release
                ? t("فوری", "Immediate")
                : t("با تأیید شما", "On release")}
            </small>
            <ChevronDown />
          </summary>
          <div className="stack">
            <Check
              name={t("نمایش فوری نمره", "Immediate scores")}
              value={d.release}
              on={(release) => change({ release })}
            />
            <Check
              name={t(
                "نمایش پاسخ صحیح در کارنامه",
                "Show correct answers with results",
              )}
              value={d.showKey}
              on={(showKey) => change({ showKey })}
            />
            <Check
              name={t("نمایش توضیح پاسخ", "Show explanations")}
              value={d.showExplanation}
              on={(showExplanation) => change({ showExplanation })}
            />
            <Check
              name={t("نمایش بازخورد معلم", "Show feedback")}
              value={d.showFeedback}
              on={(showFeedback) => change({ showFeedback })}
            />
            <N
              name={t("درصد قبولی", "Passing percentage")}
              value={d.pass}
              on={(pass) => change({ pass })}
            />
            <Input
              name={t("پیام پایان آزمون", "Completion message")}
              value={d.completion}
              on={(completion) => change({ completion })}
            />
            <N
              name={t(
                "حذف خودکار پاسخ‌ها و نمرات پس از چند روز؟ (۰ غیرفعال)",
                "Days until answers and grades are erased (0 disabled)",
              )}
              value={d.retention}
              on={(retention) => change({ retention })}
            />
            {!!d.retention && (
              <div className="error">
                {t(
                  "حذف غیرقابل بازگشت است. پیش از موعد گزارش بگیرید.",
                  "Deletion is permanent. Export before expiry.",
                )}
              </div>
            )}
          </div>
        </details>
      </section>
    </>
  );
}
const rule = (action = "log", prevent = false): Rule => ({
  action,
  limit: 1,
  grace: 0,
  cooldown: 3,
  severity: "normal",
  message: "",
  prevent,
});
export function Protection({ d, change }: Editor) {
  const sets = [
    {},
    {
      hidden: rule("warn"),
      paste: rule("warn", true),
      offline: rule(),
      online: rule(),
    },
    {
      hidden: rule("flag"),
      fullscreen: rule("warn"),
      copy: rule("warn", true),
      paste: rule("warn", true),
      contextmenu: rule("log", true),
      reload: rule(),
      concurrent: rule("notify"),
      offline: rule(),
      online: rule(),
    },
  ] as Record<string, Rule>[];
  const [expanded, expand] = useState(false);
  const [choice, pick] = useState(
    sets.findIndex((set) => JSON.stringify(set) === JSON.stringify(d.guard)),
  );
  return (
    <>
      <div className="presets">
        {[Shield, ShieldCheck, ShieldPlus].map((Icon, i) => (
          <button
            key={i}
            aria-pressed={choice === i}
            onClick={() => {
              pick(i);
              change({ guard: sets[i] });
            }}
          >
            <Icon />
            <b>
              {
                [
                  t("بدون نظارت", "Off"),
                  t("معمولی", "Standard"),
                  t("دقیق", "Extended"),
                ][i]
              }
            </b>
            <small>
              {
                [
                  t("بدون ثبت رفتار مرورگر", "No browser monitoring"),
                  t("خروج از صفحه و جای‌گذاری", "Tab changes and paste"),
                  t("تمام‌صفحه و بررسی بیشتر", "Fullscreen and review"),
                ][i]
              }
            </small>
            {choice === i && <Tick />}
          </button>
        ))}
      </div>
      <section className="panel stack">
        <div className="between">
          <h3>
            {t("قوانین فعال", "Enabled rules")} ·{" "}
            {num(Object.keys(d.guard).length)}
          </h3>
        </div>
        <p>
          {t(
            "این موارد قبل از شروع به دانش‌آموز نشان داده می‌شوند. رویداد مرورگر به‌تنهایی دلیل تقلب نیست.",
            "Students see these rules before starting. Browser events alone do not prove cheating.",
          )}
        </p>
        <div className="rule-list">
          {signals
            .filter((k) => expanded || d.guard[k])
            .map((k) => {
              const r = d.guard[k];
              function patch(p: Partial<Rule> | null) {
                const guard = { ...d.guard };
                if (p) guard[k] = { ...r, ...p };
                else delete guard[k];
                pick(-1);
                change({ guard });
              }
              return (
                <div key={k} className="rule">
                  <Check
                    name={label(k)}
                    value={!!r}
                    on={(v) => patch(v ? rule() : null)}
                  />
                  {r && (
                    <details>
                      <summary>
                        {label(r.action)} · {num(r.limit)}
                        <ChevronDown />
                      </summary>
                      <div className="grid2">
                        <Select
                          name={t("اقدام", "Action")}
                          values={[
                            "log",
                            "warn",
                            "confirm",
                            "notify",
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
                          name={t("آستانه (تعداد)", "Threshold")}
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
                          name={t("پیام هشدار", "Warning message")}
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
                            name={t("جلوگیری در مرورگر", "Block in browser")}
                            value={r.prevent}
                            on={(prevent) => patch({ prevent })}
                          />
                        )}
                      </div>
                    </details>
                  )}
                </div>
              );
            })}
        </div>
        <button onClick={() => expand(!expanded)}>
          {expanded
            ? t("فقط قوانین فعال", "Show active rules")
            : t("همهٔ قوانین و تنظیمات", "Customize all rules")}
          <ChevronDown />
        </button>
      </section>
    </>
  );
}
export function Registration({ d, change }: Editor) {
  const fs = d.fields;
  function move(i: number, j: number) {
    const fields = fs.slice();
    fields.splice(j, 0, ...fields.splice(i, 1));
    change({ fields });
  }
  return (
    <>
      <section className="panel stack">
        <h3>{t("افزودن به فرم", "Add to form")}</h3>
        <div className="row">
          {[
            [t("نام و نام خانوادگی", "Full name"), "text"],
            [t("شماره دانش‌آموزی", "Student ID"), "text"],
            [t("کلاس", "Class"), "text"],
            [t("گروه", "Group"), "text"],
            [t("شماره صندلی", "Seat number"), "number"],
            [t("ایمیل", "Email"), "email"],
            [t("تلفن", "Phone"), "tel"],
            [t("فیلد دلخواه", "Custom"), "text"],
          ].map(([label, type], i) => (
            <button
              key={label}
              disabled={fs.length >= 30}
              onClick={() =>
                change({
                  fields: [
                    ...fs,
                    { ...field(), label: i === 7 ? "" : label, type },
                  ],
                })
              }
            >
              <Plus />
              {label}
            </button>
          ))}
        </div>
        <small>
          {t(
            "در ورود مهمان، اولین فیلد برای تشخیص تکرار استفاده می‌شود. از یک شناسهٔ متمایز استفاده کنید.",
            "The first field identifies guests. Use a distinct identifier.",
          )}
        </small>
      </section>
      {fs.map((f, i) => {
        function update(p: Partial<Field>) {
          change({ fields: fs.map((x, j) => (i === j ? { ...f, ...p } : x)) });
        }
        return (
          <section className="panel stack" key={i}>
            <div className="between">
              <b>
                {t("فیلد ", "Field ")}
                {num(i + 1)}
              </b>
              <div className="row">
                <button
                  disabled={!i}
                  aria-label="Up"
                  onClick={() => move(i, i - 1)}
                >
                  <ArrowUp />
                </button>
                <button
                  disabled={i === fs.length - 1}
                  aria-label="Down"
                  onClick={() => move(i, i + 1)}
                >
                  <ArrowDown />
                </button>
                <button
                  aria-label="Remove"
                  onClick={() =>
                    change({ fields: fs.filter((_, j) => i !== j) })
                  }
                >
                  <Trash2 />
                </button>
              </div>
            </div>
            <div className="grid2">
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
                  "radio",
                  "checkbox",
                ]}
                value={f.type}
                on={(type) => update({ type })}
              />
            </div>
            {["radio", "checkbox", "select"].includes(f.type) && (
              <Input
                name={t("گزینه‌ها با جداکنندهٔ |", "Options separated by |")}
                value={f.options}
                on={(options) => update({ options })}
              />
            )}
            <div className="row">
              <Check
                name={t("الزامی", "Required")}
                value={f.required}
                on={(required) => update({ required })}
              />
              <Check
                name={t("مقدار یکتا", "Unique value")}
                value={f.unique}
                on={(unique) => update({ unique })}
              />
            </div>
            <details>
              <summary>
                {t("توضیح و مقدار پیش‌فرض", "Hints and defaults")}
              </summary>
              <div className="grid2">
                <Input
                  name={t("مثال", "Example")}
                  value={f.placeholder}
                  on={(placeholder) => update({ placeholder })}
                />
                <Input
                  name={t("راهنما", "Hint")}
                  value={f.hint}
                  on={(hint) => update({ hint })}
                />
                <Input
                  name={t("مقدار پیش‌فرض", "Default")}
                  value={f.initial || ""}
                  on={(initial) => update({ initial })}
                />
              </div>
            </details>
          </section>
        );
      })}
      <section className="panel stack">
        <h3>{t("پیش‌نمایش فرم", "Form preview")}</h3>
        <Fields fields={fs} />
      </section>
    </>
  );
}
