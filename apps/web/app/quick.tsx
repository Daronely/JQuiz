import { useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  Check,
  ClipboardCopy,
  ClipboardPaste,
  Link2,
  Sparkles,
  PenLine,
  Copy,
  ExternalLink,
  GraduationCap,
  FileCheck2,
  Clock3,
  Shield,
  WandSparkles,
  X,
  ArrowUpRight,
  LoaderCircle,
} from "lucide-react";
import {
  fullPrompt,
  exampleExam,
  parseExam,
} from "../../../packages/exam-engine/quick";
import { Draft, notify } from "../../../packages/shared";
import { t, num, date, en } from "../../../packages/i18n";
import { readable } from "./common";

export function Desk({ children }: { children: React.ReactNode }) {
  const [heart, pet] = useState(0);
  return (
    <section className="desk">
      <div className="landscape" dir="ltr">
        <div className="art">
          <button
            className="pet"
            aria-label={t("تشویق جغد", "Cheer the owl")}
            onClick={() => pet((v) => v + 1)}
          >
            {heart > 0 && (
              <i key={heart} aria-hidden>
                ✦
              </i>
            )}
          </button>
        </div>
        <div className="twinkles" aria-hidden="true">
          <i>✦</i>
          <i>✧</i>
          <i>✦</i>
        </div>
      </div>
      <div className="desk-wrap">
        <div className="desk-text">
          <div className="academy-name">
            <WandSparkles />
            {t("آزمون‌ساز هوشمند", "Smart quiz maker")}
          </div>
          <h1>
            {t("از متن تا ", "From text to ")}
            <strong>
              {t("آزمون", "quiz")}
              <svg viewBox="0 0 170 16" aria-hidden>
                <path
                  d="M4 13 Q75 -4 166 8 Q115 6 86 13"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </svg>
            </strong>
          </h1>
          <p>
            {t(
              "پرامپت را با متن درس یا سؤال‌ها به هوش مصنوعی بدهید. پاسخش را اینجا بچسبانید و لینک آزمون را بگیرید.",
              "Give your AI the prompt and a lesson or questions. Paste its reply here to get your quiz link.",
            )}
          </p>
          {children}
        </div>
      </div>
    </section>
  );
}
export function Quick({
  home,
  raw,
  title,
  rename,
  write,
  run,
  manual,
  join,
  busy,
  problem,
}: {
  home: boolean;
  raw: string;
  title?: string;
  rename: (text: string) => void;
  write: (s: string) => void;
  run: (d: Draft, edit: boolean) => void;
  manual: () => void;
  join: () => void;
  busy: boolean;
  problem: string;
}) {
  const [copied, mark] = useState(false),
    [expanded, show] = useState(false),
    [editing, edit] = useState(false);
  const source = useRef<HTMLTextAreaElement>(null),
    target = useRef<HTMLTextAreaElement>(null),
    box = useRef<HTMLElement>(null);
  const { parsed, err } = useMemo(() => {
    if (!raw.trim()) return {};
    try {
      return { parsed: parseExam(raw) };
    } catch (e) {
      return { err: (e as Error).message };
    }
  }, [raw, en]);
  const draft = parsed
    ? { ...parsed, title: title?.trim() || parsed.title }
    : undefined;
  const focusText = () => {
    edit(true);
    requestAnimationFrame(() => {
      target.current?.focus({ preventScroll: true });
      box.current?.scrollIntoView({ block: "start" });
    });
  };
  async function copy() {
    try {
      await navigator.clipboard.writeText(fullPrompt());
      mark(true);
    } catch {
      show(true);
      requestAnimationFrame(() => {
        source.current?.select();
        source.current?.scrollIntoView({ block: "center" });
      });
    }
  }
  const promptButton = (
    <button className="primary" onClick={copy}>
      {copied ? <Check /> : <ClipboardCopy />}
      {copied
        ? t("پرامپت کپی شد", "Prompt copied")
        : t("کپی پرامپت", "Copy prompt")}
    </button>
  );
  return (
    <>
      {home && (
        <Desk>
          <div className="desk-actions">
            {promptButton}
            <button onClick={focusText}>
              {t("پاسخ را دارم", "Paste reply")}
              <ArrowDown />
            </button>
            <button className="flat join-short" onClick={join}>
              <GraduationCap />
              {t("شرکت در آزمون", "Join quiz")}
            </button>
          </div>
        </Desk>
      )}
      <section className="quick" ref={box} id="create">
        <div className="between quick-heading">
          <h2>
            <Sparkles />
            {t("ساخت سریع", "Quick create")}
          </h2>
          <button
            className="flat"
            onClick={manual}
            aria-label={
              home
                ? t("ساخت آزمون", "Create an exam")
                : t("آزمون جدید", "New exam")
            }
          >
            <PenLine />
            {t("ساخت دستی", "Build manually")}
          </button>
        </div>
        <div className="panel stack quick-pane">
          {!home && (
            <div className="between quick-intro">
              <p>
                {t(
                  "پرامپت را با درس یا سؤالاتتان به هوش مصنوعی بدهید.",
                  "Send this prompt and your lesson to your AI.",
                )}
              </p>
              {promptButton}
            </div>
          )}
          <div className="between quick-label">
            {draft && !editing ? (
              <button className="flat" onClick={focusText}>
                {t("ویرایش متن پاسخ", "Edit pasted text")}
              </button>
            ) : (
              <label htmlFor="reply">
                {t("پاسخ هوش مصنوعی", "AI response")}
              </label>
            )}
            <button className="flat" onClick={() => show(!expanded)}>
              {expanded
                ? t("بستن پرامپت", "Hide prompt")
                : t("مشاهدهٔ پرامپت", "View prompt")}
            </button>
          </div>
          {expanded && (
            <textarea
              className="prompt-text"
              ref={source}
              onFocus={(e) => e.target.select()}
              aria-label={t("پرامپت ساخت آزمون", "Exam prompt")}
              readOnly
              value={fullPrompt()}
            />
          )}
          {(!draft || editing) && (
            <div className="paste-area">
              <textarea
                id="reply"
                autoComplete="off"
                disabled={busy}
                dir="auto"
                ref={target}
                spellCheck={false}
                value={raw}
                onChange={(e) => {
                  write(e.target.value);
                  edit(
                    (e.nativeEvent as InputEvent).inputType !==
                      "insertFromPaste",
                  );
                }}
                placeholder={t(
                  "تمام پاسخ را اینجا بچسبانید…",
                  "Paste the entire response here…",
                )}
              />
              {!raw && (
                <button
                  className="flat paste"
                  onClick={async () => {
                    try {
                      const txt = await navigator.clipboard.readText();
                      if (!txt) throw Error();
                      write(txt);
                      edit(false);
                    } catch {
                      focusText();
                      notify(
                        t(
                          "داخل کادر، گزینهٔ چسباندن را بزنید.",
                          "Paste directly into the box.",
                        ),
                      );
                    }
                  }}
                >
                  <ClipboardPaste />
                  {t("چسباندن", "Paste")}
                </button>
              )}
            </div>
          )}
          {err && (
            <div className="error" role="alert">
              {err}
            </div>
          )}
          {draft && (
            <div className="ready stack" aria-live="polite">
              <div className="between">
                <label className="quick-name">
                  <PenLine aria-hidden />
                  <input
                    aria-label={t("عنوان آزمون", "Exam title")}
                    maxLength={140}
                    dir="auto"
                    value={title ?? draft.title}
                    placeholder={draft.title}
                    onFocus={(e) => e.currentTarget.select()}
                    disabled={busy}
                    onChange={(e) => rename(e.target.value)}
                    onBlur={() => {
                      if (title !== undefined && !title.trim())
                        rename(draft.title);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.currentTarget.blur();
                    }}
                  />
                </label>
                <button
                  className="flat clear-import"
                  aria-label={t("پاک کردن", "Clear")}
                  title={t("پاک کردن", "Clear")}
                  disabled={busy}
                  onClick={() => write("")}
                >
                  <X />
                </button>
              </div>
              <div className="facts row">
                <span>
                  <FileCheck2 />
                  {num(draft.questions.length)} {t("سؤال", "questions")}
                </span>
                <span>
                  <Clock3 />
                  {num(draft.minutes)} {t("دقیقه", "min")}
                </span>
                <span>
                  <Shield />
                  {Object.keys(draft.guard).length === 0
                    ? t("بدون نظارت", "No monitoring")
                    : Object.keys(draft.guard).length === 15
                      ? t("ظالمانه", "Ruthless")
                      : draft.guard.fullscreen
                        ? t("نظارت دقیق", "Extended monitoring")
                        : t("نظارت معمولی", "Standard monitoring")}
                </span>
              </div>
              <small>
                {draft.fields.map((f) => f.label).join(t("، ", ", "))} ·{" "}
                {draft.release
                  ? t("نمایش نمره بعد از تصحیح", "Show scores when graded")
                  : t("انتشار نمره با معلم", "Teacher releases scores")}
                {draft.showKey && t(" · با کلید پاسخ", " · keys visible")}
                {draft.showExplanation &&
                  t(" · با توضیح پاسخ", " · explanations visible")}
                {draft.account && t(" · ورود با حساب", " · account required")}
                {draft.waiting && t(" · با تأیید معلم", " · teacher admission")}
                {!!draft.start && " · " + date(draft.start)}
                {!!draft.end && " — " + date(draft.end)}
              </small>
              <details>
                <summary>
                  {t(
                    "بررسی سؤال‌ها و پاسخ‌های درست",
                    "Review questions and answers",
                  )}
                </summary>
                <small>
                  {t(
                    "پیش از انتشار، پاسخ‌های پیشنهادی را بررسی کنید.",
                    "Check suggested answers before publishing.",
                  )}
                </small>
                <ol>
                  {draft.questions.map((q, i) => (
                    <li key={i}>
                      <b>
                        {num(i + 1)}. {q.title}
                      </b>
                      {q.type !== "match" && q.options.some(Boolean) && (
                        <p>{q.options.join(" · ")}</p>
                      )}
                      <p>
                        {q.key
                          ? readable(q, q.key)
                          : t("تصحیح دستی", "Manual grading")}{" "}
                        · {num(q.score)} {t("امتیاز", "pts")}
                      </p>
                    </li>
                  ))}
                </ol>
              </details>
            </div>
          )}
          {problem && (
            <div className="error" role="alert">
              {problem}
            </div>
          )}
          <div className="between quick-end">
            {draft ? (
              <button
                className="flat"
                disabled={busy}
                onClick={() => run(draft, true)}
              >
                <PenLine />
                {t("ویرایش قبل از انتشار", "Edit before publishing")}
              </button>
            ) : !raw ? (
              <button
                className="flat"
                onClick={() => {
                  write(JSON.stringify(exampleExam(), null, 2));
                  edit(false);
                }}
              >
                {t("امتحان با نمونه", "Try example")}
              </button>
            ) : (
              <button className="flat" onClick={() => write("")}>
                {t("پاک کردن", "Clear")}
              </button>
            )}
            <button
              className="primary"
              disabled={!draft || busy}
              onClick={() => draft && run(draft, false)}
            >
              {busy ? <LoaderCircle className="spin" /> : <Link2 />}
              {t("انتشار و دریافت لینک", "Publish and get link")}
            </button>
          </div>
        </div>
        {home && (
          <button className="flat student-door" onClick={join}>
            <GraduationCap />
            {t("لینک دارید؟ ورود به آزمون", "Have a link? Join a quiz")}
            <ArrowUpRight />
          </button>
        )}
      </section>
    </>
  );
}
export function LiveLink({ url, back }: { url: string; back: () => void }) {
  const ref = useRef<HTMLInputElement>(null),
    [copied, mark] = useState(false);
  return (
    <section className="panel narrow stack live-link">
      <FileCheck2 />
      <h2>{t("لینک آزمون آماده است", "Your exam link is ready")}</h2>
      <input
        readOnly
        dir="ltr"
        ref={ref}
        aria-label="Exam link"
        value={url}
        onFocus={(e) => e.target.select()}
      />
      <button
        className="primary"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            mark(true);
          } catch {
            mark(false);
            ref.current?.focus();
            ref.current?.select();
            notify(
              t(
                "لینک انتخاب شد. از منوی گوشی یا مرورگر آن را کپی کنید.",
                "Link selected. Copy it from your browser menu.",
              ),
            );
          }
        }}
      >
        {copied ? <Check /> : <Copy />}
        {copied ? t("کپی شد", "Copied") : t("کپی لینک", "Copy link")}
      </button>
      <div className="between">
        <a href={url} target="_blank" rel="noopener noreferrer">
          {t("باز کردن آزمون", "Open exam")} <ExternalLink />
        </a>
        <button className="flat" onClick={back}>
          {t("آزمون‌های من", "My exams")}
        </button>
      </div>
    </section>
  );
}
