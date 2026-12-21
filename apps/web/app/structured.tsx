import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Plus,
  UploadCloud,
  Trash2,
  Check,
  Braces,
  ImagePlus,
  Sigma,
  Bold,
  Minus,
} from "lucide-react";
import { Q, api } from "../../../packages/shared";
import { num, t } from "../../../packages/i18n";
type EditProps = { q: Q; update: (p: Partial<Q>) => void };
export function BodyEditor({
  q,
  update,
  render,
}: EditProps & { render: (text: string) => React.ReactNode }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [attach, expand] = useState(false);
  const gap = q.type === "blank";
  function insert(left: string, right: string, hint: string) {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart,
      end = el.selectionEnd;
    const body = q.title.slice(start, end) || hint;
    update({
      title: q.title.slice(0, start) + left + body + right + q.title.slice(end),
    });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(
        start + left.length,
        start + left.length + body.length,
      );
    });
  }
  return (
    <div className="body-editor">
      <label>
        {t("متن سؤال", "Question text")}
        <textarea
          ref={ref}
          value={q.title}
          onChange={(e) => update({ title: e.target.value })}
          placeholder={
            gap
              ? t(
                  "مثلاً پایتخت ایران ___ است.",
                  "For example, the capital of Iran is ___.",
                )
              : t("صورت سؤال را اینجا بنویسید…", "Write the question…")
          }
        />
      </label>
      <div className="row wording">
        {gap && (
          <button
            disabled={q.title.includes("___")}
            onClick={() => insert("___", "", "")}
          >
            <Minus />
            {t("درج جای خالی", "Insert blank")}
          </button>
        )}
        <button
          onClick={() => insert("**", "**", t("متن", "text"))}
          aria-label={t("پررنگ", "Bold")}
        >
          <Bold />
        </button>
        <button onClick={() => insert("$", "$", "x^2")}>
          <Sigma />
          {t("فرمول", "Formula")}
        </button>
        <button
          onClick={() => expand(!attach)}
          aria-expanded={attach || !!q.media}
        >
          <ImagePlus />
          {t("تصویر و صدا", "Media")}
        </button>
      </div>
      {(attach || !!q.media) && (
        <label>
          {t(
            "لینک مستقیم تصویر، صدا یا ویدیو",
            "Direct image, audio or video URL",
          )}
          <input
            type="url"
            dir="ltr"
            placeholder="https://…"
            value={q.media}
            onChange={(e) => update({ media: e.target.value.trim() })}
          />
        </label>
      )}
      {/^https:\/\//.test(q.media) &&
        !/[.](mp3|mp4)(?:[?#]|$)/i.test(q.media) && (
          <img
            className="media-preview"
            src={q.media}
            alt={t("پیش‌نمایش تصویر", "Image preview")}
          />
        )}
      {/\$[^$]+\$|\*\*/.test(q.title) && (
        <div className="notice">{render(q.title)}</div>
      )}
    </div>
  );
}
export function PairEditor({ q, update }: EditProps) {
  const match = q.type === "match";
  const rows = q.items.map((item, i) => ({
    left: q.options[i] || "",
    right: q.items[Number(q.key.split(",")[i] ?? i)] ?? item,
  }));
  function save(values: typeof rows) {
    update({
      options: match ? values.map((x) => x.left) : [],
      items: values.map((x) => x.right),
      key: values.map((_, j) => j).join(","),
    });
  }
  function shift(i: number, delta: number) {
    const next = rows.slice();
    next.splice(i + delta, 0, next.splice(i, 1)[0]);
    save(next);
  }
  return (
    <div className="stack structured">
      <b>
        {match
          ? t(
              "هر عبارت را کنار پاسخ درستش بنویسید",
              "Enter each prompt beside its answer",
            )
          : t(
              "موارد را به ترتیب درست بنویسید",
              "Enter items in the correct order",
            )}
      </b>
      <small>
        {t(
          "هنگام شروع، گزینه‌ها برای هر دانش‌آموز بُر می‌خورند.",
          "Items are shuffled for each attempt.",
        )}
      </small>
      {rows.map(({ left, right }, i) => (
        <div className="pair-row" key={i}>
          <strong>{num(i + 1)}</strong>
          {match && (
            <input
              aria-label={t("عبارت ", "Prompt ") + num(i + 1)}
              placeholder={t("عبارت", "Prompt")}
              value={left}
              onChange={(e) =>
                save(
                  rows.map((x, j) =>
                    i === j ? { ...x, left: e.target.value } : x,
                  ),
                )
              }
            />
          )}
          <input
            aria-label={
              (match ? t("جفت ", "Pair ") : t("مورد ", "Item ")) + num(i + 1)
            }
            placeholder={
              match ? t("پاسخ درست", "Correct match") : t("یک مورد", "Item")
            }
            value={right}
            onChange={(e) =>
              save(
                rows.map((x, j) =>
                  i === j ? { ...x, right: e.target.value } : x,
                ),
              )
            }
          />
          {!match && (
            <>
              <button
                className="flat"
                disabled={!i}
                aria-label={t("بالاتر", "Up")}
                onClick={() => shift(i, -1)}
              >
                <ArrowUp />
              </button>
              <button
                className="flat"
                disabled={i === rows.length - 1}
                aria-label={t("پایین‌تر", "Down")}
                onClick={() => shift(i, 1)}
              >
                <ArrowDown />
              </button>
            </>
          )}
          <button
            className="flat"
            disabled={rows.length <= 2}
            onClick={() => save(rows.filter((_, j) => j !== i))}
            aria-label={t("حذف ردیف", "Delete row")}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      <button
        className="add"
        disabled={rows.length >= 100}
        onClick={() => save([...rows, { left: "", right: "" }])}
      >
        <Plus />
        {t("افزودن ردیف", "Add row")}
      </button>
    </div>
  );
}
export function SortAnswer({
  q,
  v,
  on,
}: {
  q: Q;
  v: string;
  on: (v: string) => void;
}) {
  const list = v ? v.split(",").map(Number) : q.items.map((_, i) => i);
  const dragging = useRef(-1);
  function move(i: number, j: number) {
    if (i < 0 || j < 0 || j >= list.length || i === j) return;
    const next = list.slice();
    next.splice(j, 0, next.splice(i, 1)[0]);
    on(next.join(","));
  }
  return (
    <div className="stack structured">
      <small>
        {t(
          "با فلش‌ها یا کشیدن، موارد را مرتب کنید.",
          "Use the arrows or drag items into order.",
        )}
      </small>
      {list.map((k, i) => (
        <div
          key={k}
          className="sort-item"
          draggable
          onDragStart={() => (dragging.current = i)}
          onDragEnd={() => (dragging.current = -1)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => move(dragging.current, i)}
        >
          <GripVertical />
          <strong>{num(i + 1)}</strong>
          <span>{q.items[k]}</span>
          <button
            disabled={!i}
            aria-label={t("بالا بردن ", "Move up ") + q.items[k]}
            onClick={() => move(i, i - 1)}
          >
            <ArrowUp />
          </button>
          <button
            disabled={i === list.length - 1}
            aria-label={t("پایین بردن ", "Move down ") + q.items[k]}
            onClick={() => move(i, i + 1)}
          >
            <ArrowDown />
          </button>
        </div>
      ))}
      {!v ? (
        <button onClick={() => on(list.join(","))}>
          <Check />
          {t("همین ترتیب درست است", "Keep this order")}
        </button>
      ) : (
        <button className="flat" onClick={() => on("")}>
          {t("پاک کردن پاسخ", "Clear order")}
        </button>
      )}
    </div>
  );
}
export function CodeAnswer({
  value,
  on,
}: {
  value: string;
  on: (v: string) => void;
}) {
  return (
    <label className="code-answer">
      <span className="row">
        <Braces />
        {t("کد شما", "Your code")}
      </span>
      <textarea
        dir="ltr"
        spellCheck={false}
        autoCorrect="off"
        autoCapitalize="off"
        rows={8}
        placeholder="// ..."
        value={value}
        onChange={(e) => on(e.target.value)}
      />
      <small>
        {num(value.split("\n").length)}{" "}
        {t(
          "خط · معلم کد را بررسی می‌کند.",
          "lines · Your teacher will review the code.",
        )}
      </small>
    </label>
  );
}

export function FileAnswer({
  slug,
  index,
  value,
  on,
  uploading,
}: {
  slug?: string;
  index: number;
  value: string;
  on: (v: string) => void;
  uploading?: (busy: boolean) => void;
}) {
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  const file = useRef<HTMLInputElement>(null);
  async function send(f: File) {
    fail("");
    if (f.size > 512000 || !f.size)
      return fail(
        t(
          "فایل باید بین ۱ بایت و ۵۰۰ کیلوبایت باشد.",
          "Choose a file up to 500 KB.",
        ),
      );
    if (
      !["image/jpeg", "image/png", "application/pdf"].includes(f.type) &&
      f.type
    )
      return fail(
        t("فقط PDF، JPG یا PNG مجاز است.", "Choose a PDF, JPG or PNG."),
      );
    uploading?.(true);
    wait(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result).split(",")[1]);
        r.onabort = r.onerror = () => reject(Error("read"));
        r.readAsDataURL(f);
      });
      const id = await api<string>("upload", { slug, question: index, base64 });
      on(id);
    } catch {
      fail(
        t(
          "فایل ارسال نشد. اتصال و نوع فایل را بررسی کنید و دوباره تلاش کنید.",
          "Upload failed. Check the connection and file type, then try again.",
        ),
      );
    } finally {
      wait(false);
      uploading?.(false);
    }
  }
  return (
    <div className="stack attachment">
      <input
        hidden
        ref={file}
        type="file"
        disabled={!slug || busy}
        accept="image/jpeg,image/png,application/pdf"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void send(f);
        }}
      />
      <button
        type="button"
        className="add"
        disabled={!slug || busy}
        onClick={() => file.current?.click()}
      >
        <UploadCloud />
        {busy
          ? t("در حال ارسال…", "Uploading…")
          : value
            ? t("تغییر فایل", "Replace file")
            : t("انتخاب فایل", "Choose file")}
      </button>
      <small aria-live="polite" className={value ? "correct" : ""}>
        {value
          ? t("فایل بارگذاری شد", "Uploaded")
          : t("تصویر یا PDF تا ۵۰۰ کیلوبایت", "PDF, JPG or PNG up to 500 KB")}
      </small>
      {error && (
        <div role="alert" className="error">
          {error}
        </div>
      )}
    </div>
  );
}
