import { useEffect, useRef, useState } from "react";
import {
  Flag,
  Wifi,
  WifiOff,
  Clock3,
  CircleCheck,
  Send,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Sparkles,
} from "lucide-react";
import {
  Session,
  User,
  api,
  requestID,
  now,
  notify,
  warn,
  score,
  total,
  percent,
} from "../../../packages/shared";
import { guard } from "../../../packages/guard";
import { en, t, label, num, error, date } from "../../../packages/i18n";
import { Answer, Fields, readable } from "./common";
const tabStorage = {
  getItem(key: string) {
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string) {
    try {
      sessionStorage.setItem(key, value);
    } catch {
      /* Keep the answer in memory */
    }
  },
  removeItem(key: string) {
    try {
      sessionStorage.removeItem(key);
    } catch {
      /* No storage */
    }
  },
};
export default function Student({
  slug,
  user,
  login,
}: {
  slug: string;
  user: User | null;
  login: () => void;
}) {
  const [s, set] = useState<Session>(),
    [err, fail] = useState(""),
    [online, connect] = useState(true),
    [busy, wait] = useState(false),
    [left, tick] = useState(0),
    [a, display] = useState<Record<number, string>>({}),
    [i, select] = useState(0),
    [flags, flag] = useState<number[]>([]),
    [saved, status] = useState(true);
  const [uploads, countUploads] = useState(0);
  const [needs, requireAnswer] = useState<number | null>(null);
  const finalCheck = useRef<HTMLDialogElement>(null);
  const Prev = en ? ChevronLeft : ChevronRight,
    Next = en ? ChevronRight : ChevronLeft;
  const answers = useRef(a),
    rev = useRef(0),
    dirty = useRef(false),
    pending = useRef(false),
    position = useRef(0),
    lost = useRef<{ kind: string; client: number }[]>([]),
    conflict = useRef(false);
  const tab = useRef(""),
    joinId = useRef(""),
    changeId = useRef(""),
    reloaded = useRef(false);
  const base = {
    resume:
      typeof location === "undefined"
        ? ""
        : new URLSearchParams(location.search).get("resume"),
    slug,
    invite:
      typeof location === "undefined"
        ? ""
        : new URLSearchParams(location.search).get("invite"),
  };
  const storage = "jq-" + slug;
  function accept(x: Session, initial = false) {
    if (initial || (x.state === "active" && !active && !dirty.current)) {
      let v = x.answers || {};
      const temp = tabStorage.getItem(storage);
      if (temp && x.state === "active") {
        const b = JSON.parse(temp);
        if (b.start === x.started && b.rev === x.revision) {
          v = b.a;
          dirty.current = true;
          status(false);
        }
      }
      answers.current = v;
      display(v);
      select(x.cursor || 0);
      position.current = x.cursor || 0;
      rev.current = x.revision || 0;
    }
    if (x.state === "done") {
      notify("");
      tabStorage.removeItem(storage + "-flags");
      flag([]);
      tabStorage.removeItem(storage);
      dirty.current = false;
      if (document.fullscreenElement) void document.exitFullscreen();
    }
    tick(Math.max(0, x.deadline - now()));
    set(x);
    connect(navigator.onLine);
  }
  function load(again = false) {
    fail("");
    api<Session>("access", { ...base, again })
      .then((x) => accept(x, true))
      .catch((e) => (e.message === "login" ? login() : fail(error(e.message))));
  }
  useEffect(() => {
    const stored = tabStorage.getItem(storage + "-flags");
    if (stored) flag(JSON.parse(stored));
    tab.current = requestID();
    joinId.current = requestID();
    load();
  }, []);
  async function sync(op = "pulse", cursor = position.current) {
    if (pending.current || conflict.current) return;
    pending.current = true;
    const snapshot = answers.current;
    try {
      if (!changeId.current) changeId.current = requestID();
      const x = await api<Session>(op, {
        from: position.current,
        changeId: changeId.current,
        clientId: tab.current,
        slug,
        revision: rev.current,
        answers: op === "pulse" ? undefined : snapshot,
        cursor,
      });
      if (x.action) {
        if (["lock", "submit"].includes(x.action))
          accept(await api<Session>("pulse", { slug }));
        if (x.action === "warn")
          notify(s?.exam.guard.concurrent?.message || label("concurrent"));
        if (x.action === "confirm") alert(label("concurrent"));
        return;
      }
      if (
        x.state === "active" &&
        !x.exam.back &&
        x.cursor > position.current &&
        (op === "pulse" ||
          x.revision > rev.current + 1 ||
          cursor === position.current)
      ) {
        dirty.current = false;
        tabStorage.removeItem(storage);
        changeId.current = "";
        status(true);
        accept(x, true);
        notify(t("زمان سؤال تمام شد.", "Question time expired."));
        return;
      }
      if (op !== "pulse" && x.state === "active") {
        changeId.current = "";
        rev.current = x.revision;
        // A free-navigation student can already be on another question while a save is in flight.
        const moved = x.exam.back && x.exam.skip && cursor !== position.current;
        if (!moved) {
          position.current = x.cursor;
          select(x.cursor);
        }
        if (!moved && snapshot === answers.current) {
          dirty.current = false;
          status(true);
          tabStorage.removeItem(storage);
        } else
          tabStorage.setItem(
            storage,
            JSON.stringify({
              a: answers.current,
              rev: x.revision,
              start: x.started,
            }),
          );
      }
      accept(x);
    } catch (e) {
      if (e instanceof Error && e.message === "login") login();
      else if (e instanceof Error && ["gone", "conflict"].includes(e.message)) {
        conflict.current = true;
        fail(error(e.message));
      } else if (e instanceof Error && e.message === "network") connect(false);
      else warn(e);
    } finally {
      pending.current = false;
    }
  }
  const active = s?.state === "active";
  useEffect(() => {
    if (active && s.exam.review !== false)
      tabStorage.setItem(storage + "-flags", JSON.stringify(flags));
  }, [flags, active]);
  useEffect(() => {
    if (active) {
      document
        .querySelector(".student-strip .primary")
        ?.scrollIntoView({ block: "nearest", inline: "center" });
    }
  }, [active, i]);
  useEffect(() => {
    function unsaved(e: BeforeUnloadEvent) {
      if (active && dirty.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", unsaved);
    return () => window.removeEventListener("beforeunload", unsaved);
  }, [active]);
  useEffect(() => {
    if (!s || s.state === "form" || s.state === "done") return;
    let n = 0;
    const timer = setInterval(() => {
      tick(Math.max(0, s.deadline - now()));
      if (active && dirty.current) void sync("save");
      else if (
        ++n % 5 === 0 ||
        s.deadline <= now() ||
        (s.questionDeadline && s.questionDeadline <= now())
      )
        void sync();
    }, 1000);
    let listening = true;
    function signal(kind: string, client = Date.now()) {
      if (!navigator.onLine) {
        connect(false);
        if (kind === "offline" && s?.exam.guard.offline?.action === "warn")
          notify(s.exam.guard.offline.message || label(kind));
        if (lost.current.length < 100) lost.current.push({ kind, client });
        return;
      }
      api<{ action: string }>("event", { slug, kind, client })
        .then((x) => {
          if (!listening) return;
          const message = s?.exam.guard[kind]?.message || label(kind);
          if (x.action === "confirm") alert(message);
          if (x.action === "warn" && kind !== "offline") notify(message);
          if (["lock", "submit"].includes(x.action)) void sync();
        })
        .catch(() => connect(false));
    }
    const stop = active ? guard(s.exam.guard, signal) : () => {};
    function reconnect() {
      lost.current.splice(0).forEach((x) => signal(x.kind, x.client));
      void sync(dirty.current ? "save" : "pulse");
    }
    function offline() {
      connect(false);
    }
    window.addEventListener("online", reconnect);
    window.addEventListener("offline", offline);
    if (
      active &&
      !reloaded.current &&
      s.exam.guard.reload &&
      (
        performance.getEntriesByType(
          "navigation",
        )[0] as PerformanceNavigationTiming
      )?.type === "reload"
    ) {
      reloaded.current = true;
      signal("reload");
    }
    return () => {
      listening = false;
      clearInterval(timer);
      stop();
      window.removeEventListener("online", reconnect);
      window.removeEventListener("offline", offline);
    };
  }, [s?.state, s?.deadline, s?.cursor, s?.questionDeadline]);
  if (err)
    return (
      <div className="panel narrow stack">
        {err}
        <button onClick={() => location.reload()}>
          {t("تلاش مجدد", "Retry")}
        </button>
      </div>
    );
  if (!s) return <div className="skeleton" />;
  const d = s.exam,
    qs = s.questions || [],
    last =
      i === qs.length - 1 ||
      (s.finalWhen !== undefined && a[i] !== s.finalWhen),
    all = d.all && d.back,
    visibleCount = qs.length - (last && i < qs.length - 1 ? 1 : 0);
  function complete(j: number) {
    const value = a[j]?.trim();
    if (!value) return false;
    return (
      !qs[j]?.items?.length ||
      !["match", "order"].includes(qs[j].type) ||
      !value.split(",").includes("")
    );
  }
  const answered = qs.filter((_, k) => k < visibleCount && complete(k)).length;
  const missing = qs.findIndex(
    (q, j) =>
      j < visibleCount &&
      (d.back || j >= i) &&
      (!d.skip || q.required) &&
      !complete(j),
  );
  function pointTo(j: number) {
    requireAnswer(j);
    if (all)
      document
        .getElementById("answer-" + j)
        ?.scrollIntoView({ block: "center" });
    else if (i !== j) void navigate(j);
  }
  if (s.state === "form")
    return (
      <form
        className="panel stack narrow enter-exam"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          wait(true);
          try {
            if (d.guard.fullscreen && document.fullscreenEnabled)
              await document.documentElement
                .requestFullscreen()
                .catch(() => {});
            const x = await api<Session>("join", {
              ...base,
              joinId: joinId.current,
              person: d.fields.map((_, j) => f.getAll("f" + j).join("|")),
              password: f.get("password"),
            });
            accept(x, true);
            joinId.current = requestID();
          } catch (e) {
            warn(e);
          } finally {
            wait(false);
          }
        }}
      >
        <div className="welcome-art" aria-hidden="true" />
        <h2>{d.title}</h2>
        {d.description && <p>{d.description}</p>}
        {!d.back && (
          <p className="notice">
            {t(
              "در این آزمون امکان بازگشت وجود ندارد. پس از پایان زمان یک سؤال، به‌طور خودکار وارد سؤال بعدی می‌شوید.",
              "You cannot go back. Timed questions advance automatically.",
            )}
          </p>
        )}
        <div className="facts row">
          <span>
            <BookOpen />
            {num(s.count)} {t("سؤال", "questions")}
          </span>
          <span>
            <Clock3 />
            {num(d.minutes)} {t("دقیقه", "minutes")}
          </span>
        </div>
        {!!d.start && <p>{date(d.start)}</p>}
        {d.account && !user ? (
          <button type="button" onClick={login}>
            {t("ورود به حساب", "Sign in")}
          </button>
        ) : (
          <>
            <Fields fields={d.fields} />
            {s.protected && (
              <label>
                {t("رمز آزمون", "Exam password")}
                <input name="password" type="password" required />
              </label>
            )}
            {d.instructions && <p>{d.instructions}</p>}
            {Object.keys(d.guard).length > 0 && (
              <div className="notice">
                <b>{t("قوانین این آزمون", "Exam rules")}</b>
                <p>
                  {t(
                    "موارد زیر ثبت می‌شوند. محتوای کلیپ‌بورد خوانده نمی‌شود.",
                    "The following events are logged. Clipboard content is never read.",
                  )}
                </p>
                <p>
                  {Object.entries(d.guard)
                    .filter(([, r]) => r.prevent)
                    .map(([k]) => label(k))
                    .join(t("، ", ", "))}
                  {Object.values(d.guard).some((r) => r.prevent) &&
                    t(" مجاز نیست.", " not allowed.")}
                </p>
                <details className="disclosure">
                  <summary>
                    {t("جزئیات قوانین", "View rules")} ·{" "}
                    {num(Object.keys(d.guard).length)}
                  </summary>
                  {Object.entries(d.guard).map(([k, r]) => (
                    <div key={k} className="guard-line">
                      <span>{label(k)}</span>
                      <b>
                        {r.prevent ? t("ممنوع، ", "blocked, ") : ""}
                        {label(r.action)}
                        {r.limit > 1 &&
                          t(" پس از ", " after ") +
                            num(r.limit) +
                            t(" بار", " events")}
                      </b>
                    </div>
                  ))}
                </details>
              </div>
            )}
            {d.guard.fullscreen && (
              <small>
                {document.fullscreenEnabled
                  ? t(
                      "با شروع آزمون صفحه بزرگ می‌شود.",
                      "The exam will enter fullscreen.",
                    )
                  : t(
                      "این مرورگر از تمام‌صفحه پشتیبانی نمی‌کند.",
                      "Fullscreen is unavailable on this device.",
                    )}
              </small>
            )}
            <button className="primary" disabled={busy}>
              {d.waiting
                ? t("ورود به اتاق انتظار", "Enter waiting room")
                : t("شروع آزمون", "Start exam")}
            </button>
          </>
        )}
      </form>
    );
  if (s.state === "done")
    return (
      <div className="panel stack narrow finished">
        <div className="finish-art">
          <img alt="" src="/academy/owl.webp" width="80" height="80" />
          <Sparkles />
          <CircleCheck />
        </div>
        <h2 className="correct">{t("آزمون تحویل شد", "Exam submitted")}</h2>
        {s.displayName && (
          <h3 className="receipt-name">
            <bdi>{s.displayName}</bdi>
          </h3>
        )}
        <p className="receipt-title">
          {t("آزمون", "Exam")} · {d.title}
        </p>
        {d.completion && <p>{d.completion}</p>}
        {s.grades ? (
          <>
            {s.grades.some((g) => g.score === null) ? (
              <p>{t("در انتظار تصحیح", "Grading pending")}</p>
            ) : (
              <div className="scorecard">
                <h2>
                  <bdi dir="ltr">{num(percent(s))}%</bdi> ·{" "}
                  {percent(s) >= d.pass
                    ? t("قبول", "Pass")
                    : t("مردود", "Fail")}
                </h2>
                <span>
                  {num(score(s))} {t("از", "of")} {num(total(s))}{" "}
                  {t("امتیاز", "pts")}
                </span>
              </div>
            )}
            {qs.map((q, j) => (
              <div className="notice" key={j}>
                <b>
                  {num(j + 1)}. {q.title} ·{" "}
                  {s.grades[j]?.score == null
                    ? "—"
                    : num(Number(s.grades[j]?.score))}
                </b>
                <p>
                  {t("پاسخ شما", "Your answer")} ·{" "}
                  {readable(q, s.answers[j]) || t("بی‌پاسخ", "Skipped")}
                </p>
                {q.key && (
                  <p>
                    {t("پاسخ درست", "Correct")} · {readable(q, q.key)}{" "}
                  </p>
                )}
                {q.explanation && <p>{q.explanation}</p>}
                <p>{s.grades[j]?.feedback}</p>
              </div>
            ))}
          </>
        ) : (
          <p>
            {t("هنوز نتیجه منتشر نشده است.", "Results have not been released.")}
          </p>
        )}
        <button onClick={() => load()}>{t("به‌روزرسانی", "Refresh")}</button>
        {d.attempts > 1 && (
          <button onClick={() => load(true)}>
            {t("شرکت مجدد", "Try again")}
          </button>
        )}
      </div>
    );
  if (!active)
    return (
      <div className="panel stack narrow">
        <h2>{label(s.state)}</h2>
        {s.message}
        <p>{t("منتظر تأیید معلم بمانید.", "Waiting for your teacher.")}</p>
      </div>
    );
  async function navigate(j: number) {
    if (uploads) return;
    if (j === i) return;
    if (d.back && d.skip && !s?.questionDeadline) {
      // Only jump locally if the server already supplied this question and allows free movement.
      if (!qs[j] || qs[j].type === "hidden") return;
      position.current = j;
      select(j);
      window.scrollTo(0, 0);
      changeId.current = "";
      dirty.current = true;
      status(false);
      if (navigator.onLine) void sync("save", j);
      return;
    }
    if (j > i && (!d.skip || !d.back)) {
      const first = qs.findIndex(
        (q, k) => k >= i && k < j && (!d.skip || q.required) && !complete(k),
      );
      if (first !== -1 && first === i) {
        pointTo(i);
        return;
      }
      if (first > i) j = first;
    }
    wait(true);
    while (pending.current) await new Promise((r) => setTimeout(r, 60));
    if (!d.back && j <= position.current) {
      wait(false);
      return;
    }
    await sync("save", j).finally(() => {
      wait(false);
      window.scrollTo(0, 0);
    });
  }
  return (
    <div className="stack paper">
      <div className="panel stack sticky">
        <div className="between">
          <b className={left <= 60 ? "row urgent" : "row"} dir="ltr">
            <Clock3 />
            {num(Math.floor(left / 60))}:
            {num(left % 60).padStart(2, t("۰", "0"))}
          </b>
          <small className="row">
            {online ? <Wifi /> : <WifiOff />}
            {!online
              ? t("آفلاین", "Offline")
              : saved
                ? t("ذخیره شد", "Saved")
                : t("در حال ذخیره", "Saving")}
          </small>
          <b className="count">
            {num(answered)} {t("از", "of")} {num(visibleCount)}
          </b>
        </div>
        <progress
          aria-label={t("پاسخ داده شده", "Answered")}
          value={answered}
          max={visibleCount}
        />
      </div>
      <div className="lesson">
        <h3 className="exam-title">{d.title}</h3>
        {!all && visibleCount > 1 && (
          <small>
            {t("سؤال ", "Question ")}
            {num(i + 1)} {t("از", "of")} {num(visibleCount)}
          </small>
        )}
      </div>
      {!!s.questionDeadline && (
        <div className="notice">
          {t("زمان سؤال", "Question time")} ·{" "}
          {num(Math.max(0, Math.min(left, s.questionDeadline - now())))}{" "}
          {t("ثانیه", "seconds")}
        </div>
      )}
      {s.message && <p className="notice">{s.message}</p>}
      {!all && visibleCount > 1 && (
        <div className="row student-strip">
          {qs.slice(0, visibleCount).map((_, j) => (
            <button
              key={j}
              aria-current={j === i ? "step" : undefined}
              className={j === i ? "primary" : complete(j) ? "chosen" : ""}
              disabled={
                busy ||
                uploads > 0 ||
                (!d.back && (j <= i || j > i + 1 || last))
              }
              onClick={() => navigate(j)}
            >
              {num(j + 1)}
              {flags.includes(j) && <Flag />}
            </button>
          ))}
        </div>
      )}
      {!!flags.length && d.back && !all && (
        <small>
          {t("برای مرور علامت زده‌اید", "Marked for review")} ·{" "}
          {flags.map((v) => num(v + 1)).join(t("، ", ", "))}
        </small>
      )}
      {needs !== null && !complete(needs) && (
        <div className="error" role="alert">
          {t("ابتدا سؤال ", "Please answer question ") +
            num(needs + 1) +
            t(" را کامل کنید.", " first.")}
        </div>
      )}
      <fieldset
        key={all ? "all" : i}
        disabled={
          busy ||
          left <= 0 ||
          (!!s.questionDeadline && s.questionDeadline <= now())
        }
        className="stack answer-page"
      >
        {qs.map(
          (q, j) =>
            (all || i === j) && (
              <Answer
                slug={slug}
                key={j}
                uploading={(active) =>
                  countUploads((n) => n + (active ? 1 : -1))
                }
                q={q}
                i={j}
                v={a[j]}
                on={(v) => {
                  const b = { ...answers.current, [j]: v };
                  changeId.current = "";
                  answers.current = b;
                  display(b);
                  dirty.current = true;
                  status(false);
                  tabStorage.setItem(
                    storage,
                    JSON.stringify({
                      a: b,
                      start: s.started,
                      rev: rev.current,
                    }),
                  );
                }}
              />
            ),
        )}
      </fieldset>
      <dialog
        className="panel hand-in"
        ref={finalCheck}
        aria-labelledby="final-title"
      >
        <div className="stack">
          <h3 id="final-title">
            {t("آزمون را تحویل می‌دهید؟", "Submit this exam?")}
          </h3>
          <p>
            {answered === visibleCount
              ? t(
                  "به همهٔ سؤال‌ها پاسخ داده‌اید.",
                  "You answered every question.",
                )
              : num(visibleCount - answered) +
                t(
                  " سؤال بدون پاسخ مانده است.",
                  " question(s) unanswered.",
                )}{" "}
            {t(
              "پس از تحویل نمی‌توانید پاسخ‌ها را تغییر دهید.",
              "Your answers cannot be edited after submission.",
            )}
          </p>
          {flags.length > 0 && d.back && (
            <small>
              {t("برای مرور", "Marked for review")} ·{" "}
              {flags.map((v) => num(v + 1)).join(t("، ", ", "))}
            </small>
          )}
          <div className="between">
            <button onClick={() => finalCheck.current?.close()}>
              {t("بازگشت", "Go back")}
            </button>
            <button
              className="primary"
              disabled={busy || uploads > 0}
              onClick={async () => {
                finalCheck.current?.close();
                wait(true);
                while (pending.current)
                  await new Promise((r) => setTimeout(r, 60));
                await sync("submit");
                wait(false);
              }}
            >
              <Send />
              {t("تحویل نهایی", "Confirm submission")}
            </button>
          </div>
        </div>
      </dialog>
      {uploads > 0 && (
        <small role="status">
          {t(
            "پس از بارگذاری فایل می‌توانید ادامه دهید.",
            "Wait for the upload to finish.",
          )}
        </small>
      )}
      <div className="between travel">
        {!all && (
          <>
            {d.back && visibleCount > 1 && (
              <button
                disabled={busy || uploads > 0 || !i}
                onClick={() => navigate(i - 1)}
              >
                <Prev />
                {t("قبلی", "Previous")}
              </button>
            )}
            {d.review !== false && d.back && visibleCount > 1 && (
              <button
                aria-pressed={flags.includes(i)}
                onClick={() =>
                  flag(
                    flags.includes(i)
                      ? flags.filter((v) => v !== i)
                      : [...flags, i],
                  )
                }
              >
                <Flag fill={flags.includes(i) ? "currentColor" : "none"} />
                {flags.includes(i)
                  ? t("حذف نشان", "Unflag")
                  : t("مرور", "Review")}
              </button>
            )}
            {!last && (
              <button
                disabled={busy || uploads > 0}
                className="primary"
                onClick={() => navigate(i + 1)}
              >
                {t("بعدی", "Next")}
                <Next />
              </button>
            )}
          </>
        )}
        {(all || last) && (
          <button
            disabled={busy || uploads > 0}
            className="primary"
            onClick={() => {
              if (missing >= 0) return pointTo(missing);
              if (!navigator.onLine) {
                notify(
                  t(
                    "برای تحویل به اینترنت وصل شوید. پاسخ‌ها در همین صفحه می‌مانند.",
                    "Reconnect to submit. Your answers are on this tab.",
                  ),
                );
                return;
              }
              finalCheck.current?.showModal();
            }}
          >
            {t("تحویل آزمون", "Submit exam")}
          </button>
        )}
      </div>
    </div>
  );
}
