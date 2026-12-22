import * as z from "zod";
import { question, Q } from "../shared";
import { t, num } from "../i18n";
export const template = {
  questions: [
    {
      type: "single",
      question: "حاصل ۳ × ۴ چند است؟",
      options: ["۷", "۱۰", "۱۲", "۱۵"],
      answer: 3,
      score: 2,
      explanation: "سه دستهٔ چهارتایی برابر با ۱۲ است.",
    },
    {
      type: "multi",
      question: "کدام عددها زوج هستند؟",
      options: ["۲", "۳", "۶", "۹"],
      answer: [1, 3],
      score: 1,
    },
    { type: "essay", question: "یک کاربرد ضرب را توضیح دهید.", score: 2 },
  ],
};
export const structuredPrompt = () =>
  t(
    "برای blank یک ___ در متن بگذار و جواب دقیق را در answer بنویس. برای order آرایهٔ items شامل ۲ تا ۱۰ مورد به ترتیب درست باشد. برای match در options عبارت‌ها و در items پاسخ‌های متناظر را با همان ترتیب بنویس. موارد هر ستون باید متفاوت باشند. سایت خودش ترتیب را تغییر می‌دهد. برای پاسخ کدنویسی code و برای ارسال تصویر یا PDF از file استفاده کن. برای order و match و code و file فیلد answer را ننویس.",
    "For blank use one ___ and the exact answer. For order use items in correct order (2–10 entries). For match put prompts in options and corresponding answers in items, in matching order. Each list must have unique entries. JQuiz shuffles them. Use code for a code response, file for an image or PDF. Omit answer for order, match, code and file.",
  );
export function aiPrompt() {
  return (
    t(
      `سؤال‌های من را برای ورود به JQuiz آماده کن. اگر متن درس داده‌ام از آن سؤال بساز، اگر سؤال داده‌ام ترتیب، متن، گزینه‌ها و نمره‌ها را حفظ کن. فقط یک شیء JSON معتبر بده، بدون مارک‌داون یا متن اضافه. نمونهٔ ساختار را در خروجی تکرار نکن.
کلید questions یک آرایه است. هر سؤال شامل question (متن)، type و score (عدد مثبت، پیش‌فرض ۱) است. explanation توضیح اختیاری پاسخ است.
برای تستی تک‌پاسخی type را single و options را آرایهٔ ۲ تا ۱۰ گزینهٔ متفاوت بنویس. answer شمارهٔ گزینهٔ درست است و از ۱ شروع می‌شود. برای چندپاسخی multi بنویس و answer را آرایه‌ای از شماره‌ها بده. برای درست/نادرست boolean و options برابر ["درست","نادرست"] و answer برابر 1 یا 2 باشد. برای پاسخ کوتاه short و برای عددی number، پاسخ دقیق را در answer بنویس. برای تشریحی essay بنویس و answer را حذف کن. اگر کلید تستی داده نشده، پاسخ را با دقت محاسبه و بازبینی کن. پاسخ را در صورت سؤال یا متن گزینه مشخص نکن. اعداد JSON را انگلیسی بنویس.
${structuredPrompt()}
نمونهٔ ساختار:`,
      `Prepare my questions for JQuiz. If I supply a lesson, write questions based on it. If I supply questions, preserve the wording, options, order and points. Return only valid JSON with a questions array. No Markdown or comments. Do not copy the example.
Each entry has question, type, positive numeric score (default 1) and optional explanation. For single, include 2 to 10 distinct options and the ONE-BASED correct option number as answer. For multi, answer is an array of one-based indices. For boolean, options must be ["True","False"] and answer 1 or 2. For short or number, provide the exact answer. For essay omit answer. Check all keys carefully and never mark answers inside student-visible text. ${structuredPrompt()} Example structure:`,
    ) +
    "\n" +
    JSON.stringify(template, null, 2) +
    "\n\n" +
    t("متن درس یا سؤالات من:", "My questions or lesson:") +
    "\n"
  );
}
export const digits = (s: string) =>
  s.replace(/[۰-۹٠-٩]/g, (x) => String(x.charCodeAt(0) % 16)).replace("٫", ".");
