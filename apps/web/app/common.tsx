import katex from "katex";
import "katex/dist/katex.min.css";
import { api, warn, Field, Q } from "../../../packages/shared";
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
export const choice = (q: Q) =>
  ["boolean", "single", "multi", "image"].includes(q.type);
function rich(text: string) {
  return text.split(/(\*\*[^*]+\*\*|\$[^$]+\$)/g).map((part, i) =>
    part.startsWith("**") ? (
      <strong key={i}>{part.slice(2, -2)}</strong>
    ) : part.startsWith("$") && part.endsWith("$") && part.length > 1 ? (
      <span
        dir="ltr"
        key={i}
        dangerouslySetInnerHTML={{
          __html: katex.renderToString(part.slice(1, -1), {
            throwOnError: false,
            trust: false,
            maxExpand: 150,
            maxSize: 10,
          }),
        }}
      />
    ) : (
      part
    ),
  );
}
export function Answer({
  q,
  i,
  v = "",
  on,
  slug,
}: {
  slug?: string;
  q: Q;
  i: number;
  v?: string;
  on: (v: string) => void;
}) {
  return (
    <section id={"answer-" + i} className="panel stack answer-card">
      <div className="between">
        <b>
          {t("سؤال", "Question")} {num(i + 1)} {q.required ? "*" : ""}{" "}
          {q.section}
        </b>
        <small>
          {num(q.score)} {t("امتیاز", "pts")}
        </small>
      </div>
      <h3>
        {q.type === "math" ? (
          <span
            dir="ltr"
            dangerouslySetInnerHTML={{
              __html: katex.renderToString(q.title, {
                throwOnError: false,
                trust: false,
                maxExpand: 150,
                maxSize: 10,
              }),
            }}
          />
        ) : (
          rich(q.title)
        )}
      </h3>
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
        (/\.mp4$/i.test(q.media) ? (
          <video controls src={q.media} />
        ) : /\.mp3$/i.test(q.media) ? (
          <audio controls src={q.media} />
        ) : (
          <img src={q.media} alt={q.description} />
        ))}
      {q.type === "file" ? (
        <label>
          {v ? t("فایل بارگذاری شد", "Uploaded") : "PDF / JPG / PNG · 500 KB"}
          <input
            type="file"
            disabled={!slug}
            accept="image/jpeg,image/png,application/pdf"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (f.size > 512000) return warn(Error("invalid"));
              const r = new FileReader();
              r.onload = () =>
                api<string>("upload", {
                  slug,
                  question: i,
                  base64: String(r.result).split(",")[1],
                })
                  .then(on)
                  .catch(warn);
              r.readAsDataURL(f);
            }}
          />
        </label>
      ) : q.items?.length && ["order", "match"].includes(q.type) ? (
        <div className="stack">
          {q.items.map((_, j) => {
            const a = v ? v.split(",") : Array(q.items.length).fill("");
            return (
              <label key={j}>
                {q.type === "match"
                  ? q.options[j]
                  : t("جایگاه ", "Position ") + num(j + 1)}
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
          type={
            ["essay", "code"].includes(q.type)
              ? "area"
              : q.type === "number"
                ? "number"
                : "text"
          }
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
      .map((x) => (x === "" ? "—" : q.items[+x]))
      .join("، ");
  return choice(q) && v
    ? v
        .split(",")
        .map((x) => q.options[+x])
        .join("، ")
    : v;
}
