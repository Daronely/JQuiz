import { useEffect, useRef, useState } from "react";
import { Flag, Wifi, WifiOff, Clock3 } from "lucide-react";
import {
  Session,
  User,
  api,
  now,
  notify,
  warn,
  score,
  total,
  percent,
} from "../../../packages/shared";
import { guard } from "../../../packages/guard";
import { t, label, num, error, date } from "../../../packages/i18n";
import { Answer, Fields, readable } from "./common";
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
      const temp = sessionStorage.getItem(storage);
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
      sessionStorage.removeItem(storage + "-flags");
      flag([]);
      sessionStorage.removeItem(storage);
      dirty.current = false;
      if (document.fullscreenElement) void document.exitFullscreen();
    }
    tick(Math.max(0, x.deadline - now()));
    set(x);
    connect(true);
  }
  function load(again = false) {
    fail("");
    api<Session>("access", { ...base, again })
      .then((x) => accept(x, true))
      .catch((e) => (e.message === "login" ? login() : fail(error(e.message))));
  }
  useEffect(() => {
    const stored = sessionStorage.getItem(storage + "-flags");
    if (stored) flag(JSON.parse(stored));
    tab.current = crypto.randomUUID();
    joinId.current = crypto.randomUUID();
    load();
  }, []);
  async function sync(op = "pulse", cursor = position.current) {
    if (pending.current || conflict.current) return;
    pending.current = true;
    const snapshot = answers.current;
    try {
      if (!changeId.current) changeId.current = crypto.randomUUID();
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
        if (x.action === "warn") notify(label("concurrent"));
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
        sessionStorage.removeItem(storage);
        changeId.current = "";
        status(true);
        accept(x, true);
        notify(t("زمان سؤال تمام شد.", "Question time expired."));
        return;
      }
      if (op !== "pulse" && x.state === "active") {
        changeId.current = "";
        rev.current = x.revision;
        position.current = x.cursor;
        select(x.cursor);
        if (snapshot === answers.current) {
          dirty.current = false;
          status(true);
          sessionStorage.removeItem(storage);
        } else
          sessionStorage.setItem(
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
      sessionStorage.setItem(storage + "-flags", JSON.stringify(flags));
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
    function signal(kind: string, client = Date.now()) {
      if (!navigator.onLine) {
        connect(false);
        if (lost.current.length < 100) lost.current.push({ kind, client });
        return;
      }
      api<{ action: string }>("event", { slug, kind, client })
        .then((x) => {
          const message = s?.exam.guard[kind]?.message || label(kind);
          if (x.action === "confirm") alert(message);
          if (x.action === "warn") notify(message);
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
    answered = qs.filter((_, k) => a[k]?.trim()).length;
  if (s.state === "form")
    return (
      <form
        className="panel stack narrow"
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
            joinId.current = crypto.randomUUID();
          } catch (e) {
            warn(e);
          } finally {
            wait(false);
          }
        }}
      >
        <h2>{d.title}</h2>
        <p>{d.description}</p>
        {!d.back && (
          <p className="notice">
            {t(
              "در این آزمون امکان بازگشت وجود ندارد. پس از پایان زمان یک سؤال، به‌طور خودکار وارد سؤال بعدی می‌شوید.",
              "You cannot go back. Timed questions advance automatically.",
            )}
          </p>
        )}
        <b>
          {num(s.count)} {t("سؤال", "questions")} · {num(d.minutes)}{" "}
          {t("دقیقه", "minutes")}
        </b>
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
            <p>{d.instructions}</p>
            {Object.keys(d.guard).length > 0 && (
              <div className="notice">
                <b>JQuiz Guard</b>
                <p>
                  {t(
                    "رویدادهای زیر ثبت می‌شوند. محتوای کلیپ‌بورد خوانده نمی‌شود.",
                    "The following events are logged. Clipboard content is never read.",
                  )}
                </p>
                {Object.entries(d.guard).map(([k, r]) => (
                  <div key={k}>
                    {label(k)} · {r.prevent ? t("مسدود · ", "blocked · ") : ""}
                    {num(r.limit)} → {label(r.action)}
                  </div>
                ))}
              </div>
            )}
            <small>
              {navigator.onLine ? t("متصل", "Online") : t("آفلاین", "Offline")}{" "}
              ·{" "}
              {document.fullscreenEnabled
                ? t("تمام‌صفحه پشتیبانی می‌شود", "Fullscreen supported")
                : t("بدون تمام‌صفحه", "No fullscreen support")}
            </small>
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
      <div className="panel stack narrow">
        <h2 className="correct">{t("آزمون تحویل شد", "Exam submitted")}</h2>
        <h3>{d.title}</h3>
        <p>{d.completion}</p>
        {s.grades ? (
          <>
            {s.grades.some((g) => g.score === null) ? (
              <p>{t("در انتظار تصحیح", "Grading pending")}</p>
            ) : (
              <h2>
                {num(score(s))} / {num(total(s))} · {num(percent(s))}% ·{" "}
                {percent(s) >= d.pass ? t("قبول", "Pass") : t("مردود", "Fail")}
              </h2>
            )}
            {qs.map((q, j) => (
              <div className="notice" key={j}>
                <b>
                  {q.title} · {s.grades[j]?.score ?? "—"}
                </b>
                <p>{readable(q, s.answers[j])}</p>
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
          <b>
            {num(answered)} / {num(qs.length)}
          </b>
        </div>
        <progress value={answered} max={qs.length} />
      </div>
      <h3>{d.title}</h3>
      {!!s.questionDeadline && (
        <div className="notice">
          {t("زمان سؤال", "Question time")} ·{" "}
          {num(Math.max(0, Math.min(left, s.questionDeadline - now())))}{" "}
          {t("ثانیه", "seconds")}
        </div>
      )}
      {s.message && <p className="notice">{s.message}</p>}
      {!all && (
        <div className="row student-strip">
          {qs.map((_, j) => (
            <button
              key={j}
              aria-current={j === i ? "step" : undefined}
              className={j === i ? "primary" : a[j] ? "chosen" : ""}
              disabled={busy || (!d.back && (j <= i || j > i + 1 || last))}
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
      <fieldset
        key={all ? "all" : i}
        disabled={
          busy ||
          left <= 0 ||
          (!!s.questionDeadline && s.questionDeadline <= now())
        }
        className="stack"
      >
        {qs.map(
          (q, j) =>
            (all || i === j) && (
              <Answer
                slug={slug}
                key={j}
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
                  sessionStorage.setItem(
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
      <div className="between">
        {!all && (
          <>
            <button
              disabled={busy || !d.back || !i}
              onClick={() => navigate(i - 1)}
            >
              {t("قبلی", "Previous")}
            </button>
            {d.review !== false && d.back && (
              <button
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
                disabled={busy}
                className="primary"
                onClick={() => navigate(i + 1)}
              >
                {t("بعدی", "Next")}
              </button>
            )}
          </>
        )}
        {(all || last) && (
          <button
            disabled={busy}
            className="primary"
            onClick={async () => {
              if (
                !confirm(
                  t("تحویل نهایی؟ بدون پاسخ ", "Submit now? Unanswered ") +
                    num(
                      qs.length -
                        answered -
                        (last && i < qs.length - 1 ? 1 : 0),
                    ),
                )
              )
                return;
              wait(true);
              while (pending.current)
                await new Promise((r) => setTimeout(r, 80));
              await sync("submit");
              wait(false);
            }}
          >
            {t("تحویل آزمون", "Submit exam")}
          </button>
        )}
      </div>
    </div>
  );
}
