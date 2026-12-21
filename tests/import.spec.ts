import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { template } from "../packages/exam-engine/import";
test("five steps, AI validation, confirmed replacement and automatic grading", async ({
  page,
  browser,
  baseURL,
}) => {
  const student = await browser.newPage({
    baseURL,
    viewport: { width: 360, height: 800 },
  });
  const password = randomUUID();
  const click = async (name: string) =>
    page.getByRole("button", { name, exact: true }).click({ timeout: 10000 });
  const snapshot = async (name: string) => {
    for (const width of [1280, 768, 375, 320]) {
      await page.setViewportSize({ width, height: 840 });
      await page.waitForTimeout(100);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
        name + " " + width,
      ).toBeLessThanOrEqual(1);
      if (process.env.SHOTS && [1280, 375].includes(width)) {
        const height = await page.evaluate(
          () => document.documentElement.scrollHeight,
        );
        await page.setViewportSize({ width, height });
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(150);
        await page.screenshot({
          path: process.env.SHOTS + "/" + name + width + ".png",
          fullPage: true,
        });
      }
    }
  };
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await click("ساخت آزمون");
  await page.locator("[name=name]").fill("آزمون فنی");
  await page.locator("[name=email]").fill(randomUUID() + "@example.invalid");
  await page.locator("[name=password]").fill(password);
  await click("ادامه");
  await click("آزمون جدید");
  await page.getByLabel("عنوان آزمون").fill("ریاضی پایه نهم");
  await snapshot("basics");
  await page.getByText("نمره و کارنامه").first().click();
  await page.getByLabel("نمایش فوری نمره").check();
  await click("ادامه");
  await page.getByRole("button", { name: /معمولی/ }).click();
  await snapshot("guard");
  await click("ادامه");
  await click("نوشتن دستی");
  await page.getByLabel("متن سؤال").fill("Old question");
  await click("هوش مصنوعی");
  await page.context().grantPermissions(["clipboard-write", "clipboard-read"]);
  await click("کپی پرامپت");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('"questions"');
  await click("مشاهدهٔ پرامپت");
  await expect(page.getByLabel("Prompt")).toHaveValue(/questions/);
  await click("بستن متن");
  const box = page.getByLabel("پاسخ کامل هوش مصنوعی");
  await box.fill('{"questions":[]}');
  await click("بررسی و پیش‌نمایش");
  await expect(page.locator(".importer [role=alert]")).toBeVisible();
  await expect(page.getByLabel("متن سؤال")).toHaveValue("Old question");
  await page.evaluate(
    (text) => navigator.clipboard.writeText(text),
    JSON.stringify({ questions: template.questions.slice(0, 2) }),
  );
  await box.focus();
  await box.press("Control+a");
  await box.press("Control+v");
  await expect(
    page.getByRole("button", { name: "جایگزینی سؤالات", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "ادامه", exact: true }),
  ).toBeHidden();
  await snapshot("import");
  await click("جایگزینی سؤالات");
  await click("تأیید جایگزینی");
  await expect(page.getByLabel("Key 3")).toBeChecked();
  await snapshot("editor");
  await click("ادامه");
  await snapshot("form");
  await click("ادامه");
  await snapshot("publish");
  await click("انتشار آزمون");
  const url = await page.getByLabel("Exam link").inputValue({ timeout: 12000 });
  await student.goto(url);
  await student.getByLabel("نام و نام خانوادگی").fill("آزمایش");
  await student.getByText("شروع آزمون", { exact: true }).click();
  await student.getByRole("radio", { name: "۱۲" }).check();
  if (process.env.SHOTS)
    await student.screenshot({ path: process.env.SHOTS + "/student.png" });
  await student.getByRole("button", { name: "بعدی", exact: true }).click();
  await student.getByRole("checkbox", { name: "۲", exact: true }).check();
  await student.getByRole("checkbox", { name: "۶", exact: true }).check();
  student.on("dialog", (d) => d.accept());
  await student.getByRole("button", { name: "تحویل آزمون" }).click();
  await student.getByRole("button", { name: "تحویل نهایی" }).click();
  await expect(student.getByText(/۱۰۰%/)).toBeVisible({ timeout: 10000 });
  await click("آزمون‌های من");
  page.on("dialog", (d) => d.accept());
  await page.getByLabel("Actions").selectOption("delete");
  await expect(page.getByText("ریاضی پایه نهم")).toHaveCount(0);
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
