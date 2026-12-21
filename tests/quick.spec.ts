import { test, expect, Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { exampleExam } from "../packages/exam-engine/quick";
const fits = async (p: Page) =>
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(1);
const snap = async (p: Page, name: string) => {
  await fits(p);
  if (process.env.SHOTS) {
    await p.waitForTimeout(380);
    await p.screenshot({
      path: process.env.SHOTS + "/" + name + ".png",
      fullPage: true,
    });
  }
};
test("create from lesson response before signup, retry safely, hand in on phone", async ({
  page,
  browser,
  baseURL,
}) => {
  const student = await browser.newPage({
    baseURL,
    viewport: { width: 375, height: 812 },
  });
  const click = (p: Page, name: string) =>
    p.getByRole("button", { name, exact: true }).click({ timeout: 11000 });
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("link", { name: "Telegram" })).toHaveAttribute(
    "href",
    "https://t.me/daronelydev",
  );
  for (const width of [320, 375, 768, 900, 1440]) {
    await page.setViewportSize({ width, height: 840 });
    await fits(page);
    if ([1440, 375].includes(width)) await snap(page, "home" + width);
  }
  await page.setViewportSize({ width: 390, height: 820 });
  await click(page, "کپی پرامپت");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    '"settings"',
  );
  await click(page, "پاسخ را دارم");
  const box = page.getByLabel("پاسخ هوش مصنوعی", { exact: true });
  await box.fill('{"questions":[]}');
  await expect(
    page.getByRole("button", { name: "انتشار و دریافت لینک" }),
  ).toBeDisabled();
  const exam = exampleExam();
  const data = JSON.stringify({
    ...exam,
    settings: {
      ...exam.settings,
      minutes: 12,
      fields: ["نام", "کلاس"],
      guard: "standard",
    },
    questions: exam.questions.map((q) => ({ ...q, required: true })),
  });
  await page.evaluate((text) => navigator.clipboard.writeText(text), data);
  await box.focus();
  await box.press("Control+a");
  await box.press("Control+v");
  await expect(page.getByText("۱۲ دقیقه", { exact: true })).toBeVisible();
  await snap(page, "parsed");
  await click(page, "انتشار و دریافت لینک");
  await click(page, "قبلاً ثبت‌نام کرده‌ام");
  await click(page, "ساخت حساب جدید");
  const password = randomUUID();
  await page.locator("[name=name]").fill("آزمون فنی");
  await page.locator("[name=email]").fill(randomUUID() + "@example.invalid");
  await page.locator("[name=password]").fill(password);
  const sent = page.waitForRequest(
    (r) => r.method() === "POST" && r.postDataJSON().op === "publish",
  );
  await click(page, "ادامه و انتشار آزمون");
  const url = await page.getByLabel("Exam link").inputValue({ timeout: 14000 });
  expect(url).toMatch(/\/e\/[a-f0-9]{36}$/);
  const retry = await page.evaluate(
    async (data) =>
      await (
        await fetch("/api/v1.php", {
          method: "POST",
          headers: { "X-JQuiz": "1", "Content-Type": "application/json" },
          body: data,
        })
      ).json(),
    (await sent).postData(),
  );
  expect(url.endsWith(retry.data.slug)).toBeTruthy();
  await click(page, "کپی لینک");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toEqual(
    url,
  );
  await student.goto(url);
  await student.getByLabel("نام", { exact: false }).first().fill("آزمایش");
  await student.getByLabel("کلاس").fill("نهم");
  await snap(student, "entrance");
  await click(student, "شروع آزمون");
  await student.getByRole("radio", { name: "۱۲" }).check();
  await snap(student, "first");
  await expect(student.getByText("ذخیره شد")).toBeVisible({ timeout: 15000 });
  await student.context().setOffline(true);
  await click(student, "بعدی");
  await expect(
    student.getByRole("checkbox", { name: "۲", exact: true }),
  ).toBeVisible();
  await click(student, "قبلی");
  await expect(student.getByRole("radio", { name: "۱۲" })).toBeChecked();
  await click(student, "بعدی");
  await student.context().setOffline(false);
  await click(student, "تحویل آزمون");
  await expect(student.getByText(/ابتدا سؤال/)).toBeVisible();
  await student.getByRole("checkbox", { name: "۲", exact: true }).check();
  await student.getByRole("checkbox", { name: "۶", exact: true }).check();
  await snap(student, "multi");
  await click(student, "تحویل آزمون");
  await expect(student.getByRole("dialog")).toBeVisible();
  await click(student, "بازگشت");
  await click(student, "تحویل آزمون");
  await click(student, "تحویل نهایی");
  await expect(student.getByText(/۱۰۰%/)).toBeVisible();
  await snap(student, "result");
  await click(page, "آزمون‌های من");
  await expect(page.locator(".exam-row")).toHaveCount(1);
  await snap(page, "dashboard");
  page.on("dialog", (d) => d.accept());
  await page.getByLabel("Actions").selectOption("delete");
  await expect(page.locator(".exam-row")).toHaveCount(0);
  await click(page, "امتحان با نمونه");
  await click(page, "ویرایش قبل از انتشار");
  await expect(page.getByLabel("عنوان آزمون")).toHaveValue(exam.settings.title);
  await click(page, "ذخیره و خروج");
  await expect(page.locator(".exam-row")).toHaveCount(1);
  await page.getByLabel("Actions").selectOption("delete");
  await expect(page.locator(".exam-row")).toHaveCount(0);
  expect(
    await page.evaluate(
      async (old) =>
        (
          await fetch("/api/v1.php", {
            method: "POST",
            headers: { "X-JQuiz": "1", "Content-Type": "application/json" },
            body: JSON.stringify({ op: "removeAccount", old }),
          })
        ).ok,
      password,
    ),
  ).toBeTruthy();
  await student.close();
});
