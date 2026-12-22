import * as z from "zod";
import { blank, field, now, Draft } from "../shared";
import { t } from "../i18n";
import {
  questionList,
  readResponse,
  digits,
  template,
  structuredPrompt,
} from "./import";
import { presets } from "./presets";

export const exampleExam = () => ({
  settings: {
    title: t("ضرب و اعداد زوج", "Multiplication and even numbers"),
    minutes: 5,
    attempts: 1,
    pass: 50,
    guard: "off",
    fields: [t("نام و نام خانوادگی", "Full name")],
    release: true,
    showKey: false,
    showExplanation: false,
    shuffle: false,
    shuffleOptions: false,
    back: true,
    skip: true,
    review: true,
    all: false,
    instructions: t(
      "پاسخ هر دو سؤال را انتخاب کنید.",
      "Answer both questions.",
    ),
    completion: t("خسته نباشید!", "Well done!"),
  },
  questions: template.questions.slice(0, 2),
});
export function fullPrompt() {
  const fa = `برای JQuiz یک آزمون آمادهٔ انتشار بساز. فقط یک شیء JSON معتبر بده، بدون مارک‌داون یا توضیح. متن انتهایی محتوای درس یا سؤال است. از متن درس، سؤال‌های دقیق با سطح مناسب و تا حد امکان تستی بساز. اگر سؤال داده شده، متن، ترتیب، گزینه‌ها و بارم را حفظ کن. پاسخ‌ها را دوباره بررسی کن و داخل سؤال یا گزینه‌ها علامت نزن. زبان خروجی زبان درس باشد. اعداد JSON را انگلیسی بنویس.
دو کلید اصلی settings و questions لازم‌اند. همه تنظیمات مثال را با توجه به درس و خواستهٔ معلم تکمیل کن. عنوان معرفی‌کننده، زمان کافی به دقیقه (۱ تا ۷۲۰)، تعداد دفعات مجاز، درصد قبولی، دستور کوتاه و پیام پایانی مناسب بده. guard یکی از off، standard، strict یا ruthless (ظالمانه با ۱۵ هشدار) است. فقط اگر خواسته شد نظارت را فعال کن. fields آرایهٔ عنوان‌های فرم ورود است، پیش‌فرض فقط نام و نام خانوادگی. اطلاعات واقعی افراد و رمز ننویس. release برای نمرهٔ فوری، showKey برای نمایش پاسخ درست، showExplanation برای نمایش توضیح، shuffle برای ترتیب تصادفی سؤال، shuffleOptions برای ترتیب گزینه‌ها، back برای بازگشت، skip برای رد کردن، review برای علامت مرور و all برای همه در یک صفحه است. پیش‌فرض‌ها مثل مثال. فقط اگر صراحتاً خواسته شد از capacity (ظرفیت)، sample (تعداد سؤال منتخب تصادفی)، start و end (تاریخ میلادی ISO با منطقه زمانی)، late (مهلت ورود به دقیقه)، waiting (نیاز به تأیید معلم)، account (الزام حساب)، description یا showFeedback استفاده کن. آزمون باید با یک لینک قابل استفاده باشد.
سؤال‌ها بین ۱ تا ۱۵۰ تا باشند. هرکدام question، type و score مثبت داشته باشند. explanation توضیح اختیاری است. type برابر single برای یک پاسخ، multi برای چند پاسخ، boolean برای درست/نادرست، number برای عدد، short برای جواب کوتاه، blank برای جای خالی یا essay برای تشریحی است. برای تستی ۲ تا ۱۰ گزینهٔ متفاوت در options بده. answer شمارهٔ گزینه از ۱ یا برای multi آرایهٔ شماره‌هاست. برای boolean ترتیب «درست»، «نادرست» و answer عدد ۱ یا ۲ است. برای عدد و کوتاه و جای خالی پاسخ دقیق بده. برای essay کلید را حذف کن. در صورت درخواست، required (اجباری)، partial (نمرهٔ جزئی چندپاسخی)، penalty (کسر امتیاز پاسخ غلط) و seconds (زمان سؤال، مسیر بدون بازگشت) مجازند.
${structuredPrompt()}
نمونهٔ قالب، محتوا را تکرار نکن:`;
  const english = `Create a ready-to-publish JQuiz exam from the lesson or questions below. Return ONLY valid JSON, with settings and questions, no markdown. Use the language of the source. Preserve existing questions, choices and points. For a lesson create relevant, preferably auto-graded questions, and verify keys. Never mark answers in the question text. Adapt all settings in the example, including a descriptive title, sufficient minutes (1-720), allowed attempts, passing percentage, instructions and completion. Use the defaults shown unless requested otherwise. guard is off, standard, strict or ruthless (all 15 signals, warn only). fields are labels only, default Full name. Do not include passwords or actual personal info. release means immediate grades, showKey and showExplanation reveal answers, back allows going back, skip allows skipping, review allows flags, all shows everything together. Only on request include capacity, sample, ISO start/end with timezone, late in minutes, waiting, account, description or showFeedback.
Include 1–150 questions with type, question, positive score, optional explanation. For single and multi supply 2–10 distinct options and one-based answer index or array of indices for multi. boolean options True, False in that order. For short, number or blank include the exact answer. For essay omit answer. Optional required, partial for multi, penalty and seconds for forward-only questions. ${structuredPrompt()} Follow this format without copying the example content:`;
  return (
    t(fa, english) +
    "\n" +
    JSON.stringify(exampleExam(), null, 2) +
    "\n\n" +
    t(
      "درس یا سؤال‌ها و خواسته‌های من",
      "My lesson or questions and preferences",
    ) +
    "\n"
  );
}
const integer = (min: number, max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() ? Number(digits(v)) : v),
    z.number().int().min(min).max(max),
  );
