import { useState, useRef, useEffect } from "react";
import {
  ClipboardPaste,
  ClipboardCopy,
  Check,
  ArrowDownToLine,
} from "lucide-react";
import { aiPrompt, parseQuestions } from "../../../packages/exam-engine/import";
import { notify, Q } from "../../../packages/shared";
import { num, t, label } from "../../../packages/i18n";
import { readable } from "./common";
export default function AI({
  apply,
  existing,
  response,
  write,
}: {
  response: string;
  write: (v: string) => void;
  apply: (qs: Q[], append: boolean) => void;
  existing: number;
}) {
  const [qs, review] = useState<Q[]>([]),
    [message, fail] = useState(""),
    [copied, mark] = useState(false),
    [confirm, ask] = useState(false),
    [expanded, show] = useState(false);
  const source = useRef<HTMLTextAreaElement>(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(aiPrompt());
      mark(true);
    } catch {
      show(true);
      requestAnimationFrame(() => source.current?.select());
      notify(
        t("متن انتخاب شد. آن را کپی کنید.", "Select and copy the prompt."),
      );
    }
  }
  function validate(value = response) {
    try {
      review(parseQuestions(value));
      requestAnimationFrame(() =>
        document
          .querySelector(".import-preview")
          ?.parentElement?.scrollIntoView({ block: "nearest" }),
      );
      fail("");
    } catch (e) {
      fail((e as Error).message);
      review([]);
    }
  }
  const target = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!response.trim()) return;
    const id = setTimeout(() => validate(response), 220);
    return () => clearTimeout(id);
  }, [response]);
  return (
    <section className="panel stack importer">
      <div className="ai-step">
        <i>{num(1)}</i>
        <div className="stack">
          <b>
            {t(
              "پرامپت را همراه درس یا سؤال‌ها به هوش مصنوعی بدهید.",
              "Send this prompt and your lesson or questions to your AI.",
            )}
          </b>
          <div className="row">
            <button className="primary" onClick={copy}>
              {copied ? <Check /> : <ClipboardCopy />}
              {copied ? t("کپی شد", "Copied") : t("کپی پرامپت", "Copy prompt")}
            </button>
            <button className="flat" onClick={() => show(!expanded)}>
              {expanded
                ? t("بستن متن", "Hide prompt")
                : t("مشاهدهٔ پرامپت", "View prompt")}
            </button>
          </div>
          {expanded && (
            <textarea
              readOnly
              aria-label="Prompt"
              ref={source}
              value={aiPrompt()}
            />
          )}
        </div>
      </div>
      <div className="ai-step">
        <i>{num(2)}</i>
        <div className="stack">
          <label>
            {t(
              "پاسخ کامل هوش مصنوعی را اینجا بچسبانید",
              "Paste the full AI response",
            )}
            <textarea
              ref={target}
              dir="auto"
              spellCheck={false}
              placeholder={t(
                "پاسخ کامل را از ابزار هوش مصنوعی کپی کنید…",
                "Paste your full AI response…",
              )}
              value={response}
              onChange={(e) => {
                write(e.target.value);
                review([]);
                fail("");
                ask(false);
                if (
                  (e.nativeEvent as InputEvent).inputType === "insertFromPaste"
                )
                  validate(e.target.value);
              }}
            />
          </label>
          {message && (
            <div className="error" role="alert">
              {message}
            </div>
          )}
          {!response.trim() ? (
            <button
              onClick={async () => {
                try {
                  const text = await navigator.clipboard.readText();
                  if (text.trim()) {
                    write(text);
                    validate(text);
                  } else target.current?.focus();
                } catch {
                  target.current?.focus();
                }
              }}
            >
              <ClipboardPaste />
              {t("چسباندن پاسخ", "Paste response")}
            </button>
          ) : (
            !qs.length && (
              <button onClick={() => validate()}>
                {t("بررسی و پیش‌نمایش", "Validate and preview")}
              </button>
            )
          )}
        </div>
      </div>
      {!!qs.length && (
        <div className="ai-step">
          <i>{num(3)}</i>
          <div className="stack">
            <h3>
              {num(qs.length)} {t("سؤال آماده است", "questions ready")}
            </h3>
            <p>
              {t(
                "کلیدها را قبل از تأیید بررسی کنید. پاسخ هوش مصنوعی ممکن است اشتباه باشد.",
                "Check every answer key. AI can make mistakes.",
              )}
            </p>
            <div className="import-preview">
              {qs.map((q, i) => (
                <div key={i}>
                  <small>
                    {label(q.type)} · {num(q.score)} {t("امتیاز", "pts")}
                  </small>
                  <b>
                    {num(i + 1)}. {q.title}
                  </b>
                  {q.key && q.type !== "match" && q.options.some(Boolean) && (
                    <ol>
                      {q.options.map((o, j) => (
                        <li
                          className={
                            q.key.split(",").includes(String(j))
                              ? "correct"
                              : ""
                          }
                          key={j}
                        >
                          {num(j + 1)}. {o}{" "}
                          {q.key.split(",").includes(String(j)) ? "✓" : ""}
                        </li>
                      ))}
                    </ol>
                  )}
                  <p>
                    {q.key
                      ? t("کلید · ", "Key · ") + readable(q, q.key)
                      : t("تصحیح دستی", "Manual grading")}
                  </p>
                </div>
              ))}
            </div>
            {confirm ? (
              <div className="notice stack">
                {t(
                  "تمام سؤال‌های فعلی با این مجموعه جایگزین شوند؟",
                  "Replace all current questions with this set?",
                )}
                <div className="row">
                  <button className="primary" onClick={() => apply(qs, false)}>
                    {t("تأیید جایگزینی", "Confirm replacement")}
                  </button>
                  <button onClick={() => ask(false)}>
                    {t("انصراف", "Cancel")}
                  </button>
                </div>
              </div>
            ) : (
              <div className="row">
                <button
                  className="primary"
                  onClick={() => (existing ? ask(true) : apply(qs, false))}
                >
                  <ArrowDownToLine />
                  {existing
                    ? t("جایگزینی سؤالات", "Replace questions")
                    : t("وارد کردن سؤالات", "Import questions")}
                </button>
                {!!existing && (
                  <button
                    disabled={existing + qs.length > 150}
                    onClick={() => apply(qs, true)}
                  >
                    {t("افزودن به انتها", "Append")}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
