import { csvCell, median } from "../../../packages/exam-engine";
import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  api,
  Attempt,
  Exam,
  link,
  now,
  warn,
  notify,
  percent,
  total,
  score,
} from "../../../packages/shared";
import { t, num, label, date } from "../../../packages/i18n";
import { Input, readable } from "./common";
function download(data: string, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data]));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export default function Report({
  exam: e,
  refresh,
  back,
}: {
  exam: Exam;
  refresh: () => void;
  back: () => void;
}) {
  const [rows, set] = useState<Attempt[]>([]),
    [detail, open] = useState<Attempt>(),
    [grading, setGrading] = useState(false),
    sequence = useRef(0),
    fetching = useRef(false),
    examLink = useRef<HTMLInputElement>(null),
    resumeLink = useRef<HTMLInputElement>(null),
    [search, find] = useState(""),
    [invite, show] = useState(""),
    [term, filter] = useState(""),
    [resume, share] = useState(""),
    [version, choose] = useState(0),
    [onlyFlag, flagged] = useState(false);
  const id = e.id,
    url = link(e.slug) + (invite ? "?invite=" + invite : "");
  async function copy(input: HTMLInputElement | null) {
    if (!input) return;
    try {
      await navigator.clipboard.writeText(input.value);
      notify(t("کپی شد", "Copied"));
    } catch {
      input.focus();
      input.select();
      notify(
        t(
          "لینک انتخاب شد. از منوی گوشی یا مرورگر آن را کپی کنید.",
          "Link selected. Copy it from your browser menu.",
        ),
      );
    }
  }
  function load() {
    const serial = ++sequence.current;
    fetching.current = true;
    api<Attempt[]>("report", { id })
      .then((next) => {
        if (serial !== sequence.current) return;
        set(next);
        // Keep in-progress reviews live. Preserve unsaved feedback after grading opens.
        open((current) =>
          current && current.state !== "done"
            ? next.find((row) => row.id === current.id)
            : current,
        );
      })
      .catch((e) => {
        if (serial === sequence.current) warn(e);
      })
      .finally(() => {
        if (serial === sequence.current) fetching.current = false;
      });
  }
  useEffect(() => {
    load();
    const timer = setInterval(() => {
      if (!fetching.current) load();
    }, 6000);
    return () => {
      sequence.current++;
      clearInterval(timer);
    };
  }, [id]);
  function act(op: string, p: object = {}) {
    api(op, { id, ...p })
      .then(() => {
        load();
        refresh();
        notify(t("انجام شد", "Done"));
      })
      .catch(warn);
  }
  function manage(a: Attempt, action: string, p: object = {}) {
    act("manage", { attempt: a.id, action, ...p });
  }
  const termLower = search.trim().toLowerCase();
  const group = rows.filter(
    (x) =>
      (!version || x.version === version) &&
      (!onlyFlag || x.flag) &&
      x.person.join(" ").toLowerCase().includes(termLower),
  );
  const events = group
    .flatMap((x) => x.events)
    .filter((x) => x.policy !== "[]");
  const distribution = new Map<string, number>();
  for (const entry of events)
    distribution.set(entry.kind, (distribution.get(entry.kind) || 0) + 1);
  const done = group.filter((a) => a.state === "done"),
    graded = done.filter((a) => a.grades.every((g) => g.score !== null)),
    scores = graded.map(percent).sort((a, b) => a - b),
    n = scores.length;
  const mean = (v: number[]) => v.reduce((x, y) => x + y, 0) / v.length;
  const table = [
    ["Participant", "Status", "Score", "Total", "Percent", "Flag"],
    ...group.map((a) => [
      a.person.join(" / "),
      a.state,
      a.state === "done" && a.grades.every((g) => g.score !== null)
        ? score(a)
        : "",
      total(a),
      a.state === "done" && a.grades.every((g) => g.score !== null)
        ? percent(a)
        : "",
      a.flag,
    ]),
  ];
  const csv = () =>
    download(
      "\uFEFF" + table.map((row) => row.map(csvCell).join(",")).join("\r\n"),
      "results.csv",
    );
  async function xlsx() {
    const Excel = await import("exceljs");
    const book = new Excel.Workbook();
    const sheet = book.addWorksheet("JQuiz");
    sheet.addRows(table);
    const blob = new Blob([await book.xlsx.writeBuffer()]);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "results.xlsx";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const a = detail;
  if (a)
    return (
      <div className="stack">
        <div className="between">
          <h2 dir="auto">
            {a.displayName ||
              a.person.filter(Boolean).join(" · ") ||
              t("بدون نام", "Anonymous")}
          </h2>
          <button onClick={() => open(undefined)}>{t("بازگشت", "Back")}</button>
        </div>
        {a.fields.map((f, i) => (
          <p key={i}>
            {f.label} · {a.person[i]}
          </p>
        ))}
        {a.questions.map((q, i) => (
          <div className="panel stack" key={i}>
            <b>
              {q.title} · {num(q.score)}
            </b>
            <p>
              {q.type === "file" && a.answers[i] ? (
                <button
                  onClick={() =>
                    api<{ mime: string; content: string }>("file", {
                      id,
                      file: a.answers[i],
                    })
                      .then((f) => {
                        const anchor = document.createElement("a");
                        anchor.download = "answer." + f.mime.split("/")[1];
                        anchor.href = "data:" + f.mime + ";base64," + f.content;
                        anchor.click();
                      })
                      .catch(warn)
                  }
                >
                  {t("دانلود پاسخ", "Download answer")}
                </button>
              ) : (
                readable(q, a.answers[i]) || "—"
              )}
            </p>
            <small>
              {t("کلید", "Key")} · {readable(q, q.key)} {q.rubric}
            </small>
            {a.grades[i] && (
              <div className="grid2" id={"grade-" + i}>
                <Input
                  type="number"
                  name={t("نمره", "Score")}
                  value={String(a.grades[i].score ?? "")}
                  on={(v) =>
                    open({
                      ...a,
                      grades: a.grades.map((g, j) =>
                        i === j ? { ...g, score: v === "" ? null : +v } : g,
                      ),
                    })
                  }
                />
                <Input
                  name={t("بازخورد", "Feedback")}
                  value={a.grades[i].feedback}
                  on={(feedback) =>
                    open({
                      ...a,
                      grades: a.grades.map((g, j) =>
                        i === j ? { ...g, feedback } : g,
                      ),
                    })
                  }
                />
              </div>
            )}
          </div>
        ))}
        {a.state === "done" && (
          <button
            className="primary"
            disabled={grading}
            onClick={() => {
              const invalid = a.grades.findIndex(
                ({ score }, i) =>
                  score === null ||
                  !Number.isFinite(score) ||
                  score < -a.questions[i].penalty ||
                  score > a.questions[i].score,
              );
              if (invalid >= 0) {
                const q = a.questions[invalid];
                document
                  .querySelector<HTMLInputElement>(
                    "#grade-" + invalid + " input",
                  )
                  ?.focus();
                notify(
                  t(
                    "نمرهٔ سؤال " +
                      num(invalid + 1) +
                      " را بین " +
                      num(-q.penalty || 0) +
                      " و " +
                      num(q.score) +
                      " وارد کنید.",
                    "Enter a score between " +
                      (-q.penalty || 0) +
                      " and " +
                      q.score +
                      " for question " +
                      (invalid + 1) +
                      ".",
                  ),
                );
                return;
              }
              setGrading(true);
              api("manage", {
                id,
                attempt: a.id,
                action: "grade",
                grades: a.grades,
                etag: a.etag,
              })
                .then(() => {
                  open(undefined);
                  load();
                })
                .catch(warn)
                .finally(() => setGrading(false));
            }}
          >
            {t("ثبت نمره", "Save grade")}
          </button>
        )}
        {!!a.history.length && (
          <details className="panel">
            <summary>{t("سابقهٔ تغییر نمره", "Grade history")}</summary>
            {a.history.map((item, j) => {
              const entry = JSON.parse(item.detail);
              return (
                <p key={j}>
                  {date(item.stamp)} ·{" "}
                  <bdi dir="ltr">
                    {entry.before.join(", ")} → {entry.after.join(", ")}
                  </bdi>
                </p>
              );
            })}
          </details>
        )}
        <div className="between">
          <h3>JQuiz Guard</h3>
          <button
            onClick={() =>
              api("timeline", { id, attempt: a.id })
                .then((log) => download(JSON.stringify(log), "timeline.json"))
                .catch(warn)
            }
          >
            {t("دریافت تمام رویدادها", "Export all events")}
          </button>
        </div>
        <Input
          name={t("جستجوی رویداد", "Search events")}
          value={term}
          on={filter}
        />
        {a.events
          .filter((x) => (x.kind + label(x.kind) + x.action).includes(term))
          .map((x, i) => (
            <div className="between" key={i}>
              <span>{label(x.kind)}</span>
              {date(x.stamp)} · {label(x.action)}
              {x.duration != null && (
                <small>
                  {num(x.duration)} {t("ثانیه (تقریبی)", "seconds (approx.)")}
                </small>
              )}
            </div>
          ))}
        <button
          onClick={() => {
            if (confirm(t("اطلاعات حذف شود؟", "Erase participant data?"))) {
              manage(a, "erase");
              open(undefined);
            }
          }}
        >
          {t("حذف شرکت‌کننده", "Erase participant")}
        </button>
      </div>
    );
  return (
    <div className="stack">
      <div className="between">
        <h2>{e.live?.title || e.draft.title}</h2>
        <button onClick={back}>{t("آزمون‌های من", "My exams")}</button>
      </div>
      <div className="panel between share-panel">
        <div className="stack grow">
          <b>
            {t("لینک شرکت در آزمون", "Exam link")} · v{e.version}
          </b>
          {e.live?.private && !invite && (
            <p className="notice">
              {t(
                "این آزمون خصوصی است. برای هر دانش‌آموز دعوت‌نامهٔ جدید بسازید.",
                "Private exam. Create a separate invite for each student.",
              )}
            </p>
          )}
          {invite && (
            <button onClick={() => show("")}>
              {t("بازگشت به لینک اصلی", "Back to main link")}
            </button>
          )}
          <input
            aria-label="Exam link"
            ref={examLink}
            value={url}
            readOnly
            dir="ltr"
            onFocus={(e) => e.target.select()}
          />
          <div className="row">
            <button
              className="primary"
              disabled={e.live?.private && !invite}
              onClick={() => copy(examLink.current)}
            >
              {t("کپی لینک", "Copy link")}
            </button>
            <button
              onClick={() =>
                api<string>("invite", { id }).then(show).catch(warn)
              }
            >
              {t("دعوت یک‌بارمصرف", "Single-use invite")}
            </button>
            <button
              onClick={() => {
                if (
                  confirm(
                    t(
                      "لینک قبلی و دسترسی نشست‌ها لغو شود؟",
                      "Revoke link and session access?",
                    ),
                  )
                ) {
                  show("");
                  act("rotate");
                }
              }}
            >
              {t("تعویض لینک", "Rotate link")}
            </button>
          </div>
        </div>
        {(!e.live?.private || invite) && (
          <QRCodeSVG value={url} marginSize={3} />
        )}
      </div>
      <div className="between">
        <h3>{t("نظارت و نتایج", "Monitor & results")}</h3>
        <div className="row">
          <button onClick={() => act("release")}>
            {e.released
              ? t("پنهان کردن نتایج", "Hide results")
              : t("انتشار نتایج", "Release results")}
          </button>
          <button
            onClick={() => {
              const message = prompt(t("پیام", "Message"));
              if (message) act("broadcast", { message });
            }}
          >
            {t("پیام همگانی", "Broadcast")}
          </button>
          <details className="exports">
            <summary>
              {t("خروجی", "Export")}
              {group.length !== rows.length && " · " + num(group.length)}
            </summary>
            <div className="row">
              <button onClick={() => xlsx().catch(warn)}>XLSX</button>
              <button onClick={csv}>CSV</button>
              <button
                onClick={() => download(JSON.stringify(group), "results.json")}
              >
                JSON
              </button>
              <button onClick={() => window.print()}>
                {t("چاپ / PDF", "Print / PDF")}
              </button>
            </div>
          </details>
        </div>
      </div>
      <div className="stats">
        {[
          group.length,
          done.length,
          group.filter((x) => x.flag).length,
          group.filter((x) => x.state === "active").length,
          group.filter((x) => x.state === "waiting").length,
          group.filter((x) => x.state !== "done" && now() - x.seen > 20).length,
        ].map((x, i) => (
          <div key={i} className="panel">
            <small>
              {
                [
                  t("کل", "Total"),
                  label("done"),
                  label("flag"),
                  label("active"),
                  label("waiting"),
                  label("offline"),
                ][i]
              }
            </small>
            <h2>{num(x)}</h2>
          </div>
        ))}
      </div>
      {resume && (
        <section className="panel stack">
          <p>
            {t(
              "لینک ادامهٔ یک‌بارمصرف برای همین دانش‌آموز تا ۱۰ دقیقه اعتبار دارد.",
              "This one-time recovery link expires in 10 minutes.",
            )}
          </p>
          <input
            dir="ltr"
            readOnly
            ref={resumeLink}
            value={resume}
            onFocus={(e) => e.target.select()}
          />
          <button onClick={() => copy(resumeLink.current)}>
            {t("کپی لینک ادامه", "Copy resume link")}
          </button>
        </section>
      )}
      <div className="row">
        <select
          aria-label="Version"
          value={version}
          onChange={(ev) => choose(+ev.target.value)}
        >
          <option value={0}>{t("همهٔ نسخه‌ها", "All versions")}</option>
          {Array.from(new Set(rows.map((x) => x.version))).map((v) => (
            <option key={v} value={v}>
              {t("نسخهٔ ", "Version ")}
              {num(v)}
            </option>
          ))}
        </select>
        <label className="check">
          <input
            type="checkbox"
            checked={onlyFlag}
            onChange={(e) => flagged(e.target.checked)}
          />
          {t("فقط علامت‌دارها", "Flagged only")}
        </label>
      </div>
      {!!events.length && (
        <details className="panel">
          <summary>JQuiz Guard · {num(events.length)}</summary>
          {Array.from(distribution).map(([k, n]) => (
            <div key={k} className="between">
              {label(k)}
              <progress value={n} max={events.length} />
              {num(n)}
            </div>
          ))}
        </details>
      )}
      {!!n && (
        <details className="panel">
          <summary>{t("تحلیل نتایج", "Analytics")}</summary>
          {[
            mean(scores),
            scores[0],
            scores[n - 1],
            median(scores)!,
            (100 * graded.filter((a) => percent(a) >= a.pass).length) / n,
            (100 * done.length) / group.length,
          ].map((x, i) => (
            <div className="between" key={i}>
              {
                [
                  t("میانگین", "Mean"),
                  t("کمینه", "Min"),
                  t("بیشینه", "Max"),
                  t("میانه", "Median"),
                  t("قبولی", "Passed"),
                  t("تکمیل", "Completion"),
                ][i]
              }
              <progress max={100} value={Math.max(0, x)} />
              {num(x)}%
            </div>
          ))}
          <p>
            {t("میانگین زمان (ثانیه)", "Mean duration (s)")}{" "}
            {num(mean(graded.map((x) => x.finished - x.started)))}
          </p>
          <h3>{t("توزیع درصدها", "Score distribution")}</h3>
          {[0, 20, 40, 60, 80].map((lo) => {
            const amount = scores.filter(
              (v) => (lo === 0 || v >= lo) && (lo === 80 || v < lo + 20),
            ).length;
            return (
              <div className="between" key={lo}>
                {num(lo)}–{num(lo + 20)}٪<progress value={amount} max={n} />
                {num(amount)}
              </div>
            );
          })}
          <h3>{t("درصد پاسخ کاملاً درست", "Full credit by question")}</h3>
          {Array.from(new Set(graded.map((x) => x.version))).flatMap((v) => {
            const items = new Map<
              number,
              { title: string; correct: number; count: number }
            >();
            for (const attempt of graded.filter((x) => x.version === v))
              attempt.questions.forEach((q, j) => {
                const index = attempt.indices[j],
                  item = items.get(index) || {
                    title: q.title,
                    count: 0,
                    correct: 0,
                  };
                item.count++;
                if (attempt.grades[j].score === q.score) item.correct++;
                items.set(index, item);
              });
            return Array.from(items).map(([index, x]) => (
              <p key={v + "-" + index}>
                v{v} · {x.title} · {num((100 * x.correct) / x.count)}%
              </p>
            ));
          })}
        </details>
      )}
      <input
        placeholder={t("جستجوی شرکت‌کننده", "Find participant")}
        value={search}
        onChange={(e) => find(e.target.value)}
      />
      {!rows.length && (
        <p>{t("هنوز کسی شرکت نکرده است.", "No attempts yet.")}</p>
      )}
      {rows.length > 0 && group.length === 0 && (
        <p role="status">
          {t(
            "با این جست‌وجو یا فیلتر کسی پیدا نشد.",
            "No matching participants.",
          )}
        </p>
      )}
      {group.map((x) => (
        <div key={x.id} className="panel stack">
          <div className="between">
            <div>
              <h3 dir="auto">
                {x.displayName ||
                  x.person.filter(Boolean).join(" · ") ||
                  t("بدون نام", "Anonymous")}{" "}
                {x.flag ? "⚑" : ""}
              </h3>
              {x.displayName && x.person.length > 1 && (
                <small>
                  {x.person
                    .map((v, i) =>
                      v &&
                      !x.displayName!.split(" ").includes(v) &&
                      v !== x.displayName
                        ? x.fields[i].label + " · " + v
                        : "",
                    )
                    .filter(Boolean)
                    .join(" / ")}
                </small>
              )}
            </div>
            {label(x.state)} ·{" "}
            {x.state === "done"
              ? x.grades.some((g) => g.score === null)
                ? t("تصحیح لازم", "Pending")
                : num(score(x)) + " / " + num(total(x))
              : num(Math.max(0, x.deadline - now())) + " s"}
          </div>
          <small>
            {date(x.seen)} ·{" "}
            {num(Object.values(x.answers).filter(Boolean).length)} /{" "}
            {num(x.questions.length)} · {num(x.events.length)}{" "}
            {t("رویداد", "events")} · {label(x.events[0]?.kind || "")}
          </small>
          <div className="row">
            <button className="primary" onClick={() => open(x)}>
              {t("بررسی", "Review")}
            </button>
            {!!x.flag && (
              <button onClick={() => manage(x, "review")}>
                {t("رفع پرچم", "Clear flag")}
              </button>
            )}
            {x.state !== "done" && (
              <>
                <button
                  onClick={() =>
                    manage(x, x.state === "active" ? "lock" : "unlock")
                  }
                >
                  {x.state === "active"
                    ? label("lock")
                    : t("آزادسازی", "Unlock")}
                </button>
                {x.state !== "waiting" && (
                  <>
                    <button
                      onClick={() => {
                        const minutes = Number(
                          prompt(
                            t("زمان اضافه (دقیقه)", "Additional minutes"),
                            "5",
                          ),
                        );
                        if (minutes > 0) manage(x, "extend", { minutes });
                      }}
                    >
                      {t("زمان اضافه", "Extra time")}
                    </button>
                    <button
                      onClick={() =>
                        api<string>("manage", {
                          id,
                          attempt: x.id,
                          action: "resume",
                        })
                          .then((token) => {
                            share(link(e.slug) + "?resume=" + token);
                            notify(
                              t(
                                "لینک ادامه بالای فهرست قرار گرفت.",
                                "Recovery link above the list.",
                              ),
                            );
                          })
                          .catch(warn)
                      }
                    >
                      {t("لینک ادامه", "Resume link")}
                    </button>
                  </>
                )}
                <button
                  onClick={() => {
                    const message = prompt(t("پیام", "Message"));
                    if (message) manage(x, "message", { message });
                  }}
                >
                  {t("پیام", "Message")}
                </button>
                <button
                  onClick={() => {
                    if (
                      confirm(
                        t(
                          "دسترسی این نشست برای همیشه لغو شود؟",
                          "Permanently revoke this session?",
                        ),
                      )
                    )
                      manage(x, "revoke");
                  }}
                >
                  {t("لغو نشست", "Revoke session")}
                </button>
                <button
                  onClick={() => {
                    if (confirm(t("پایان؟", "End attempt?"))) manage(x, "end");
                  }}
                >
                  {t("پایان", "End")}
                </button>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