const date = z.iso
  .datetime({ offset: true })
  .transform((s) => Math.floor(Date.parse(s) / 1000));
const options = z
  .strictObject({
    title: z.string().trim().min(1).max(140),
    minutes: integer(1, 720),
    attempts: integer(1, 1000),
    pass: integer(0, 100),
    guard: z.enum(["off", "standard", "strict", "ruthless"]),
    fields: z.array(z.string().trim().min(1).max(100)).min(1).max(15),
    release: z.boolean(),
    showKey: z.boolean(),
    showExplanation: z.boolean(),
    showFeedback: z.boolean(),
    shuffle: z.boolean(),
    shuffleOptions: z.boolean(),
    back: z.boolean(),
    skip: z.boolean(),
    all: z.boolean(),
    review: z.boolean(),
    description: z.string().max(4000),
    instructions: z.string().max(4000),
    completion: z.string().max(2000),
    capacity: integer(0, 100000),
    sample: integer(0, 150),
    late: integer(0, 525600),
    start: date,
    end: date,
    waiting: z.boolean(),
    account: z.boolean(),
  })
  .partial();
const extra = z.object({
  required: z.boolean().optional(),
  partial: z.boolean().optional(),
  penalty: z.number().min(0).max(100000).optional(),
  seconds: integer(0, 43200).optional(),
});
export function parseExam(text: string): Draft {
  const raw = readResponse(text);
  const questions = questionList(raw);
  const data: { settings?: unknown; questions: unknown[]; title?: string } =
    Array.isArray(raw) ? { questions: raw } : (raw as { questions: unknown[] });
  const parsed = options.safeParse(data.settings ?? { title: data.title });
  if (!parsed.success)
    throw Error(
      t(
        "این تنظیم معتبر نیست؛ با پرامپت سایت دوباره خروجی بگیرید. ",
        "Check this setting and regenerate using the site prompt. ",
      ) + (parsed.error.issues[0]?.path.join(".") || "settings"),
    );
  const { guard, fields, ...config } = parsed.data;
  const draft = {
    ...blank(),
    release: true,
    ...config,
    title: config.title ?? t("آزمون جدید", "New exam"),
    questions,
    guard:
      presets()[
        guard === "ruthless"
          ? 3
          : guard === "strict"
            ? 2
            : guard === "standard"
              ? 1
              : 0
      ],
    fields: fields ? fields.map((label) => ({ ...field(), label })) : [field()],
  };
  if (fields && new Set(fields).size !== fields.length)
    throw Error(t("عنوان‌های فرم تکراری‌اند.", "Duplicate form labels."));
  if (draft.sample > questions.length)
    throw Error(
      t(
        "تعداد سؤال انتخابی از کل سؤال‌ها بیشتر است.",
        "Sample is larger than the question list.",
      ),
    );
  if (
    (draft.end && draft.end <= Math.max(now(), draft.start)) ||
    (draft.late && !draft.start)
  )
    throw Error(
      t(
        "زمان شروع، پایان و مهلت ورود را بررسی کنید.",
        "Check start, end and late entry times.",
      ),
    );
  questions.forEach((q, i) => {
    const r = extra.safeParse(data.questions[i]);
    if (!r.success)
      throw Error(
        t(
          "زمان یا نمرهٔ منفی سؤال نامعتبر است.",
          "Check question time or penalty.",
        ),
      );
    Object.assign(q, r.data);
    if (q.seconds) draft.back = false;
  });
  if (!draft.back) draft.all = false;
  return draft;
}
