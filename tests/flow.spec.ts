import { test, expect, Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
const fits = async (p: Page) =>
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(1);
test("teacher publishes and a mobile student resumes, submits and sees a released score", async ({
  browser,
  baseURL,
}) => {
  const t = await browser.newPage({
      viewport: { width: 375, height: 790 },
      baseURL,
    }),
    s = await browser.newPage({
      viewport: { width: 320, height: 680 },
      baseURL,
    });
  const click = (p: Page, name: string) =>
    p.getByRole("button", { name, exact: true }).click({ timeout: 8000 });
  for (const p of [s, t]) {
    p.on("pageerror", (e) => console.log(e.message));
    p.on("response", async (r) => {
      if (r.status() >= 400)
        console.log(
          r.status(),
          r.url().split("?")[0],
          (await r.text()).slice(0, 100),
        );
    });
  }
  await t.goto("/");
  await t.waitForLoadState("networkidle");
  await click(t, "ساخت آزمون");
  await t.locator("[name=name]").fill("آزمون فنی");
  await t.locator("[name=email]").fill(randomUUID() + "@example.invalid");
  const password = randomUUID();
  await t.locator("[name=password]").fill(password);
  await click(t, "ادامه");
  await click(t, "آزمون جدید");
  await fits(t);
  await t.getByLabel("عنوان آزمون").fill("آزمون ریاضی");
  await t.getByText("نمره و کارنامه", { exact: false }).first().click();
  await t.getByLabel("نمایش فوری نمره").check();
  await click(t, "ادامه");
  await fits(t);
  await click(t, "ادامه");
  await fits(t);
  await click(t, "نوشتن دستی");
  await t.getByLabel("متن سؤال").fill("2 + 2");
  for (let i = 1; i <= 4; i++)
    await t.getByLabel("Option " + i, { exact: true }).fill(String(i));
  await t.getByLabel("Key 4").check();
  await click(t, "ادامه");
  await fits(t);
  await click(t, "ادامه");
  await fits(t);
  await click(t, "انتشار آزمون");
  const url = await t.getByLabel("Exam link").inputValue({ timeout: 10000 });
  await fits(t);
  await s.goto(url);
  await s.getByLabel("نام و نام خانوادگی").fill("آزمایش");
  await click(s, "شروع آزمون");
  await expect(s.getByRole("radio", { name: "4" })).toBeVisible({
    timeout: 15000,
  });
  await fits(s);
  await s.context().setOffline(true);
  await s.getByRole("radio", { name: "4" }).check();
  await expect(s.getByText("آفلاین")).toBeVisible();
  await s.context().setOffline(false);
  await expect(s.getByText("ذخیره شد")).toBeVisible();
  await s.reload();
  await expect(s.getByRole("radio", { name: "4" })).toBeChecked();
  s.on("dialog", (d) => d.accept());
  await click(s, "تحویل آزمون");
  await s.getByRole("button", { name: "تحویل نهایی" }).click();
  await expect(s.getByText("آزمون تحویل شد")).toBeVisible();
  await expect(s.getByText(/قبول/)).toBeVisible();
  await fits(s);
  await expect(t.getByRole("button", { name: "بررسی" })).toBeVisible({
    timeout: 12000,
  });
  const search = t.getByPlaceholder("جستجوی شرکت‌کننده");
  await search.fill("بدون نتیجه");
  await expect(
    t.getByText("با این جست‌وجو یا فیلتر کسی پیدا نشد."),
  ).toBeVisible();
  await t.locator("details.exports summary").click();
  const downloaded = t.waitForEvent("download");
  await click(t, "JSON");
  const download = await downloaded;
  const { readFile } = await import("node:fs/promises");
  expect(JSON.parse(await readFile(await download.path(), "utf8"))).toEqual([]);
  await search.fill("  آزمایش ");
  await click(t, "بررسی");
  const grade = t.getByLabel("نمره", { exact: true });
  await grade.fill("9999");
  await click(t, "ثبت نمره");
  await expect(grade).toBeFocused();
  await expect(t.getByText(/نمرهٔ سؤال ۱ را بین/)).toBeVisible();
  await fits(t);
  await t.getByLabel("نمره", { exact: true }).fill("0");
  await click(t, "ثبت نمره");
  await expect(t.getByRole("button", { name: "بررسی" })).toBeVisible();
  await click(s, "به‌روزرسانی");
  await expect(s.getByText(/مردود/)).toBeVisible();
  await click(t, "آزمون‌های من");
  t.on("dialog", (d) => d.accept());
  await t.getByLabel("Actions").selectOption("delete");
  await expect(t.getByText("آزمون ریاضی")).toHaveCount(0);
  const removed = await t.evaluate(
    async (old) =>
      (
        await fetch("/api/v1.php", {
          method: "POST",
          headers: { "X-JQuiz": "1", "Content-Type": "application/json" },
          body: JSON.stringify({ op: "removeAccount", old }),
        })
      ).ok,
    password,
  );
  expect(removed).toBeTruthy();
  await t.close();
  await s.close();
});
test("English layout in light and dark at phone, tablet and desktop widths", async ({
  page,
}) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByText("EN", { exact: true }).click();
  await expect(page.getByText("Join exam", { exact: true })).toBeVisible();
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await fits(page);
    await page.getByLabel("Theme").click();
    await fits(page);
  }
});