const item = z.object({
  type: z.enum([
    "single",
    "multi",
    "boolean",
    "short",
    "number",
    "essay",
    "blank",
    "order",
    "match",
    "code",
    "file",
  ]),
  question: z.string().trim().min(1).max(5000),
  items: z
    .array(z.union([z.string(), z.number()]))
    .min(2)
    .max(10)
    .optional(),
  options: z
    .array(z.union([z.string(), z.number()]))
    .max(10)
    .optional(),
  answer: z
    .union([
      z.string(),
      z.number(),
      z.boolean(),
      z.array(z.union([z.string(), z.number()])),
    ])
    .optional(),
  score: z.union([z.number(), z.string()]).optional(),
  explanation: z.string().trim().max(5000).optional(),
});
export function readResponse(text: string): unknown {
  const invalid = () =>
    new Error(
      t(
        "پاسخ کامل JSON را از اولین { تا آخرین } کپی کنید.",
        "Copy the entire JSON response, including braces.",
      ),
    );
  if (new TextEncoder().encode(text).length > 650000)
    throw Error(
      t(
        "حجم پاسخ زیاد است. در چند بخش وارد کنید.",
        "Response too large. Import in batches.",
      ),
    );
  let source = text.trim().replace(/^\uFEFF/, "");
  const fenced = source.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) source = fenced[1].trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch {
    // Mobile Markdown copies may escape array delimiters. Preserve JSON string literals verbatim.
    const normalized = source.replace(
      /"(?:\\.|[^"\\])*"|\\+(?=[[\]])/g,
      (part) => (part.startsWith('"') ? part : ""),
    );
    try {
      parsed = JSON.parse(normalized);
    } catch {
      throw invalid();
    }
  }
  return parsed;
}
export function parseQuestions(text: string): Q[] {
  return questionList(readResponse(text));
}
export function questionList(parsed: unknown): Q[] {
  const entries = Array.isArray(parsed)
    ? parsed
    : (parsed as { questions?: unknown })?.questions;
  if (!Array.isArray(entries))
    throw Error(
      t(
        "فهرست سؤال‌ها پیدا نشد. پاسخ کامل را بچسبانید.",
        "Missing questions. Paste the entire response.",
      ),
    );
  if (entries.length < 1 || entries.length > 150)
    throw Error(t("بین ۱ تا ۱۵۰ سؤال مجاز است.", "Import 1 to 150 questions."));
  const questions = entries.map((raw, i) => {
    const problem = (fa: string, en: string) =>
      new Error(t("سؤال ", "Question ") + num(i + 1) + " · " + t(fa, en));
    const res = item.safeParse(raw);
    if (!res.success)
      throw problem(
        "متن، نوع و قالب را با نمونه مقایسه کنید.",
        "Check wording, type and format against the example.",
      );
    const {
      type,
      question: title,
      score,
      explanation,
      options,
      answer,
    } = res.data;
    const q = {
      ...question(),
      type,
      title,
      score: Number(digits(String(score ?? 1))),
      explanation: explanation ?? "",
    };
    if (!Number.isFinite(q.score) || q.score < 0.01 || q.score > 100000)
      throw problem("نمره باید مثبت باشد.", "Enter positive points.");
    if (["single", "multi", "boolean"].includes(type)) {
      q.options = (
        options ??
        (type === "boolean" ? [t("درست", "True"), t("نادرست", "False")] : [])
      ).map((x) => String(x).trim());
      if (
        q.options.length < 2 ||
        new Set(q.options).size !== q.options.length ||
        q.options.some((x) => !x || x.length > 2000) ||
        (type === "boolean" && q.options.length !== 2)
      )
        throw problem(
          "گزینه‌ها باید متفاوت و کامل باشند.",
          "Provide distinct, non-empty choices.",
        );
      const answers = Array.isArray(answer) ? answer : [answer];
      const key = answers.map((a) =>
        typeof a === "boolean" && type === "boolean"
          ? a
            ? 0
            : 1
          : Number(digits(String(a))) - 1,
      );
      if (
        !key.length ||
        (type !== "multi" && key.length !== 1) ||
        new Set(key).size !== key.length ||
        key.some((n) => !Number.isInteger(n) || n < 0 || n >= q.options.length)
      )
        throw problem(
          "شمارهٔ پاسخ درست باید از ۱ تا تعداد گزینه‌ها باشد.",
          "Answer indices must start at 1 and fit the options.",
        );
      q.key = key.join(",");
    } else if (type === "order" || type === "match") {
      const list = (a?: (string | number)[]) => {
        const values = (a ?? []).map((x) => String(x).trim());
        if (
          values.length < 2 ||
          new Set(values).size !== values.length ||
          values.some((x) => !x || x.length > 2000)
        )
          throw problem(
            "هر فهرست باید دست‌کم دو مورد متفاوت داشته باشد.",
            "Each list needs at least two distinct entries.",
          );
        return values;
      };
      q.items = list(res.data.items);
      q.options = type === "match" ? list(options) : [];
      if (type === "match" && q.items.length !== q.options.length)
        throw problem(
          "تعداد عبارت‌ها و پاسخ‌ها برابر نیست.",
          "Prompts and answers must have the same length.",
        );
      if (answer !== undefined)
        throw problem(
          "برای این نوع، موارد را به ترتیب درست بنویسید و answer را حذف کنید.",
          "Supply items in the correct order and omit answer.",
        );
      q.key = q.items.map((_, j) => j).join(",");
    } else if (!["essay", "code", "file"].includes(type)) {
      if (type === "blank" && title.split("___").length > 2)
        throw problem("فقط یک جای خالی بگذارید.", "Use a single blank.");
      if (
        answer == null ||
        Array.isArray(answer) ||
        typeof answer === "boolean" ||
        !String(answer).trim()
      )
        throw problem("پاسخ دقیق مشخص نشده است.", "Missing answer.");
      q.key = String(answer).trim();
      if (
        type === "number" &&
        !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(digits(q.key))
      )
        throw problem("پاسخ باید عدد باشد.", "Expected a number.");
    }
    return q;
  });
  if (new TextEncoder().encode(JSON.stringify(questions)).length > 650000)
    throw Error(
      t("تعداد یا طول سؤال‌ها را کم کنید.", "Shorten the question list."),
    );
  return questions;
}
