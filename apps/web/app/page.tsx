"use client";
import { joinCode } from "../../../packages/exam-engine";
import { useEffect, useState } from "react";
import {
  Moon,
  Sun,
  GraduationCap,
  LogOut,
  KeyRound,
  Globe,
  Check,
  Plus,
  BookOpen,
} from "lucide-react";
import { api, User, Exam, now, notify, warn } from "../../../packages/shared";
import { en, language, t, num, date, label } from "../../../packages/i18n";
import { Account, Recovery } from "./account";
import Builder from "./builder";
import Student from "./student";
import Report from "./report";
import { Select } from "./common";
import Home from "./home";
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
    [dark, theme] = useState(false),
    [english, lang] = useState(false),
    [toast, msg] = useState(""),
    [exams, set] = useState<Exam[]>([]),
    [id, pick] = useState(""),
    [sort, order] = useState("recent"),
    [search, find] = useState(""),
    [filter, filterBy] = useState(""),
    [page, move] = useState(0),
    [busy, wait] = useState(false);
  const refresh = () => api<Exam[]>("list").then(set).catch(warn);
  useEffect(() => {
    language(localStorage.language === "en");
    lang(en);
    theme(localStorage.theme === "dark");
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
        else if (u && !s) go("dash");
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
    localStorage.theme = dark ? "dark" : "light";
  }, [dark]);
  useEffect(() => {
    if (view === "dash" && user && user.role !== "student") void refresh();
    window.scrollTo(0, 0);
  }, [view, user]);
  useEffect(() => {
    const last = Math.max(0, Math.ceil(exams.length / 10) - 1);
    if (page > last) move(last);
  }, [exams, page]);
  const current = exams.find((x) => x.id === id);
  const auth = ["login", "signup", "account"].includes(view);
  const back = () => go(slug ? "exam" : user ? "dash" : "home");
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
            onClick={() => {
              if (view === "exam" || view === "edit") return;
              back();
            }}
            dir="ltr"
          >
            <span>
              <Check />
            </span>
            JQuiz
          </button>
          {view === "home" && (
            <div className="row links">
              <a href="#features">{t("امکانات", "Features")}</a>
              <button className="flat" onClick={() => go("docs")}>
                {t("راهنما", "Guide")}
              </button>
            </div>
          )}
          <div className="row tools">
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
        {view === "home" && <Home go={go} />}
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
                } else setUser(await api<User>(view, p));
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
            {view === "signup" && (
              <>
                <label>
                  {t("نام", "Name")}
                  <input name="name" required />
                </label>
                <label className="check">
                  <input
                    name="student"
                    type="checkbox"
                    defaultChecked={!!slug}
                  />
                  {t("حساب دانش‌آموز", "Student account")}
                </label>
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
                <label>
                  {t(
                    "کد رمزساز (در صورت فعال بودن)",
                    "Authenticator code if enabled",
                  )}
                  <input name="otp" inputMode="numeric" />
                </label>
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
              {t("ادامه", "Continue")}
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
                {teacher && (
                  <button
                    className="primary"
                    onClick={() => {
                      pick("");
                      go("edit");
                    }}
                  >
                    <Plus />
                    {t("آزمون جدید", "New exam")}
                  </button>
                )}
              </div>
            </div>
            {teacher && (
              <>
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
                      <option value="recent">{t("جدیدترین", "Latest")}</option>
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
                {!list.length && (
                  <div className="panel empty">
                    <BookOpen />
                    {exams.length ? (
                      t("آزمونی پیدا نشد", "No exams found")
                    ) : (
                      <>
                        <h3>
                          {t(
                            "اولین آزمونتان را بسازید",
                            "Create your first exam",
                          )}
                        </h3>
                        <p>
                          {t(
                            "در پنج مرحله از انتخاب عنوان تا دریافت لینک کلاس همراهتان هستیم.",
                            "Five short steps take you from a title to a shareable link.",
                          )}
                        </p>
                        <button
                          className="primary"
                          onClick={() => {
                            pick("");
                            go("edit");
                          }}
                        >
                          {t("شروع طراحی", "Get started")}
                        </button>
                      </>
                    )}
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
                    { length: Math.ceil(list.length / 10) },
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
      {view === "home" && (
        <footer>
          <span dir="ltr">© JQuiz</span>
          <button className="flat" onClick={() => go("privacy")}>
            {t("حریم خصوصی و شرایط", "Privacy & terms")}
          </button>
        </footer>
      )}
      {toast && <aside role="alert">{toast}</aside>}
    </div>
  );
}
