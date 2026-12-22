import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { blank, question, field, type Q } from "../packages/shared";
import { template } from "../packages/exam-engine/import";
import { strictest } from "../packages/exam-engine/presets";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
async function teacher(p: Page) {
  await p.goto("/");
  await p.waitForLoadState("networkidle");
  const password = randomUUID();
  const call = async (op: string, args: object = {}) =>
    p.evaluate(
      async (body) => {
        const res = await fetch("/api/v1.php", {
          method: "POST",
          headers: { "X-JQuiz": "1", "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const x = await res.json();
        if (!res.ok) throw Error(body.op + " " + x.error);
        return x.data;
      },
      { op, ...args },
    );
  await call("signup", {
    name: "معلم آزمایشی",
    email: randomUUID() + "@example.invalid",
    password,
  });
  return {
    call,
    async clean() {
      for (const { id } of await call("list")) await call("delete", { id });
      await call("removeAccount", { old: password });
    },
  };
}
async function shot(p: Page, name: string, fullPage = false) {
  await p.evaluate(() => document.fonts.ready.then(() => true));
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    name,
  ).toBeLessThanOrEqual(1);
  if (process.env.SHOTS)
    await p.screenshot({
      path: process.env.SHOTS + "/" + name + ".png",
      animations: "disabled",
      fullPage,
    });
}
function item(type: string, title: string, key = "", extra: Partial<Q> = {}) {
  return { ...question(), options: [], type, title, key, ...extra };
}
test("all eleven answer controls, shuffled pairs, manual review and the learner's own name", async ({
  page,
  browser,
  baseURL,
}) => {
  const student = await browser.newPage({
    baseURL,
    viewport: { width: 375, height: 812 },
  });
  const { call, clean } = await teacher(page);
  try {
    const draft = {
      ...blank(),
      all: true,
      release: true,
      title: "نام",
      fields: [{ ...field(), label: "نام" }],
      questions: [
        item("single", "حاصل دو به اضافهٔ دو کدام است؟", "1", {
          options: ["سه", "چهار"],
        }),
        item("multi", "عددهای زوج را انتخاب کنید.", "0,2", {
          options: ["۲", "۳", "۴"],
        }),
        item("boolean", "زمین دور خورشید می‌چرخد.", "0", {
          options: ["درست", "نادرست"],
        }),
        item("short", "غزل چه نوع اثری است؟", "شعر"),
        item("number", "حاصل ۶ × ۷ چند است؟", "42"),
        item("blank", "پایتخت ایران ___ است.", "تهران"),
        item("order", "به ترتیب بچینید.", "0,1,2", {
          items: ["اول", "دوم", "سوم"],
        }),
        item("match", "حرف و شماره را به هم وصل کنید.", "0,1", {
          options: ["الف", "ب"],
          items: ["یک", "دو"],
        }),
        item("code", "عبارت سلام را چاپ کنید."),
        item("essay", "یک جمله دربارهٔ مدرسه بنویسید."),
        item("file", "یک تصویر بفرستید."),
      ],
    };
    const { id, slug } = await call("publish", { draft });
    await student.goto("/e/" + slug);
    await student.locator("[name=f0]").fill("زینب");
    await shot(student, "join");
    await button(student, "شروع آزمون").click();
    const card = (i: number) => student.locator("#answer-" + i);
    await card(0).getByRole("radio", { name: "چهار" }).check();
    await card(1).getByRole("checkbox").nth(0).check();
    await card(1).getByRole("checkbox").nth(2).check();
    await card(2).getByRole("radio", { name: "درست", exact: true }).check();
    await card(3).locator("input").fill("شعر");
    await card(4).locator("input").fill("۴۲");
    await card(5).getByLabel("جای خالی").fill("تهران");
    for (const [target, text] of ["اول", "دوم", "سوم"].entries()) {
      const order = await card(6).locator(".sort-item span").allTextContents();
      for (let i = order.indexOf(text); i > target; i--)
        await button(student, "بالا بردن " + text).click();
    }
    const keep = button(student, "همین ترتیب درست است");
    if (await keep.isVisible()) await keep.click();
    await card(7).locator("select").nth(0).selectOption({ label: "یک" });
    await card(7).locator("select").nth(1).selectOption({ label: "دو" });
    await card(8).locator("textarea").fill('print("سلام")');
    await card(9).locator("textarea").fill("مدرسه را دوست دارم.");
    const upload = card(10).locator("input[type=file]");
    await upload.setInputFiles({
      name: "large.png",
      mimeType: "image/png",
      buffer: Buffer.alloc(512001),
    });
    await expect(card(10).getByRole("alert")).toBeVisible();
    let finish!: () => void;
    const gate = new Promise<void>((resolve) => {
      finish = resolve;
    });
    await student.route("**/api/v1.php", async (r) => {
      if (r.request().postDataJSON()?.op === "upload") await gate;
      await r.continue();
    });
    await upload.setInputFiles({
      name: "sample.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
        "base64",
      ),
    });
    try {
      await expect(button(student, "تحویل آزمون")).toBeDisabled();
    } finally {
      finish();
    }
    await expect(card(10)).toContainText("فایل بارگذاری شد", {
      timeout: 30000,
    });
    await shot(student, "answers", true);
    await button(student, "تحویل آزمون").click();
    await button(student, "تحویل نهایی").click();
    await expect(student.locator(".receipt-name")).toHaveText("زینب", {
      timeout: 30000,
    });
    await expect(student.locator(".receipt-title")).toHaveText("آزمون · نام");
    const [row] = await call("report", { id });
    expect(row.displayName).toBe("زینب");
    expect(row.person[0]).toBe("زینب");
    expect(row.grades.map((g: { score: number | null }) => g.score)).toEqual([
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      null,
      null,
      null,
    ]);
    await student.reload();
    await expect(student.locator(".receipt-name")).toHaveText("زینب", {
      timeout: 25000,
    });
    await shot(student, "receipt");
  } finally {
    await student.close();
    await clean();
  }
});
test("question settings, all Guard rules, retained AI response, question bank and pair editor", async ({
  page,
}) => {
  const { call, clean } = await teacher(page);
  const click = async (name: string) => button(page, name).click();
  try {
    await call("publish", {
      draft: {
        ...blank(),
        title: "هنر",
        questions: [
          item("match", "کشور و پایتخت", "0,1", {
            items: ["تهران", "پاریس"],
            options: ["ایران", "فرانسه"],
          }),
        ],
      },
    });
    await page.reload();
    await click("آزمون جدید");
    await page.getByLabel("عنوان آزمون").fill("جغرافیای ایران");
    await page.locator("summary").filter({ hasText: "چیدمان سؤالات" }).click();
    await page.getByLabel("ترتیب تصادفی سؤال‌ها").check();
    await page.getByLabel("ترتیب تصادفی گزینه‌ها").check();
    await click("ادامه");
    await page.getByRole("button", { name: /ظالمانه/ }).click();
    await shot(page, "ruthless");
    await click("تنظیم جداگانهٔ قوانین");
    await expect(
      page.locator(".rule-list .rule > label.check input:checked"),
    ).toHaveCount(15);
    await expect(
      page.locator(".rule-list summary").filter({ hasText: "هشدار" }),
    ).toHaveCount(15);
    await click("ادامه");
    await expect(button(page, "کپی پرامپت")).toBeVisible();
    await expect(page.getByLabel("ترتیب تصادفی سؤال‌ها")).toBeHidden();
    for (const width of [1280, 768, 375, 320]) {
      await page.setViewportSize({ width, height: 840 });
      await shot(page, "entry" + width);
    }
    const box = page.getByLabel("پاسخ کامل هوش مصنوعی");
    const json = JSON.stringify({ questions: template.questions.slice(0, 2) });
    await box.fill(json);
    await click("قبلی");
    await expect(page.getByRole("button", { name: /ظالمانه/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await shot(page, "ruthless-mobile");
    await click("ادامه");
    await expect(box).toHaveValue(json);
    await click("وارد کردن سؤالات");
    await click("بانک سؤال");
    await click("کشور و پایتخت");
    await expect(page.locator(".pair-row")).toHaveCount(2);
    await click("افزودن ردیف");
    await page.locator(".pair-row").last().locator("input").nth(0).fill("عراق");
    await page
      .locator(".pair-row")
      .last()
      .locator("input")
      .nth(1)
      .fill("بغداد");
    await shot(page, "pairs", true);
    await click("ادامه");
    await click("ادامه");
    await click("انتشار آزمون");
    await expect(page.getByLabel("Exam link")).toBeVisible({ timeout: 30000 });
    const draft = (await call("list")).find(
      (e: { draft: { title: string } }) => e.draft.title === "جغرافیای ایران",
    ).draft;
    expect(draft.questions[2].items).toEqual(["تهران", "پاریس", "بغداد"]);
    expect(draft.shuffle && draft.shuffleOptions).toBe(true);
    expect(draft.guard).toEqual(strictest());
  } finally {
    await clean();
  }
});
test("Guard prevents a paste, warns, records the event and allows a normal submission", async ({
  page,
  browser,
  baseURL,
}) => {
  const student = await browser.newPage({
    baseURL,
    viewport: { width: 375, height: 812 },
  });
  const { call, clean } = await teacher(page);
  try {
    const { id, slug } = await call("publish", {
      draft: {
        ...blank(),
        release: true,
        guard: strictest(),
        title: "مرور علوم",
        fields: [
          { ...field(), label: "کد" },
          { ...field(), label: "نام" },
          { ...field(), label: "نام خانوادگی" },
        ],
        questions: [item("short", "نام سیارهٔ ما چیست؟", "زمین")],
      },
    });
    await student.goto("/e/" + slug);
    await student.locator("[name=f0]").fill("hidden-qa-code");
    await student.locator("[name=f1]").fill("زینب");
    await student.locator("[name=f2]").fill("احمدی");
    await button(student, "شروع آزمون").click();
    const input = student.locator("#answer-0 input");
    await input.focus();
    await student.waitForTimeout(300);
    expect(
      await input.evaluate((el) =>
        el.dispatchEvent(
          new Event("paste", { bubbles: true, cancelable: true }),
        ),
      ),
    ).toBe(false);
    await expect(student.locator("aside")).toContainText(
      "چسباندن متن مجاز نیست",
      { timeout: 25000 },
    );
    await shot(student, "warning");
    await input.fill("زمین");
    expect(
      await input.evaluate((el) =>
        el.dispatchEvent(
          new Event("selectstart", { bubbles: true, cancelable: true }),
        ),
      ),
    ).toBe(true);
    expect(
      await student
        .locator("#answer-0 h3")
        .evaluate((el) =>
          el.dispatchEvent(
            new Event("selectstart", { bubbles: true, cancelable: true }),
          ),
        ),
    ).toBe(false);
    await expect(student.locator("aside")).toContainText("انتخاب متن سؤال", {
      timeout: 25000,
    });
    await button(student, "تحویل آزمون").click();
    await button(student, "تحویل نهایی").click();
    await expect(student.locator(".receipt-name")).toHaveText("زینب احمدی", {
      timeout: 30000,
    });
    await expect(student.locator(".scorecard")).toContainText("۱۰۰%");
    await expect(student.locator("main")).not.toContainText("hidden-qa-code");
    const [row] = await call("report", { id });
    expect(row.events).toContainEqual(
      expect.objectContaining({ kind: "paste", action: "warn" }),
    );
    expect(row.grades[0].score).toBe(1);
    await expect(student.locator("aside")).not.toBeVisible();
    await shot(student, "grade");
  } finally {
    await student.close();
    await clean();
  }
});

for (const compatible of [false, true]) {
  test(
    "mobile fixes: question-only paste, edit title, undo, review and bilingual answers" +
      (compatible ? " on legacy WebKit profile" : ""),
    async ({ page, browser, baseURL }) => {
      const student = await browser.newPage({
        baseURL,
        viewport: { width: 375, height: 812 },
        isMobile: true,
        hasTouch: true,
      });
      const { clean } = await teacher(page);
      try {
        await page.setViewportSize({ width: 375, height: 812 });
        await page.reload();
        await button(page, "آزمون جدید").waitFor();
        const raw = JSON.stringify({
          questions: [
            {
              type: "single",
              question: "پایتخت ایران کجاست؟",
              options: ["تهران", "شیراز"],
              answer: 1,
            },
            {
              type: "blank",
              question: "آب در فشار یک اتمسفر در ___ درجهٔ سلسیوس می‌جوشد.",
              answer: "۱۰۰",
            },
            {
              type: "short",
              question: "نام وسیله‌ای برای حمل کتاب‌ها را بنویسید.",
              answer: "کیف",
            },
          ],
        }).replace(/[\[\]]/g, (c) => "\\\\" + c);
        await page.getByLabel("پاسخ هوش مصنوعی", { exact: true }).fill(raw);
        const title = page.getByLabel("عنوان آزمون");
        await expect(title).toHaveValue("آزمون جدید");
        await title.fill("تمرین روزانه");
        await button(page, "انتشار و دریافت لینک").click();
        const url = await page
          .getByLabel("Exam link")
          .inputValue({ timeout: 30000 });
        if (compatible) {
          // Emulate pre-15.4 Safari without native modal dialogs in the Chromium CI job.
          await student.addInitScript(() => {
            Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
            Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
          });
        }
        await student.goto(compatible ? url + "?compat=1" : url);
        await student.locator("[name=f0]").fill("زینب");
        await button(student, "شروع آزمون").tap();
        const choice = student.getByRole("radio", { name: "تهران" });
        await choice.check();
        await button(student, "پاک کردن پاسخ").tap();
        await expect(choice).not.toBeChecked();
        await button(student, "مرور").tap();
        const last = student.locator(".student-strip button").last();
        await last.tap();
        await student.locator("#answer-2 input").fill("كيف");
        await button(student, "تحویل آزمون").tap();
        await shot(student, compatible ? "legacy-review" : "review");
        await button(student, "سؤال نشان‌دار ۱").tap();
        await choice.check();
        await last.tap();
        await button(student, "تحویل آزمون").tap();
        await button(student, "سؤال بی‌پاسخ ۲").tap();
        await student.getByLabel("جای خالی").fill("100");
        await button(student, "بعدی").tap();
        await button(student, "تحویل آزمون").tap();
        await button(student, "تحویل نهایی").tap();
        await expect(student.locator(".scorecard")).toContainText("۱۰۰%", {
          timeout: 30000,
        });
        await expect(student.locator(".receipt-name")).toHaveText("زینب");
        await expect(student.locator(".receipt-title")).toContainText(
          "تمرین روزانه",
        );
        await shot(student, compatible ? "legacy-grade" : "grade");
      } finally {
        await student.close();
        await clean();
      }
    },
  );
}
test("mobile fixes: incomplete number and lost save confirmations do not discard other answers", async ({
  page,
  browser,
  baseURL,
}) => {
  test.skip(
    !/^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(baseURL || ""),
    "Simulate network faults only on a test host",
  );
  const s = await browser.newPage({
    baseURL,
    viewport: { width: 360, height: 740 },
  });
  const { call, clean } = await teacher(page);
  try {
    const { slug } = await call("publish", {
      draft: {
        ...blank(),
        title: "تمرین ذخیره‌سازی",
        release: true,
        all: true,
        questions: [
          item("number", "عدد دوازده و نیم را بنویسید.", "12.5"),
          item("short", "درست یا غلط؟", "درست"),
        ],
      },
    });
    let drops = 0;
    await s.route("**/api/v1.php", async (r) => {
      const req = r.request().postDataJSON();
      if (req.op === "save" && drops < 2 && req.answers["1"] === "درست") {
        const result = await r.fetch();
        expect(result.ok()).toBe(true);
        expect(req.answers["0"]).toBeUndefined();
        drops++;
        await r.abort("failed");
      } else await r.continue();
    });
    await s.goto("/e/" + slug);
    await s.locator("[name=f0]").fill("آزمایشی");
    await button(s, "شروع آزمون").click();
    const number = s.locator("#answer-0 input"),
      short = s.locator("#answer-1 input");
    await number.fill("−");
    await short.fill("درست");
    await button(s, "تحویل آزمون").click();
    await expect(s.locator("dialog[open]")).toHaveCount(0);
    await expect(number).toHaveAttribute("aria-invalid", "true");
    await expect.poll(() => drops, { timeout: 15000 }).toBe(2);
    await number.fill("۱۲٫۵");
    await expect(s.getByText("ذخیره شد", { exact: true })).toBeVisible({
      timeout: 20000,
    });
    await s.reload();
    await expect(number).toHaveValue("۱۲٫۵");
    await expect(short).toHaveValue("درست");
    await button(s, "تحویل آزمون").click();
    await button(s, "تحویل نهایی").click();
    await expect(s.locator(".scorecard")).toContainText("۱۰۰%");
  } finally {
    await s.close();
    await clean();
  }
});
