import { Undo2 } from "lucide-react";
import { SortAnswer, CodeAnswer, FileAnswer } from "./structured";
import { useState, useEffect } from "react";
import "katex/dist/katex.min.css";
import { Field, Q } from "../../../packages/shared";
import { t, num, label } from "../../../packages/i18n";
export function Input({
  name,
  value,
  on,
  type = "text",
  required = false,
}: {
  name: string;
  value: string;
  on: (s: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label>
      {name}
      {type === "area" ? (
        <textarea value={value} onChange={(e) => on(e.target.value)} />
      ) : (
        <input
          required={required}
          type={type}
          value={value}
          onChange={(e) => on(e.target.value)}
        />
      )}
    </label>
  );
}
export function N({
  name,
  value,
  on,
  min = 0,
}: {
  name: string;
  value: number;
  on: (n: number) => void;
  min?: number;
}) {
  return (
    <label>
      {name}
      <input
        type="number"
        min={min}
        value={value || ""}
        placeholder="0"
        onChange={(e) => on(Math.max(0, +e.target.value))}
      />
    </label>
  );
}
export function Select({
  name,
  value,
  values,
  on,
}: {
  name: string;
  value: string;
  values: string[];
  on: (s: string) => void;
}) {
  return (
    <label>
      {name}
      <select value={value} onChange={(e) => on(e.target.value)}>
        {values.map((v) => (
          <option key={v} value={v}>
            {v ? label(v) : t("همه وضعیت‌ها", "All statuses")}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Check({
  name,
  value,
  on,
}: {
  name: string;
  value: boolean;
  on: (v: boolean) => void;
}) {
  return (
    <label className="check">
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => on(e.target.checked)}
      />
      {name}
    </label>
  );
}
export function Fields({ fields }: { fields: Field[] }) {
  return fields.map((f, i) =>
    ["radio", "checkbox"].includes(f.type) ? (
      <fieldset className="stack" key={i}>
        <legend>
          {f.label}
          {f.required ? " *" : ""}
        </legend>
        <small>{f.hint}</small>
        {f.options.split("|").map((x, j) => (
          <label className="check" key={j}>
            <input
              type={f.type}
              name={"f" + i}
              value={x}
              defaultChecked={f.initial?.split("|").includes(x)}
              required={f.required && f.type === "radio"}
            />
            {x}
          </label>
        ))}
      </fieldset>
    ) : (
      <label key={i}>
        {f.label}
        {f.required ? " *" : ""}
        <small>{f.hint}</small>
        {f.type === "select" ? (
          <select defaultValue={f.initial} name={"f" + i} required={f.required}>
            <option value="">
              {f.placeholder || t("انتخاب کنید", "Choose")}
            </option>
            {f.options.split("|").map((x, j) => (
              <option key={j}>{x}</option>
            ))}
          </select>
        ) : (
          <input
            type={f.type}
            placeholder={f.placeholder}
            defaultValue={f.initial}
            name={"f" + i}
            required={f.required}
          />
        )}
      </label>
    ),
  );
}
export const validNumber = (value: string) =>
  /^[+-]?(?:[0-9۰-۹٠-٩]+(?:[.٫][0-9۰-۹٠-٩]*)?|[.٫][0-9۰-۹٠-٩]+)$/.test(
    value.trim(),
  );
export const choice = (q: Q) =>
  ["boolean", "single", "multi", "image"].includes(q.type);
// Keep the source readable while the optional math renderer downloads.
function Formula({ source }: { source: string }) {
  const [katex, setKatex] = useState<typeof import("katex").default>();
  useEffect(() => {
    let active = true;
    const load = () =>
      import("katex")
        .then(({ default: renderer }) => {
          if (active) setKatex(renderer);
        })
        .catch(() => {
          /* The source remains visible offline. */
        });
    void load();
    window.addEventListener("online", load);
    return () => {
      active = false;
      window.removeEventListener("online", load);
    };
  }, []);
  if (!katex) return <span dir="ltr">{source}</span>;
  return (
    <span
      dir="ltr"
      dangerouslySetInnerHTML={{
        __html: katex.renderToString(source, {
          throwOnError: false,
          trust: false,
          maxExpand: 150,
          maxSize: 10,
        }),
      }}
    />
  );
}
export function rich(text: string) {
  return text
    .split(/(\*\*[^*]+\*\*|\$[^$]+\$)/g)
    .map((part, i) =>
      part.startsWith("**") ? (
        <strong key={i}>{part.slice(2, -2)}</strong>
      ) : part.startsWith("$") && part.endsWith("$") && part.length > 1 ? (
        <Formula key={i} source={part.slice(1, -1)} />
      ) : (
        part
      ),
    );
}
export function Answer({
  missing,
  q,
  i,
  v = "",
  on,
  slug,
  uploading,
}: {
  missing?: boolean;
  uploading?: (busy: boolean) => void;
  slug?: string;
  q: Q;
  i: number;
  v?: string;
  on: (v: string) => void;
}) {
  return (
    <section
      id={"answer-" + i}
      data-missing={missing}
      className="panel stack answer-card"
    >
      <div className="between">
        <b>
          {t("سؤال", "Question")} {num(i + 1)} {q.required ? "*" : ""}{" "}
          {q.section}
        </b>
        <div className="answer-tools">
          {choice(q) && q.type !== "multi" && (
            <button
              type="button"
              className="flat reset-choice"
              disabled={!v}
              aria-label={t("پاک کردن پاسخ", "Clear choice")}
              title={t("پاک کردن پاسخ", "Clear choice")}
              onClick={() => on("")}
            >
              <Undo2 />
            </button>
          )}
          <small>
            {num(q.score)} {t("امتیاز", "pts")}
          </small>
        </div>
      </div>
      <h3>
        {q.type === "blank" ? (
          <span className="gap-sentence">
            {rich(q.title.split("___")[0])}{" "}
            <input
              aria-label={t("جای خالی", "Missing word")}
              placeholder="…"
              value={v}
              onChange={(e) => on(e.target.value)}
            />{" "}
            {rich(q.title.split("___").slice(1).join("___"))}
          </span>
        ) : q.type === "math" ? (
          <Formula source={q.title} />
        ) : (
          rich(q.title)
        )}
      </h3>
      {missing && (
        <small role="alert" className="invalid-answer">
          {t("این سؤال به پاسخ نیاز دارد.", "Please answer this question.")}
        </small>
      )}
      {q.penalty > 0 && (
        <small className="penalty">
          {t("پاسخ اشتباه", "Wrong answer")} · {num(q.penalty)}{" "}
          {t("نمره منفی", "points deducted")}
        </small>
      )}
      {q.description && <p>{rich(q.description)}</p>}
      {q.type === "multi" && (
        <small className="multiple-hint">
          {t(
            "همهٔ گزینه‌های درست را انتخاب کنید.",
            "Select all correct answers.",
          )}
        </small>
      )}
      {/^https:\/\//.test(q.media) &&
        (/\.mp4(?:[?#]|$)/i.test(q.media) ? (
          <video controls src={q.media} />
        ) : /\.mp3(?:[?#]|$)/i.test(q.media) ? (
          <audio controls src={q.media} />
        ) : (
          <img src={q.media} alt={q.description} />
        ))}
      {q.type === "blank" ? null : q.type === "order" && q.items?.length ? (
        <SortAnswer q={q} v={v} on={on} />
      ) : q.type === "code" ? (
        <CodeAnswer value={v} on={on} />
      ) : q.type === "number" ? (
        <label>
          {t("پاسخ عددی", "Numeric answer")}
          <input
            dir="ltr"
            inputMode="decimal"
            placeholder="0.00"
            value={v}
            aria-invalid={!!v && !validNumber(v)}
            onChange={(e) => on(e.target.value.replaceAll("−", "-"))}
          />
          {v && !validNumber(v) && (
            <small className="invalid-answer" role="alert">
              {t(
                "عدد را بدون جداکنندهٔ هزارگان بنویسید، مثلاً ۱۲٫۵",
                "Enter a number without thousands separators, e.g. 12.5.",
              )}
            </small>
          )}
        </label>
      ) : q.type === "file" ? (
        <FileAnswer
          slug={slug}
          index={i}
          value={v}
          on={on}
          uploading={uploading}
        />
      ) : q.items?.length && q.type === "match" ? (
        <div className="stack match-board">
          {q.items.map((_, j) => {
            const a = v ? v.split(",") : Array(q.items.length).fill("");
            return (
              <label key={j}>
                {q.options[j]}
                <select
                  value={a[j] || ""}
                  onChange={(e) => {
                    a[j] = e.target.value;
                    on(
                      a.every(Boolean)
                        ? a.join(",")
                        : a.every((x: string) => !x)
                          ? ""
                          : a.join(","),
                    );
                  }}
                >
                  <option value="">{t("انتخاب کنید", "Choose")}</option>
                  {q.items.map((x, k) => (
                    <option
                      key={k}
                      disabled={a.includes(String(k)) && a[j] !== String(k)}
                      value={k}
                    >
                      {x}
                    </option>
                  ))}
                </select>
              </label>
            );
          })}
        </div>
      ) : choice(q) ? (
        q.options.map((o, j) => {
          const a = v ? v.split(",") : [];
          const yes = a.includes(String(j));
          return (
            <label className={"option " + (yes ? "chosen" : "")} key={j}>
              <input
                type={q.type === "multi" ? "checkbox" : "radio"}
                name={"q" + i}
                checked={yes}
                onChange={() =>
                  on(
                    q.type === "multi"
                      ? (yes
                          ? a.filter((x) => x !== String(j))
                          : [...a, String(j)]
                        ).join(",")
                      : String(j),
                  )
                }
              />
              <span className="letter" aria-hidden>
                {yes ? "✓" : num(j + 1)}
              </span>
              <span className="option-text">{rich(o)}</span>
            </label>
          );
        })
      ) : (
        <Input
          name={t("پاسخ شما", "Your answer")}
          value={v}
          on={on}
          type={q.type === "essay" ? "area" : "text"}
        />
      )}
    </section>
  );
}
export function readable(q: Q, v: string) {
  if (q.type === "file" && v) return t("فایل پیوست", "Attachment");
  if (q.items?.length && v)
    return v
      .split(",")
      .map(
        (x, j) =>
          (q.type === "match" ? q.options[j] + " ← " : "") +
          (x === "" ? "—" : q.items[+x]),
      )
      .join(q.type === "match" ? "\n" : "، ");
  return choice(q) && v
    ? v
        .split(",")
        .map((x) => q.options[+x])
        .join("، ")
    : v;
}
