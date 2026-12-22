import { owl } from "./assets";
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
  CircleDashed,
  CircleCheckBig,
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
import { Answer, Fields, readable, validNumber, rich } from "./common";
const tabStorage = {
  getItem(key: string) {
    try {
      return JSON.parse(sessionStorage.getItem(key) || "null");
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
    unconfirmed = useRef(""),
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
  function remember(start: number) {
    tabStorage.setItem(
      storage,
      JSON.stringify({
        a: answers.current,
        rev: rev.current,
        start,
        cursor: position.current,
        sent: unconfirmed.current,
      }),
    );
  }
  function accept(x: Session, initial = false) {
    if (initial || (x.state === "active" && !active && !dirty.current)) {
      let v = x.answers || {};
      let cursor = x.cursor || 0;
      const b = tabStorage.getItem(storage);
      if (
        x.state === "active" &&
        b?.a &&
        typeof b.a === "object" &&
        Object.values(b.a).every((v) => typeof v === "string")
      ) {
        const acknowledged =
          b.sent && x.lastChange === b.sent && x.revision === b.rev + 1;
        if (
          b.start === x.started &&
          (b.rev === x.revision ||
            (acknowledged && (x.exam.back || b.cursor === x.cursor)))
        ) {
          v = b.a;
          if (
            x.exam.back &&
            x.exam.skip &&
            !x.exam.all &&
            x.questions?.[b.cursor]
          )
            cursor = b.cursor;
          dirty.current = true;
          status(false);
        }
      }
      answers.current = v;
      display(v);

      select(cursor);
      position.current = cursor;
      unconfirmed.current = "";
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
    if (Array.isArray(stored)) flag(stored.filter(Number.isInteger));
    tab.current = requestID();
    joinId.current = requestID();
    load();
  }, []);
  async function sync(op = "pulse", cursor = position.current) {
    if (pending.current || conflict.current) return;
    pending.current = true;
    const snapshot = answers.current;
    try {
      // Reconcile only the last write from this tab. A different writer still triggers a conflict.
      if (unconfirmed.current && op !== "pulse") {
        const current = await api<Session>("pulse", { slug });
        if (current.state !== "active") {
          accept(current);
          return;
        }
        if (!current.exam.back && current.cursor > position.current) {
          dirty.current = false;
          tabStorage.removeItem(storage);
          accept(current, true);
          status(true);
          return;
        }
        if (
          current.lastChange === unconfirmed.current &&
          current.revision === rev.current + 1
        )
          rev.current = current.revision;
        unconfirmed.current = "";
      }
      const changeId = requestID();
      if (op === "save" && s) {
        unconfirmed.current = changeId;
        remember(s.started);
      }
      const payload =
        op === "pulse"
          ? undefined
          : Object.fromEntries(
              Object.entries(snapshot).filter(
                ([key, v]) =>
                  s?.questions?.[+key]?.type !== "number" ||
                  !v ||
                  validNumber(v),
              ),
            );
      const x = await api<Session>(op, {
        from: position.current,
        changeId,
        clientId: tab.current,
        slug,
        revision: rev.current,
        answers: payload,
        cursor,
      });
      if (op === "save") unconfirmed.current = "";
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
        status(true);
        accept(x, true);
        notify(t("زمان سؤال تمام شد.", "Question time expired."));
        return;
      }
      if (op !== "pulse" && x.state === "active") {
        rev.current = x.revision;
        // A free-navigation student can already be on another question while a save is in flight.
        const moved = x.exam.back && x.exam.skip && cursor !== position.current;
        if (!moved) {
          position.current = x.cursor;
          select(x.cursor);
        }
        if (!moved && snapshot === answers.current) {
          const incomplete =
            payload &&
            Object.keys(payload).length !== Object.keys(snapshot).length;
          dirty.current = false;
          status(!incomplete);
          if (incomplete) remember(x.started);
          else tabStorage.removeItem(storage);
        } else remember(x.started);
      }
      accept(x);
    } catch (e) {
      if (e instanceof Error && e.message === "login") login();
      else if (e instanceof Error && ["gone", "conflict"].includes(e.message)) {
        conflict.current = true;
        fail(error(e.message));
      } else if (e instanceof Error && e.message === "network") {
        connect(false);
        if (op === "submit")
          notify(
            t(
              "تحویل تأیید نشد. پس از اتصال، وضعیت آزمون را بررسی کنید.",
              "Submission not confirmed. Check the exam when reconnected.",
            ),
          );
      } else warn(e);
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
      if (!navigator.onLine) return;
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
    if (!value || (qs[j]?.type === "number" && !validNumber(value)))
      return false;
    return (
      !qs[j]?.items?.length ||
      !["match", "order"].includes(qs[j].type) ||
      !value.split(",").includes("")
    );
  }
  const remaining = qs.flatMap((_, k) =>
    k < visibleCount && !complete(k) ? [k] : [],
  );
  const answered = visibleCount - remaining.length;
  const invalidNumber = qs.findIndex(
    (q, k) =>
      k < visibleCount &&
      (d.back || k === i) &&
      q.type === "number" &&
      a[k] &&
      !validNumber(a[k]),
  );
  const reviewFlags = flags.filter((j) => j < visibleCount && d.back && !all);
  function revisit(j: number) {
    finalCheck.current?.close();
    if (all || j === i)
      document
        .getElementById("answer-" + j)
        ?.scrollIntoView({ block: "center", behavior: "smooth" });
    else void navigate(j);
  }
  const missing = qs.findIndex(
    (q, j) =>
      j < visibleCount &&
      (d.back || j >= i) &&
      (!d.skip || q.required) &&
      !complete(j),
  );
  function pointTo(j: number) {
    requireAnswer(j);
    revisit(j);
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
          {(!s.grades || s.grades.some((g) => g.score === null)) && (
            <img alt="" src={owl} width="80" height="80" />
          )}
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
              <div className="scorecard" data-passed={percent(s) >= d.pass}>
                <div className="score-ring" aria-hidden>
                  <svg viewBox="0 0 80 80">
                    <circle
                      cx="40"
                      cy="40"
                      r="34"
                      fill="none"
                      stroke="currentColor"
                      opacity=".16"
                      strokeWidth="7"
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r="34"
                      fill="none"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeWidth="7"
                      pathLength="100"
                      strokeDasharray={
                        Math.max(0, Math.min(100, percent(s))) + " 100"
                      }
                      transform="rotate(-90 40 40)"
                    />
                  </svg>
                  <img src={owl} alt="" width="44" height="44" />
                </div>
                <div>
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
              </div>
            )}
            {qs.map((q, j) => (
              <div
                className="notice result-item"
                key={j}
                data-result={
                  s.grades[j]?.score == null
                    ? "pending"
                    : s.grades[j]?.score === q.score
                      ? "full"
                      : "other"
                }
              >
                <div className="between result-meta">
                  <b>
                    {t("سؤال ", "Question ")}
                    {num(j + 1)}
                  </b>
                  <span>
                    {s.grades[j]?.score == null ? (
                      t("در انتظار تصحیح", "Pending")
                    ) : (
                      <>
                        {" "}
                        {s.grades[j]?.score === q.score ? (
                          <CircleCheckBig />
                        ) : (
                          <CircleDashed />
                        )}
                        {num(Number(s.grades[j]?.score))} {t("از", "of")}{" "}
                        {num(q.score)}
                      </>
                    )}
                  </span>
                </div>
                <b>{rich(q.type === "math" ? "$" + q.title + "$" : q.title)}</b>
                <p className="result-answer">
                  {t("پاسخ شما", "Your answer")} ·{" "}
                  {q.type === "code" && s.answers[j] ? (
                    <code dir="ltr">{s.answers[j]}</code>
                  ) : (
                    readable(q, s.answers[j]) || t("بی‌پاسخ", "Skipped")
                  )}
                </p>
                {q.key && (
                  <p>
                    {t("پاسخ درست", "Correct")} · {readable(q, q.key)}{" "}
                  </p>
                )}
                {q.explanation && <p>{rich(q.explanation)}</p>}
                {s.grades[j]?.feedback && (
                  <p className="comment">
                    {t("نظر معلم", "Feedback")} · {s.grades[j].feedback}
                  </p>
                )}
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
    if (uploads || !s) return;
    if (invalidNumber === i && j !== i) {
      pointTo(i);
      return;
    }
    if (j === i) return;
    if (d.back && d.skip && !s?.questionDeadline) {
      // Only jump locally if the server already supplied this question and allows free movement.
      if (!qs[j] || qs[j].type === "hidden") return;
      position.current = j;
      select(j);
      window.scrollTo(0, 0);
      dirty.current = true;
      status(false);
      remember(s.started);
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
              : invalidNumber !== -1
                ? t("عدد ناقص", "Check number")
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
              title={
                t("سؤال ", "Question ") +
                num(j + 1) +
                " · " +
                (complete(j)
                  ? t("پاسخ داده شده", "Answered")
                  : t("بی‌پاسخ", "Unanswered"))
              }
              data-flagged={flags.includes(j)}
              className={j === i ? "primary" : complete(j) ? "chosen" : ""}
              disabled={
                busy ||
                uploads > 0 ||
                (!d.back && (j <= i || j > i + 1 || last))
              }
              onClick={() => navigate(j)}
            >
              {num(j + 1)}
              {flags.includes(j) && <Flag className="flag-dot" aria-hidden />}
            </button>
          ))}
        </div>
      )}
      {needs !== null &&
        !all &&
        needs === i &&
        needs !== invalidNumber &&
        !complete(needs) && (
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
                missing={
                  all && needs === j && invalidNumber !== j && !complete(j)
                }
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
                  answers.current = b;
                  display(b);
                  dirty.current = true;
                  status(false);
                  remember(s.started);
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
          <div className="review-heading">
            <div className="review-icon">
              <Send />
            </div>
            <div>
              <h3 id="final-title">
                {t("آزمون را تحویل می‌دهید؟", "Submit this exam?")}
              </h3>
              <small>
                {answered === visibleCount
                  ? t(
                      "به همهٔ سؤال‌ها پاسخ داده‌اید.",
                      "You answered every question.",
                    )
                  : num(answered) +
                    t(" پاسخ از ", " answered out of ") +
                    num(visibleCount)}
              </small>
            </div>
          </div>
          {remaining.length > 0 && (
            <section className="review-group">
              <b>
                <CircleDashed />
                {num(remaining.length)}{" "}
                {t("سؤال بدون پاسخ مانده است.", "question(s) unanswered.")}
              </b>
              {d.back && (
                <div className="review-jumps">
                  {remaining.map((j) => (
                    <button
                      key={j}
                      aria-label={
                        t("سؤال بی‌پاسخ ", "Unanswered question ") + num(j + 1)
                      }
                      onClick={() => revisit(j)}
                    >
                      {num(j + 1)}
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}
          {reviewFlags.length > 0 && (
            <section className="review-group starred">
              <b>
                <Flag />
                {t("برای مرور", "Marked for review")}
              </b>
              <div className="review-jumps">
                {reviewFlags.map((j) => (
                  <button
                    key={j}
                    aria-label={
                      t("سؤال نشان‌دار ", "Flagged question ") + num(j + 1)
                    }
                    onClick={() => revisit(j)}
                  >
                    {num(j + 1)}
                  </button>
                ))}
              </div>
            </section>
          )}
          <p>
            {t(
              "پس از تحویل نمی‌توانید پاسخ‌ها را تغییر دهید.",
              "Your answers cannot be edited after submission.",
            )}
          </p>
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
            onClick={async () => {
              if (invalidNumber >= 0) return pointTo(invalidNumber);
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
              const dialog = finalCheck.current;
              if (!dialog || dialog.open) return;
              if (typeof dialog.showModal !== "function") {
                try {
                  const { default: polyfill } = await import("dialog-polyfill");
                  if (!dialog.isConnected || dialog.open) return;
                  polyfill.registerDialog(dialog);
                } catch {
                  notify(
                    t(
                      "پنجرهٔ تحویل باز نشد. دوباره تلاش کنید.",
                      "Could not open the review. Please try again.",
                    ),
                  );
                  return;
                }
              }
              dialog.showModal();
            }}
          >
            {t("تحویل آزمون", "Submit exam")}
          </button>
        )}
      </div>
    </div>
  );
}
