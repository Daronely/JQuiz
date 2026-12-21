import { useEffect, useRef, useState } from "react";
import {
  SlidersHorizontal,
  ShieldCheck,
  ListChecks,
  Contact,
  Send,
  Check,
  ArrowLeft,
  ArrowRight,
  CloudCheck,
  CloudOff,
  LoaderCircle,
  X,
  Eye,
  Clock3,
  Layers3,
} from "lucide-react";
import {
  api,
  requestID,
  blank,
  Draft,
  Exam,
  Q,
  now,
  warn,
  question,
} from "../../../packages/shared";
import { t, num, en, error } from "../../../packages/i18n";
import { Basics, Protection, Registration } from "./settings";
import Questions, { issue } from "./questions";
import { Answer, Fields } from "./common";
export type Editor = { d: Draft; change: (p: Partial<Draft>) => void };
export default function Builder({
  exam,
  bank,
  back,
  published,
}: {
  exam?: Exam;
  bank: Q[];
  back: () => void;
  published: (id: string) => Promise<void>;
}) {
  const [d, set] = useState<Draft>(() =>
    exam
      ? {
          ...blank(),
          ...exam.draft,
          showExplanation: exam.draft.showExplanation ?? exam.draft.showKey,
          guard: { ...exam.draft.guard },
          questions: exam.draft.questions.map((q) => ({
            ...question(),
            ...q,
            ...(q.type === "image"
              ? { type: "single" }
              : q.type === "math"
                ? { type: "short", title: "$" + q.title + "$" }
                : {}),
          })),
        }
      : { ...blank(), questions: [] },
  );
  const [hasPaste, paste] = useState(false),
    [step, jump] = useState(0),
    [saving, status] = useState(exam ? "saved" : "new"),
    [busy, wait] = useState(false),
    [problem, show] = useState(""),
    [preview, peek] = useState(false);
  const id = useRef(exam?.id || ""),
    etag = useRef(exam?.etag),
    creation = useRef(""),
    queue = useRef(Promise.resolve()),
    dirty = useRef(false),
    latest = useRef(d),
    top = useRef<HTMLHeadingElement>(null);
  function change(p: Partial<Draft>) {
    const next = { ...latest.current, ...p };
    latest.current = next;
    dirty.current = true;
    status("pending");
    show("");
    if (next.questions.some((q) => q.when || q.seconds)) {
      next.back = false;
      next.all = false;
    }
    if (next.questions.some((q) => q.when)) {
      next.shuffle = false;
      next.shuffleOptions = false;
      next.sample = 0;
    }
    set(next);
  }
  function save(op = "draft", exit = false) {
    const draft = d;
    queue.current = queue.current.then(async () => {
      status("saving");
      try {
        if (!id.current && !creation.current) creation.current = requestID();
        const res = await api<{ id: string; etag: string }>(op, {
          requestId: id.current ? undefined : creation.current,
          id: id.current,
          etag: etag.current,
          draft,
        });
        id.current = res.id;
        etag.current = res.etag;
        if (latest.current === draft) {
          dirty.current = false;
          status("saved");
        }
        if (op === "publish") await published(res.id);
        else if (exit) back();
      } catch (e) {
        status("failed");
        warn(e);
        show(error(e instanceof Error ? e.message : "server"));
        wait(false);
      }
    });
  }
  useEffect(() => {
    if (!dirty.current || busy) return;
    const timer = setTimeout(() => save(), 850);
    return () => clearTimeout(timer);
  }, [d, busy]);
  useEffect(() => {
    function prevent(e: BeforeUnloadEvent) {
      if (dirty.current || hasPaste) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", prevent);
    return () => window.removeEventListener("beforeunload", prevent);
  }, [hasPaste]);
  const stages = [
    [
      t("تنظیمات اولیه", "Basics"),
      t("مشخصات آزمون", "Exam basics"),
      t(
        "فقط عنوان را بنویسید و زمان را انتخاب کنید. بقیهٔ تنظیمات اختیاری است.",
        "Set a title, duration and access rules.",
      ),
      SlidersHorizontal,
    ],
    [
      t("قوانین و نظارت", "JQuiz Guard"),
      t("قوانین آزمون", "Exam rules"),
      t(
        "سطح نظارت را انتخاب کنید. می‌توانید هر قانون را جداگانه تغییر دهید.",
        "Choose which events to record.",
      ),
      ShieldCheck,
    ],
    [
      t("سؤالات", "Questions"),
      t("طراحی سؤالات", "Write questions"),
      t(
        "پاسخ هوش مصنوعی را بچسبانید یا خودتان سؤال بنویسید.",
        "Write questions or import a set.",
      ),
      ListChecks,
    ],
    [
      t("فرم ورود", "Registration"),
      t("اطلاعات دانش‌آموز", "Student details"),
      t(
        "نام کافی است. اگر لازم است، اطلاعات بیشتری به فرم اضافه کنید.",
        "Ask only for the information you need.",
      ),
      Contact,
    ],
    [
      t("بازبینی و انتشار", "Publish"),
      t("آمادهٔ انتشار؟", "Ready to publish?"),
      t(
        "قبل از انتشار، یک‌بار آزمون را از دید دانش‌آموز ببینید.",
        "Try your exam as a student before publishing.",
      ),
      Send,
    ],
  ] as const;
  function invalid(i: number) {
    if (i === 0) {
      if (!d.title.trim())
        return t("برای آزمون یک عنوان بنویسید.", "Name your exam.");
      if (!Number.isInteger(d.minutes) || d.minutes < 1 || d.minutes > 720)
        return t(
          "مدت آزمون باید بین ۱ تا ۷۲۰ دقیقه باشد.",
          "Set a duration of 1–720 minutes.",
        );
      if (d.end && d.end <= Math.max(now(), d.start))
        return t(
          "پایان را بعد از زمان شروع و زمان فعلی تعیین کنید.",
          "The end must follow the start and current time.",
        );
      if (
        !d.attempts ||
        d.pass > 100 ||
        d.retention > 3650 ||
        [d.capacity, d.attempts, d.late, d.retention].some(
          (n) => !Number.isInteger(n),
        )
      )
        return t(
          "تعداد دفعات، ظرفیت، زمان و درصد قبولی را بررسی کنید.",
          "Check capacity, attempts, dates and pass percentage.",
        );
    }
    if (
      i === 1 &&
      Object.values(d.guard).some(
        (r) =>
          !r.limit || r.limit > 1000 || r.cooldown > 86400 || r.grace > 86400,
      )
    )
      return t(
        "آستانه باید حداقل یک بار باشد و زمان کمتر از یک روز.",
        "Check policy thresholds and durations.",
      );
    if (i === 2) {
      if (hasPaste)
        return t(
          "پاسخ هوش مصنوعی را وارد کنید یا متن آن را پاک کنید.",
          "Import the response or clear the text first.",
        );
      if (d.questions.some((x) => x.when || x.seconds) && (d.back || d.all))
        return t(
          "برای سؤال شرطی یا زمان‌دار، اجازه بازگشت را در مرحله اول بردارید.",
          "Timed questions and branches require forward-only mode.",
        );
      if (!d.questions.length)
        return t("دست‌کم یک سؤال اضافه کنید.", "Add at least one question.");
      if (d.sample > d.questions.length || !Number.isInteger(d.sample))
        return t(
          "در تنظیمات اولیه، تعداد سؤال‌های تصادفی را کمتر کنید یا سؤال بیشتری اضافه کنید.",
          "Check sample size.",
        );
      for (const [j, q] of d.questions.entries()) {
        const err = issue(q, d.questions[j - 1]);
        if (err) return t("سؤال ", "Question ") + num(j + 1) + " · " + err;
      }
    }
    if (i === 3)
      for (const f of d.fields) {
        if (
          !f.label.trim() ||
          (["radio", "checkbox", "select"].includes(f.type) &&
            (!f.options.includes("|") ||
              f.options.split("|").some((o) => !o.trim())))
        )
          return t(
            "عنوان فیلد و گزینه‌های فرم را کامل کنید.",
            "Complete field labels and choices.",
          );
      }
    return "";
  }
  function go(next: number) {
    let msg = "";
    for (let i = 0; i < next; i++) {
      msg = invalid(i);
      if (msg) {
        next = i;
        break;
      }
    }
    show(msg);
    jump(next);
    peek(false);
    window.scrollTo({ top: 0, behavior: "instant" });
    requestAnimationFrame(() => top.current?.focus({ preventScroll: true }));
  }
  function finish() {
    if (step !== 4) return go(step + 1);
    for (let j = 0; j < 4; j++)
      if (invalid(j)) {
        go(4);
        return;
      }
    wait(true);
    save("publish");
  }
  const props = { d, change },
    score = d.questions.reduce((n, q) => n + q.score, 0);
  const Next = en ? ArrowRight : ArrowLeft,
    Prev = en ? ArrowLeft : ArrowRight;
  return (
    <div className="studio">
      <div className="between studio-head">
        <button
          className="flat"
          disabled={busy}
          onClick={() => {
            if (
              hasPaste &&
              !confirm(
                t(
                  "متن واردنشده کنار گذاشته شود؟",
                  "Discard the unused AI response?",
                ),
              )
            )
              return;
            if (!dirty.current && !busy) return back();
            wait(true);
            save("draft", true);
          }}
        >
          <X />
          {t("ذخیره و خروج", "Save & exit")}
        </button>
        <button
          type="button"
          className={"flat save " + saving}
          disabled={busy || saving !== "failed"}
          onClick={() => save()}
        >
          {saving === "saved" ? (
            <>
              <CloudCheck />
              {t("ذخیره شد", "Saved")}
            </>
          ) : saving === "failed" ? (
            <>
              <CloudOff />
              {t("تلاش مجدد", "Retry")}
            </>
          ) : saving === "new" ? (
            t("پیش‌نویس جدید", "New draft")
          ) : (
            <>
              <LoaderCircle className="spin" />
              {t("ذخیره خودکار", "Autosaving")}
            </>
          )}
        </button>
      </div>
      <div className="studio-grid">
        <div className="steps">
          <div className="step-meta">
            <strong>{d.title || t("آزمون جدید", "New exam")}</strong>
            <small>
              {num(d.minutes)} {t("دقیقه", "minutes")} ·{" "}
              {num(d.questions.length)} {t("سؤال", "questions")}
            </small>
          </div>
          <ol>
            {stages.map(([title, , , Icon], i) => (
              <li
                className={i === step ? "present" : i < step ? "past" : ""}
                key={i}
              >
                <button
                  disabled={busy}
                  aria-current={i === step ? "step" : undefined}
                  onClick={() => go(i)}
                  aria-label={title}
                >
                  <span>{i < step ? <Check /> : <Icon />}</span>
                  <b>{title}</b>
                  <em>
                    {
                      [
                        t("تنظیمات", "Basics"),
                        t("نظارت", "Guard"),
                        t("سؤال‌ها", "Questions"),
                        t("فرم", "Form"),
                        t("انتشار", "Publish"),
                      ][i]
                    }
                  </em>
                </button>
              </li>
            ))}
          </ol>
          <div className="meter">
            <div style={{ width: (step + 1) * 20 + "%" }} />
          </div>
        </div>
        <div className="stage">
          <div className="stage-title">
            <div className="counter">
              {t("مرحلهٔ ", "Step ")}
              {num(step + 1)} {t("از", "of")} {num(5)}
            </div>
            <h2 ref={top} tabIndex={-1}>
              {stages[step][1]}
            </h2>
            <p>{stages[step][2]}</p>
          </div>
          {problem && (
            <div role="alert" className="error">
              {problem}
            </div>
          )}
          <fieldset
            disabled={busy}
            className="stack scene questions-stage"
            hidden={step !== 2}
          >
            <Questions
              {...props}
              bank={bank}
              paste={paste}
              back={() => go(1)}
            />
          </fieldset>
          <fieldset
            hidden={step === 2}
            disabled={busy}
            className="stack scene"
            key={step}
          >
            {step === 0 && <Basics {...props} />}
            {step === 1 && <Protection {...props} />}

            {step === 3 && <Registration {...props} />}
            {step === 4 && (
              <>
                {preview ? (
                  <Preview d={d} close={() => peek(false)} />
                ) : (
                  <>
                    <section className="panel stack">
                      <div className="between">
                        <h3>{d.title}</h3>
                        <button onClick={() => peek(true)}>
                          <Eye />
                          {t("پیش‌نمایش تعاملی", "Try exam")}
                        </button>
                      </div>
                      <div className="facts">
                        <span>
                          <Clock3 />
                          {num(d.minutes)} {t("دقیقه", "min")}
                        </span>
                        <span>
                          <ListChecks />
                          {num(d.sample || d.questions.length)}{" "}
                          {t("سؤال", "questions")}
                        </span>
                        <span>
                          <Layers3 />
                          {d.sample
                            ? t("نمونهٔ تصادفی", "Random sample")
                            : num(score) + t(" امتیاز", " pts")}
                        </span>
                      </div>
                      {[
                        d.private
                          ? t("فقط با دعوت‌نامه", "Invitation only")
                          : d.password
                            ? t("با رمز", "Password required")
                            : t("با لینک آزمون", "By exam link"),
                        num(Object.keys(d.guard).length) +
                          t(" قانون فعال", " enabled rules"),
                        num(d.questions.filter((q) => !!q.key).length) +
                          t(" سؤال با تصحیح خودکار", " auto-graded"),
                        d.fields.map((f) => f.label).join("، ") ||
                          t("ناشناس", "Anonymous"),
                      ].map((x, i) => (
                        <div className="summary-line" key={i}>
                          <span>{stages[i][0]}</span>
                          <b>{x}</b>
                          <button className="flat" onClick={() => go(i)}>
                            {t("ویرایش", "Edit")}
                          </button>
                        </div>
                      ))}
                    </section>
                    <div className="notice">
                      {d.release
                        ? t(
                            "کارنامه پس از تحویل قابل مشاهده است.",
                            "Results visible on submission.",
                          )
                        : t(
                            "کارنامه را بعداً از صفحهٔ نتایج منتشر می‌کنید.",
                            "Release results later from the report.",
                          )}
                      {!!exam?.version && (
                        <p>
                          {t(
                            "نسخهٔ جدید فقط برای شروع‌های بعدی است. وضعیت انتشار نمره برای تمام نسخه‌ها تغییر می‌کند.",
                            "New starts use this version. Score visibility applies across versions.",
                          )}
                        </p>
                      )}
                    </div>
                  </>
                )}
              </>
            )}
          </fieldset>
          <div className="stage-foot">
            <button className="primary" onClick={finish} disabled={busy}>
              {step === 4 ? (
                <>
                  <Send />
                  {busy
                    ? t("انتشار…", "Publishing…")
                    : t("انتشار آزمون", "Publish exam")}
                </>
              ) : (
                <>
                  {t("ادامه", "Continue")}
                  <Next />
                </>
              )}
            </button>
            {step > 0 && (
              <button
                className="flat"
                disabled={busy}
                onClick={() => go(step - 1)}
              >
                <Prev />
                {t("قبلی", "Back")}
              </button>
            )}
            <small>
              {step < 4 ? t("بعدی · ", "Next · ") + stages[step + 1][0] : ""}
            </small>
          </div>
        </div>
      </div>
    </div>
  );
}
function Preview({ d, close }: { d: Draft; close: () => void }) {
  const [i, set] = useState(-1),
    [answers, write] = useState<Record<number, string>>({});
  const following = d.questions[i + 1];
  const next = following?.when && answers[i] !== following.when ? i + 2 : i + 1;
  const previous =
    i > 0 &&
    d.questions[i - 1].when &&
    answers[i - 2] !== d.questions[i - 1].when
      ? i - 2
      : i - 1;
  return (
    <div className="stack">
      <div className="between">
        <h3>{d.title}</h3>
        <button onClick={close}>{t("بستن پیش‌نمایش", "Close preview")}</button>
      </div>
      {i < 0 ? (
        <section className="panel stack">
          <p>{d.description}</p>
          <Fields fields={d.fields} />
          <p>{d.instructions}</p>
        </section>
      ) : (
        <Answer
          q={d.questions[i]}
          i={i}
          v={answers[i]}
          on={(v) => write({ ...answers, [i]: v })}
        />
      )}
      <div className="between">
        {i >= 0 && (
          <button onClick={() => set(previous)}>{t("قبلی", "Previous")}</button>
        )}
        <button
          onClick={() => (next >= d.questions.length ? close() : set(next))}
        >
          {i < 0
            ? t("شروع پیش‌نمایش", "Start preview")
            : next >= d.questions.length
              ? t("پایان", "Finish")
              : t("بعدی", "Next")}
        </button>
      </div>
    </div>
  );
}
