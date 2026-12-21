import { rule, presets } from "../../../packages/exam-engine/presets";
import { useState } from "react";
import {
  Check as Tick,
  Shield,
  ShieldCheck,
  ShieldPlus,
  ShieldAlert,
  Shuffle,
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
            name={t(
              "هر نفر چند بار می‌تواند شرکت کند؟",
              "Attempts per student",
            )}
            min={1}
            value={d.attempts}
            on={(attempts) => change({ attempts })}
          />
        </div>
        <details className="extra">
          <summary>
            {t(
              "توضیح برای دانش‌آموز (اختیاری)",
              "Note for students (optional)",
            )}
            <ChevronDown />
          </summary>
          <Input
            type="area"
            name={t("متن صفحهٔ شروع", "Short description (optional)")}
            value={d.description}
            on={(description) => change({ description })}
          />
        </details>
      </section>
      <section className="panel folds">
        <details>
          <summary>
            <CalendarDays />
            {t("چه زمانی برگزار شود؟", "Schedule")}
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
                "تا چند دقیقه بعد از شروع می‌توان وارد شد؟ (۰ یعنی نامحدود)",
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
            {t("چه کسانی شرکت کنند؟", "Access and capacity")}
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
                "فقط این افراد مجازند (اختیاری، پاسخ اولین سؤال فرم را برای هر نفر در یک خط بنویسید)",
                "Allowed first field values, one per line",
              )}
              value={d.whitelist}
              on={(whitelist) => change({ whitelist })}
            />
          </div>
        </details>
        <details className="layout-rules">
          <summary>
            <Shuffle />
            {t("چیدمان سؤالات", "Question order")}
            <small>
              {d.sample
                ? num(d.sample) + t(" تصادفی", " sampled")
                : d.shuffle || d.shuffleOptions
                  ? t("تصادفی", "Random")
                  : t("ثابت", "Fixed")}
            </small>
            <ChevronDown />
          </summary>
          {d.questions.some((q) => !!q.when) ? (
            <p>
              {t(
                "سؤال شرطی دارید. ترتیب سؤال‌ها باید ثابت بماند.",
                "Conditional questions require a fixed order.",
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
              <Check
                name={t(
                  "به هر دانش‌آموز فقط بخشی از سؤال‌ها را بده",
                  "Sample a subset for each student",
                )}
                value={d.sample > 0}
                on={(on) =>
                  change({
                    sample: on ? Math.min(5, d.questions.length || 5) : 0,
                  })
                }
              />
              {!!d.sample && (
                <>
                  <N
                    name={t("تعداد سؤال برای هر نفر", "Questions per student")}
                    value={d.sample}
                    min={1}
                    on={(sample) => change({ sample })}
                  />
                  <small>
                    {t("در مرحلهٔ سؤال‌ها حداقل ", "Add at least ")}
                    {num(d.sample)}
                    {t(" سؤال وارد کنید.", " questions in the questions step.")}
                  </small>
                </>
              )}
            </div>
          )}
        </details>
        <details>
          <summary>
            <Settings2 />
            {t("نمایش سؤال‌ها", "Question navigation")}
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
                name={t(
                  "دانش‌آموز بتواند به سؤال قبلی برگردد",
                  "Allow back navigation",
                )}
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
                "بتواند بدون پاسخ به سؤال بعدی برود",
                "Allow skipping optional questions",
              )}
              value={d.skip}
              on={(skip) => change({ skip })}
            />
            {d.back && !d.all && (
              <Check
                name={t(
                  "بتواند سؤال‌ها را برای مرور نشان کند",
                  "Allow review flags",
                )}
                value={d.review}
                on={(review) => change({ review })}
              />
            )}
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
export function Protection({ d, change }: Editor) {
  const sets = presets();
  const [expanded, expand] = useState(false);
  const [choice, pick] = useState(
    Object.keys(d.guard).length === 0
      ? 0
      : sets.findIndex(
          (set) => JSON.stringify(set) === JSON.stringify(d.guard),
        ),
  );
  return (
    <>
      <div className="presets levels">
        {[Shield, ShieldCheck, ShieldPlus, ShieldAlert].map((Icon, i) => (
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
                  t("ظالمانه", "Ruthless"),
                ][i]
              }
            </b>
            <small>
              {
                [
                  t("بدون ثبت رفتار مرورگر", "No browser monitoring"),
                  t("خروج از صفحه و جای‌گذاری", "Tab changes and paste"),
                  t("تمام‌صفحه و بررسی بیشتر", "Fullscreen and review"),
                  t("هر ۱۵ قانون با هشدار", "All 15 rules with warnings"),
                ][i]
              }
            </small>
            {choice === i && <Tick />}
          </button>
        ))}
      </div>
      <section className="panel stack">
        <h3>
          {choice === 0
            ? t("مناسب تمرین در خانه", "For practice")
            : choice === 1
              ? t("مناسب آزمون کلاسی", "For a class quiz")
              : choice === 2
                ? t("مناسب آزمون رسمی", "For a formal exam")
                : choice === 3
                  ? t("هر ۱۵ قانون روشن است", "All 15 rules enabled")
                  : t("قوانین دلخواه شما", "Custom rules")}
        </h3>
        <p>
          {choice === 0
            ? t(
                "دانش‌آموز می‌تواند بین صفحه‌ها جابه‌جا شود. فعالیت مرورگر ثبت نمی‌شود.",
                "Students can switch tabs. Browser activity is not logged.",
              )
            : choice === 1
              ? t(
                  "با خروج از صفحه به دانش‌آموز هشدار می‌دهیم. چسباندن متن بسته است و قطع و وصل اینترنت ثبت می‌شود.",
                  "Tab changes trigger a warning, pasting is blocked and connection changes are logged.",
                )
              : choice === 2
                ? t(
                    "علاوه بر بررسی اتصال، کپی و چسباندن بسته می‌شود. خروج از صفحه، باز کردن هم‌زمان و خروج از تمام‌صفحه ثبت می‌شود.",
                    "Checks connections, tab changes, concurrent sessions and fullscreen exits. Copy and paste are blocked.",
                  )
                : choice === 3
                  ? t(
                      "تغییر صفحه، کپی و چسباندن، میان‌برها، وضعیت اینترنت و ورود هم‌زمان بررسی می‌شوند. از اولین بار هشدار می‌دهیم. آزمون خودکار قفل یا تحویل نمی‌شود.",
                      "All signals are monitored with first-event warnings. No automatic locking or submission.",
                    )
                  : t(
                      "فقط مواردی که روشن کرده‌اید ثبت می‌شوند.",
                      "Only enabled events are logged.",
                    )}
        </p>
        {choice !== 0 && (
          <small>
            {t(
              "قوانین قبل از شروع نمایش داده می‌شوند. هر هشدار لزوماً به معنی تقلب نیست.",
              "Students see rules before starting. Alerts alone do not prove cheating.",
            )}
          </small>
        )}
        {expanded && (
          <div className="rule-list">
            {signals.map((k) => {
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
                    on={(v) => patch(v ? rule("warn") : null)}
                  />
                  {r && (
                    <details>
                      <summary>
                        {label(r.action)} · {num(r.limit)}
                        <ChevronDown />
                      </summary>
                      <div className="grid2">
                        <Select
                          name={t("چه اتفاقی بیفتد؟", "Action")}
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
                          name={t("اهمیت رویداد", "Severity")}
                          values={["low", "normal", "high"]}
                          value={r.severity}
                          on={(severity) => patch({ severity })}
                        />
                        <N
                          name={t("بعد از چند بار؟", "Threshold")}
                          value={r.limit}
                          on={(limit) => patch({ limit })}
                        />
                        <N
                          name={t("فاصله بین دو ثبت (ثانیه)", "Cooldown (s)")}
                          value={r.cooldown}
                          on={(cooldown) => patch({ cooldown })}
                        />
                        <N
                          name={t(
                            "چند ثانیهٔ اول نادیده گرفته شود؟",
                            "Initial grace (s)",
                          )}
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
        )}
        <button aria-expanded={expanded} onClick={() => expand(!expanded)}>
          {expanded
            ? t("بستن تنظیمات", "Hide settings")
            : t("تنظیم جداگانهٔ قوانین", "Customize all rules")}
          <ChevronDown />
        </button>
      </section>
    </>
  );
}
export function Registration({ d, change }: Editor) {
  const fs = d.fields;
  const [selected, select] = useState(-1);
  function move(i: number, j: number) {
    const fields = fs.slice();
    fields.splice(j, 0, ...fields.splice(i, 1));
    change({ fields });
    select(j);
  }
  return (
    <>
      <section className="panel stack">
        <h3>{t("چه اطلاعاتی لازم دارید؟", "Add to form")}</h3>
        <div className="row">
          {[
            [t("نام و نام خانوادگی", "Full name"), "text"],
            [t("شماره دانش‌آموزی", "Student ID"), "text"],
            [t("کلاس", "Class"), "text"],
            [t("گروه", "Group"), "text"],
            [t("شماره صندلی", "Seat number"), "number"],
            [t("ایمیل", "Email"), "email"],
            [t("تلفن", "Phone"), "tel"],
            [t("مورد دلخواه", "Custom"), "text"],
          ].map(([label, type], i) => (
            <button
              key={label}
              disabled={
                fs.length >= 30 ||
                (i !== 7 && fs.some((f) => f.label === label))
              }
              onClick={() => {
                select(i === 7 ? fs.length : -1);
                change({
                  fields: [
                    ...fs,
                    { ...field(), label: i === 7 ? "" : label, type },
                  ],
                });
              }}
            >
              <Plus />
              {label}
            </button>
          ))}
        </div>
        <small>
          {t(
            "اگر دو دانش‌آموز هم‌نام دارید، شماره دانش‌آموزی را به ابتدای فرم ببرید تا از هم تشخیص داده شوند.",
            "The first field identifies guests. Use a distinct identifier.",
          )}
        </small>
      </section>
      {fs.map((f, i) => {
        function update(p: Partial<Field>) {
          change({ fields: fs.map((x, j) => (i === j ? { ...f, ...p } : x)) });
        }
        return (
          <section className="panel stack field-row" key={i}>
            <div className="between">
              <button
                className="flat"
                onClick={() => select(selected === i ? -1 : i)}
                aria-expanded={selected === i}
              >
                <ChevronDown />
                {num(i + 1)}. {f.label || t("مورد دلخواه", "Custom")}{" "}
                {f.required ? " *" : ""}
              </button>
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
                  aria-label={t("حذف از فرم", "Remove field")}
                  onClick={() => {
                    select(-1);
                    change({ fields: fs.filter((_, j) => i !== j) });
                  }}
                >
                  <Trash2 />
                </button>
              </div>
            </div>
            {selected === i && (
              <>
                <div className="grid2">
                  <Input
                    name={t("عنوان روی فرم", "Label")}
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
                    name={t(
                      "گزینه‌ها را با | جدا کنید، مثل الف|ب|ج",
                      "Options separated by |",
                    )}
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
                    name={t(
                      "دو نفر نتوانند پاسخ یکسان وارد کنند",
                      "Unique value",
                    )}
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
                <button onClick={() => select(-1)} disabled={!f.label.trim()}>
                  {t("انجام شد", "Done")}
                </button>
              </>
            )}
          </section>
        );
      })}
      <section className="panel stack">
        <h3>{t("فرم از دید دانش‌آموز", "Form preview")}</h3>
        {fs.length ? (
          <Fields fields={fs} />
        ) : (
          <p>{t("بدون دریافت اطلاعات", "No personal fields")}</p>
        )}
      </section>
    </>
  );
}
