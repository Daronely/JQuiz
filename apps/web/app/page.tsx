"use client";
import { owl } from "./assets";
import { joinCode } from "../../../packages/exam-engine";
import { useEffect, useState, useRef } from "react";
import {
  Moon,
  Sun,
  GraduationCap,
  LogOut,
  KeyRound,
  Globe,
  Menu,
  X,
  BookOpen,
} from "lucide-react";
import {
  api,
  requestID,
  link,
  Draft,
  User,
  Exam,
  now,
  notify,
  warn,
} from "../../../packages/shared";
import {
  error,
  en,
  language,
  t,
  num,
  date,
  label,
} from "../../../packages/i18n";
import { Account, Recovery } from "./account";
import Builder from "./builder";
import Student from "./student";
import Report from "./report";
import { Select } from "./common";
import Demo from "./home";
import { Quick, LiveLink } from "./quick";
import { Social } from "./social";
function Admin() {
  const [data, set] = useState<{
    users: User[];
    logs: { action: string; stamp: number; target: string }[];
    exams: number;
    active: number;
    mail: boolean;
    storage: number;
    paused: boolean;
  }>();
  const load = () =>
    api<NonNullable<typeof data>>("admin").then(set).catch(warn);
  useEffect(() => {
    void load();
  }, []);
  return (
    <section className="stack">
      <h2>
        {t("مدیریت", "Administration")} · {data?.exams}
      </h2>
      {data && (
        <div className="panel stack">
          <h3>{t("وضعیت سامانه", "System health")}</h3>
          <p>
            {t("نشست‌های فعال", "Active sessions")} · {num(data.active)} |
            SQLite · {num(data.storage)} MB |{" "}
            {t("سرویس ارسال ایمیل", "Mail function")} ·{" "}
            {data.mail ? t("موجود", "Available") : t("غیرفعال", "Unavailable")}
          </p>
          <button
            onClick={() =>
              api("registration", { pause: !data.paused })
                .then(load)
                .catch(warn)
            }
          >
            {data.paused
              ? t("باز کردن ثبت‌نام", "Open registration")
              : t("توقف ثبت‌نام جدید", "Pause signups")}
          </button>
        </div>
      )}
      {data?.users.map((u) => (
        <div className="panel between" key={u.id}>
          {u.email} · {label(u.role)}
          {u.role !== "admin" && (
            <button
              onClick={() => api("block", { id: u.id }).then(load).catch(warn)}
            >
              {u.blocked ? t("فعال", "Activate") : t("مسدود", "Block")}
            </button>
          )}
        </div>
      ))}
      {data?.logs.map((l, i) => (
        <small key={i}>
          {date(l.stamp)} {l.action} {l.target}
        </small>
      ))}
    </section>
  );
}
export default function Page() {
  const [view, go] = useState("home"),
    [user, setUser] = useState<User | null>(null),
    [slug, setSlug] = useState(""),
    [dark, theme] = useState(true),
    [english, lang] = useState(false),
    [toast, msg] = useState(""),
    [exams, set] = useState<Exam[]>([]),
    [id, pick] = useState(""),
    [sort, order] = useState("recent"),
    [search, find] = useState(""),
    [filter, filterBy] = useState(""),
    [page, move] = useState(0),
    [busy, wait] = useState(false);
  const [raw, write] = useState(""),
    [quickTitle, rename] = useState<string>(),
    [problem, show] = useState(""),
    [url, share] = useState(""),
    [menu, toggle] = useState(false);
  const pending = useRef<{ draft: Draft; edit: boolean } | null>(null);
  const req = useRef("");
  function changeText(text: string) {
    write(text);
    rename(undefined);
    show("");
    req.current = "";
    pending.current = null;
  }
  async function start(draft: Draft, edit: boolean, owner = user) {
    if (!owner) {
      pending.current = { draft, edit };
      go("signup");
      return;
    }
    pending.current = null;
    if (owner.role === "student") {
      notify(
        t(
          "برای ساخت آزمون با حساب معلم وارد شوید.",
          "Please sign in as a teacher.",
        ),
      );
      go("dash");
      return;
    }
    wait(true);
    show("");
    try {
      if (!req.current) req.current = requestID();
      const res = await api<{ id: string; slug: string }>(
        edit ? "draft" : "publish",
        { id: "", draft, requestId: req.current },
      );
      if (edit) {
        set(await api<Exam[]>("list"));
        pick(res.id);
        go("edit");
      } else {
        share(link(res.slug));
        go("shared");
      }
      changeText("");
    } catch (e) {
      show(error(e instanceof Error ? e.message : "server"));
      go("dash");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (!raw.trim()) return;
    const prevent = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", prevent);
    return () => window.removeEventListener("beforeunload", prevent);
  }, [raw]);
  const quick = (home: boolean) => (
    <Quick
      home={home}
      raw={raw}
      title={quickTitle}
      rename={(title) => {
        rename(title);
        show("");
        req.current = "";
      }}
      write={changeText}
      run={start}
      manual={() => {
        pending.current = null;
        pick("");
        go(home ? "signup" : "edit");
      }}
      join={() => go("join")}
      busy={busy}
      problem={problem}
    />
  );
  const refresh = () => api<Exam[]>("list").then(set).catch(warn);
  useEffect(() => {
    document.documentElement.dataset.ready = "true";
    let english = false,
      night = true;
    try {
      english = localStorage.language === "en";
      night = localStorage.getItem("jx3-theme") !== "day";
    } catch {
      /* Use defaults */
    }
    language(english);
    lang(en);
    theme(night);
    const s =
      location.pathname.split("/e/")[1]?.split("/")[0] ||
      new URLSearchParams(location.search).get("e") ||
      "";
    setSlug(s);
    if (s) go("exam");
    api<User | null>("me")
      .then((u) => {
        setUser(u);
        if (location.hash.startsWith("#recover=")) go("reset");
        else if (location.hash.startsWith("#verifyMail=")) go("verify");
        else if (u && !s) go((v) => (v === "home" ? "dash" : v));
      })
      .catch(warn);
    let timer: ReturnType<typeof setTimeout>;
    function show(e: Event) {
      msg((e as CustomEvent).detail);
      clearTimeout(timer);
      timer = setTimeout(() => msg(""), 4800);
    }
    window.addEventListener("toast", show);
    return () => window.removeEventListener("toast", show);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem("jx3-theme", dark ? "night" : "day");
    } catch {
      /* Session only */
    }
  }, [dark]);
  useEffect(() => {
    if (view !== "home") delete document.documentElement.dataset.opening;
    if (view === "dash" && user && user.role !== "student") void refresh();
    toggle(false);
    window.scrollTo(0, 0);
  }, [view, user]);

  const current = exams.find((x) => x.id === id);
  const auth = ["login", "signup", "account"].includes(view);
  const back = () => {
    pending.current = null;
    go(slug ? "exam" : user ? "dash" : "home");
  };
  const state = (e: Exam) =>
    e.status !== "published"
      ? e.status
      : (e.live || e.draft).end && (e.live || e.draft).end < now()
        ? "close"
        : (e.live || e.draft).start > now()
          ? "scheduled"
          : "active";
  const list = exams.filter(
    (x) =>
      x.draft.title.toLowerCase().includes(search.toLowerCase()) &&
      (!filter || state(x) === filter),
  );
  useEffect(() => {
    const last = Math.max(0, Math.ceil(list.length / 10) - 1);
    if (page > last) move(last);
  }, [list.length, page]);
  if (sort === "title")
    list.sort((a, b) => a.draft.title.localeCompare(b.draft.title));
  if (sort === "participants")
    list.sort((a, b) => b.participants - a.participants);
  const teacher = user && user.role !== "student";
  return (
    <div className={"view-" + view} lang={english ? "en" : "fa"}>
      <header>
        <nav>
          <button
            className="brand flat"
            disabled={view === "exam" || view === "edit"}
            onClick={() => {
              if (view === "exam" || view === "edit") return;
              back();
            }}
            dir="ltr"
          >
            <img src={owl} width="44" height="44" alt="" />
            JQuiz
          </button>
          {view === "home" && (
            <div className={"row links" + (menu ? " opened" : "")}>
              <a href="#create" onClick={() => toggle(false)}>
                {t("ساخت سریع", "Quick create")}
              </a>
              <button className="flat" onClick={() => go("join")}>
                {t("شرکت در آزمون", "Join exam")}
              </button>
              <button className="flat" onClick={() => go("demo")}>
                {t("آزمون نمونه", "Try demo")}
              </button>
              <button className="flat" onClick={() => go("docs")}>
                {t("راهنما", "Guide")}
              </button>
            </div>
          )}
          <div className="row tools">
            {view === "home" && (
              <button
                className="flat menu-button"
                aria-expanded={menu}
                aria-label={t("منو", "Menu")}
                onClick={() => toggle(!menu)}
              >
                {menu ? <X /> : <Menu />}
              </button>
            )}
            <button
              className="flat"
              onClick={() => {
                language(!en);
                lang(en);
              }}
            >
              <Globe />
              {en ? "فا" : "EN"}
            </button>
            <button
              className="flat"
              aria-label="Theme"
              onClick={() => theme(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            {view !== "exam" &&
              view !== "edit" &&
              (user ? (
                <>
                  <button
                    className="flat"
                    aria-label="Account"
                    onClick={() => go("account")}
                  >
                    <KeyRound />
                  </button>
                  <button
                    className="flat"
                    aria-label="Logout"
                    onClick={() =>
                      api("logout")
                        .then(() => {
                          setUser(null);
                          changeText("");
                          share("");
                          set([]);
                          go("home");
                        })
                        .catch(warn)
                    }
                  >
                    <LogOut />
                  </button>
                </>
              ) : (
                <button className="primary" onClick={() => go("login")}>
                  {t("ورود", "Sign in")}
                </button>
              ))}
          </div>
        </nav>
      </header>
      <main>
        {view === "home" && quick(true)}
        {view === "shared" && <LiveLink url={url} back={back} />}
        {view === "demo" && (
          <div className="narrow stack demo-screen">
            <Demo />
            <button onClick={back}>{t("بازگشت", "Back")}</button>
          </div>
        )}
        {["recover", "reset", "verify"].includes(view) && (
          <Recovery
            mode={view}
            back={() => {
              if (view === "reset") setUser(null);
              go("login");
            }}
          />
        )}
        {view === "account" && user && <Account u={user} update={setUser} />}
        {auth && (
          <form
            className="panel narrow stack"
            onSubmit={async (e) => {
              e.preventDefault();
              wait(true);
              const p = Object.fromEntries(new FormData(e.currentTarget));
              try {
                if (view === "account") {
                  await api("account", p);
                  notify(t("رمز تغییر کرد", "Password updated"));
                } else {
                  const signed = await api<User>(view, p);
                  setUser(signed);
                  if (pending.current) {
                    await start(
                      pending.current.draft,
                      pending.current.edit,
                      signed,
                    );
                    return;
                  }
                }
                go(slug ? "exam" : "dash");
              } catch (e) {
                warn(e);
              } finally {
                wait(false);
              }
            }}
          >
            <h2>
              {view === "signup"
                ? t("ساخت حساب", "Create account")
                : view === "login"
                  ? t("ورود به حساب", "Sign in")
                  : t("تغییر رمز", "Change password")}
            </h2>
            {pending.current && (
              <p className="notice">
                {pending.current.draft.title} ·{" "}
                {pending.current.edit
                  ? t(
                      "برای ویرایش، حساب معلم لازم است.",
                      "A teacher account is needed to edit.",
                    )
                  : t(
                      "بعد از ورود با حساب معلم، لینک آزمون را می‌گیرید.",
                      "Sign in as a teacher to publish and get your link.",
                    )}
              </p>
            )}
            {view === "signup" && (
              <>
                <label>
                  {t("نام", "Name")}
                  <input name="name" required />
                </label>
                {!pending.current && (
                  <label className="check">
                    <input
                      name="student"
                      type="checkbox"
                      defaultChecked={!!slug}
                    />
                    {t("من دانش‌آموز هستم", "I am a student")}
                  </label>
                )}
              </>
            )}
            {view !== "account" ? (
              <label>
                {t("ایمیل", "Email")}
                <input
                  autoComplete="email"
                  type="email"
                  name="email"
                  required
                  dir="ltr"
                />
              </label>
            ) : (
              <label>
                {t("رمز فعلی", "Current password")}
                <input type="password" name="old" required />
              </label>
            )}
            <label>
              {t("رمز عبور (حداقل ۱۰ نویسه)", "Password (10+ characters)")}
              <input
                type="password"
                dir="ltr"
                name="password"
                autoComplete={
                  view === "login" ? "current-password" : "new-password"
                }
                minLength={10}
                required
              />
            </label>{" "}
            {view === "login" && (
              <>
                <details>
                  <summary>
                    {t("ورود دومرحله‌ای دارید؟", "Two-step verification?")}
                  </summary>
                  <label>
                    {t("کد رمزساز", "Authenticator code")}
                    <input
                      name="otp"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                    />
                  </label>
                </details>
                <button
                  type="button"
                  className="flat"
                  onClick={() => go("recover")}
                >
                  {t("فراموشی رمز", "Forgot password")}
                </button>
              </>
            )}
            <button className="primary" disabled={busy}>
              {pending.current && !pending.current.edit
                ? t("ادامه و انتشار آزمون", "Continue and publish")
                : t("ادامه", "Continue")}
            </button>
            {view !== "account" && (
              <button
                type="button"
                className="flat"
                onClick={() => go(view === "login" ? "signup" : "login")}
              >
                {view === "login"
                  ? t("ساخت حساب جدید", "Create account")
                  : t("قبلاً ثبت‌نام کرده‌ام", "I have an account")}
              </button>
            )}
            <button type="button" onClick={back}>
              {t("بازگشت", "Back")}
            </button>
          </form>
        )}
        {view === "join" && (
          <form
            className="panel narrow stack"
            onSubmit={(e) => {
              e.preventDefault();
              const x = String(new FormData(e.currentTarget).get("url")).trim();
              const m = joinCode.safeParse(x);
              if (m.success) location.assign("/e/" + m.data);
              else warn(Error("invalid"));
            }}
          >
            <h2>{t("شرکت در آزمون", "Join exam")}</h2>
            <label>
              {t(
                "لینک یا کد آزمون را از معلم بگیرید",
                "Enter the exam link or code from your teacher",
              )}
              <input dir="ltr" required name="url" />
            </label>
            <button className="primary">{t("ادامه", "Continue")}</button>
            <button type="button" className="flat" onClick={back}>
              {t("بازگشت", "Back")}
            </button>
          </form>
        )}
        {view === "dash" && (
          <section className="stack dashboard">
            <div className="between welcome">
              <h2>
                {t("سلام، ", "Hello, ")}
                {user?.name}
              </h2>
              <div className="row">
                {user?.role === "admin" && (
                  <button onClick={() => go("admin")}>
                    {t("مدیریت", "Admin")}
                  </button>
                )}
                <button onClick={() => go("join")}>
                  <GraduationCap />
                  {t("شرکت در آزمون", "Join exam")}
                </button>
              </div>
            </div>
            {teacher && (
              <>
                {quick(false)}
                {exams.some((x) => x.pending > 0) && (
                  <details className="panel">
                    <summary>
                      {t("نیاز به بررسی", "Needs attention")} ·{" "}
                      {num(exams.reduce((n, x) => n + x.pending, 0))}
                    </summary>
                    <div className="stack">
                      {exams
                        .filter((x) => x.pending)
                        .map((x) => (
                          <button
                            key={x.id}
                            onClick={() => {
                              pick(x.id);
                              go("report");
                            }}
                          >
                            {x.live?.title} · {num(x.pending)}{" "}
                            {t("در انتظار یا علامت‌دار", "waiting or flagged")}
                          </button>
                        ))}
                    </div>
                  </details>
                )}
                {exams.length > 0 && (
                  <div className="stats">
                    {[
                      exams.length,
                      exams.filter((x) => state(x) === "active").length,
                      exams.reduce((s, x) => s + x.participants, 0),
                    ].map((v, i) => (
                      <div className="panel" key={i}>
                        <small>
                          {
                            [
                              t("آزمون‌ها", "Exams"),
                              t("فعال", "Active"),
                              t("شرکت‌ها", "Attempts"),
                            ][i]
                          }
                        </small>
                        <h2>{num(v)}</h2>
                      </div>
                    ))}
                  </div>
                )}
                {exams.length > 0 && (
                  <div className="between">
                    <h3>{t("آزمون‌های من", "My exams")}</h3>
                    <div className="row filters">
                      <select
                        aria-label={t("مرتب‌سازی", "Sort")}
                        value={sort}
                        onChange={(e) => {
                          order(e.target.value);
                          move(0);
                        }}
                      >
                        <option value="recent">
                          {t("جدیدترین", "Latest")}
                        </option>
                        <option value="title">{t("عنوان", "Title")}</option>
                        <option value="participants">
                          {t("بیشترین شرکت", "Most attempts")}
                        </option>
                      </select>
                      <input
                        placeholder={t("جستجو", "Search")}
                        value={search}
                        onChange={(e) => {
                          find(e.target.value);
                          move(0);
                        }}
                      />
                      <Select
                        name=""
                        values={[
                          "",
                          "draft",
                          "scheduled",
                          "active",
                          "close",
                          "archive",
                        ]}
                        value={filter}
                        on={(s) => {
                          filterBy(s);
                          move(0);
                        }}
                      />
                    </div>
                  </div>
                )}
                {exams.length > 0 && !list.length && (
                  <div className="panel empty">
                    <BookOpen />
                    {t("آزمونی پیدا نشد", "No exams found")}
                  </div>
                )}
                {list.slice(page * 10, page * 10 + 10).map((x) => (
                  <article className="panel between exam-row" key={x.id}>
                    <div>
                      <small>
                        <span className={"tag " + state(x)}>
                          {label(state(x))}
                        </span>{" "}
                        {date(x.modified)}
                      </small>
                      <h3>{x.draft.title || label("draft")}</h3>
                      <small>
                        {num(x.draft.questions.length)} {t("سؤال", "questions")}{" "}
                        · {num(x.participants)} {t("شرکت", "attempts")}
                      </small>
                    </div>
                    <div className="row">
                      <button
                        onClick={() => {
                          pick(x.id);
                          go("edit");
                        }}
                      >
                        {t("ویرایش", "Edit")}
                      </button>
                      {!!x.version && (
                        <button
                          className="primary"
                          onClick={() => {
                            pick(x.id);
                            go("report");
                          }}
                        >
                          {t("لینک و نتایج", "Share & results")}
                        </button>
                      )}
                      <select
                        aria-label="Actions"
                        value=""
                        onChange={(e) => {
                          const op = e.target.value;
                          if (op && confirm(t("مطمئن هستید؟", "Are you sure?")))
                            api(op, { id: x.id }).then(refresh).catch(warn);
                        }}
                      >
                        <option value="">•••</option>
                        <option value="duplicate">
                          {t("کپی آزمون", "Duplicate")}
                        </option>
                        <option value="close">{t("بستن", "Close")}</option>
                        <option value="archive">
                          {t("بایگانی", "Archive")}
                        </option>
                        <option value="delete">
                          {t("حذف با نتایج", "Delete including results")}
                        </option>
                      </select>
                    </div>
                  </article>
                ))}
                <div className="row">
                  {Array.from(
                    {
                      length:
                        list.length > 10 ? Math.ceil(list.length / 10) : 0,
                    },
                    (_, i) => (
                      <button key={i} onClick={() => move(i)}>
                        {num(i + 1)}
                      </button>
                    ),
                  )}
                </div>
              </>
            )}
          </section>
        )}
        {view === "edit" && (
          <Builder
            exam={current}
            bank={exams.flatMap((e) => e.draft.questions)}
            back={back}
            published={async (id) => {
              set(await api<Exam[]>("list"));
              pick(id);
              go("report");
            }}
          />
        )}
        {view === "exam" && slug && (
          <Student slug={slug} user={user} login={() => go("login")} />
        )}
        {view === "report" && current && (
          <Report exam={current} refresh={refresh} back={back} />
        )}
        {view === "admin" && <Admin />}
        {["docs", "privacy", "terms"].includes(view) && (
          <section className="panel narrow stack">
            <h2>{t("راهنما و شرایط", "Guide and terms")}</h2>
            <p>
              {t(
                "«کپی پرامپت» را بزنید و متن درس را زیر آن به ابزار هوش مصنوعی دلخواهتان بدهید. اطلاعات دانش‌آموزان را نفرستید. پاسخ کامل را در ساخت سریع بچسبانید. کلید پاسخ را بررسی کنید و «انتشار و دریافت لینک» را بزنید. برای تغییر قوانین یا سؤال‌ها «ویرایش قبل از انتشار» را انتخاب کنید.",
                "Copy the prompt, add your lesson and send it to the AI tool of your choice. Leave out personal data. Paste the response, check answer keys and publish for a link. You can edit before publishing.",
              )}
            </p>
            <p>
              {t(
                "معلم پس از ثبت‌نام، آزمون و فرم شرکت را می‌سازد و پس از انتشار لینک را برای دانش‌آموز می‌فرستد. برای ادامه آزمون از همان مرورگر و لینک استفاده کنید.",
                "Teachers register, build and publish an exam, then send its link to students. Resume in the same browser with the original link.",
              )}
            </p>
            <p>
              {t(
                "اطلاعات فرم، پاسخ‌ها و رویدادهای اعلام‌شده در سرور ذخیره می‌شوند. معلم می‌تواند داده‌ها را حذف یا دریافت کند. برای حذف اطلاعات با معلم تماس بگیرید. محتوای خارجی ممکن است نشانی شبکه را به میزبان رسانه نشان دهد.",
                "Form details, answers and disclosed events are stored on the server. Ask your teacher for export or deletion. External media providers may receive your IP address.",
              )}
            </p>
            <p>
              {t(
                "فقط محتوای مجاز بارگذاری کنید. رویداد مرورگر به تنهایی دلیل تقلب نیست.",
                "Use authorized materials only. Browser signals alone do not prove misconduct.",
              )}
            </p>
            <button onClick={back}>{t("بازگشت", "Back")}</button>
          </section>
        )}
      </main>
      {["home", "dash", "docs", "terms", "privacy"].includes(view) && (
        <footer>
          <Social />
          <button className="flat" onClick={() => go("privacy")}>
            {t("حریم خصوصی و شرایط", "Privacy & terms")}
          </button>
        </footer>
      )}
      {toast && <aside role="alert">{toast}</aside>}
    </div>
  );
}
