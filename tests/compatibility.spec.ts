import { test, expect } from "@playwright/test";

const iphone =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 15_8_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Mobile/15E148 Safari/604.1";
const modern = iphone.replace("15_8_8", "18_5").replace("15.6", "18.5");

test("choose one client for each device, including direct exam links", async ({
  request,
}) => {
  for (const [agent, path, compatible] of [
    [iphone, "/", true],
    [
      iphone.replace("Version/15.6", "CriOS/124.0"),
      "/e/123abc?invite=example",
      true,
    ],
    [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/15.4 Safari/605.1.15",
      "/",
      true,
    ],
    ["Mozilla/5.0 Android Chrome/92.0.0.0 Mobile Safari/537.36", "/", true],
    [modern, "/e/123abc", false],
    [modern, "/?compat=1", true],
  ] as const) {
    const res = await request.get(path, { headers: { "User-Agent": agent } });
    expect(res.ok()).toBeTruthy();
    expect(res.headers()["cache-control"]).toContain("no-store");
    const body = await res.text();
    expect(body.includes('<meta name="jq-compatible"')).toBe(compatible);
    expect(body.includes("/_next/static/chunks/")).toBe(!compatible);
    const versions = [...body.matchAll(/\/releases\/([a-f0-9]{16})\//g)].map(
      (m) => m[1],
    );
    expect(new Set(versions).size).toBe(1);
    expect(body).not.toMatch(/(?:src|href)="\/(?:_next|academy)\//);
  }
});
test("a failed startup switches once and preserves the original query and fragment", async ({
  page,
}) => {
  let documents = 0;
  page.on("request", (r) => {
    if (r.resourceType() === "document") documents++;
  });
  await page.route("**/_next/static/chunks/app/page-*.js", (r) => r.abort());
  await page.goto("/?lesson=math&invite=example#part-2", {
    waitUntil: "commit",
  });
  await expect(page.locator("html[data-ready]")).toHaveCount(1, {
    timeout: 22000,
  });
  const url = new URL(page.url());
  expect(url.searchParams.get("compat")).toBe("1");
  expect(url.searchParams.get("lesson")).toBe("math");
  expect(url.searchParams.get("invite")).toBe("example");
  expect(url.hash).toBe("#part-2");
  expect(documents).toBe(2);
  await expect(page.locator(".boot-notice")).toBeHidden();
  await page.locator("#reply").fill(
    JSON.stringify({
      questions: [{ type: "short", question: "حاصل ۲+۲؟", answer: "۴" }],
    }),
  );
  await expect(page.getByLabel("عنوان آزمون")).toHaveValue("آزمون جدید");
});
test("a broken compatible bundle shows retry instead of a reload loop", async ({
  page,
}) => {
  let documents = 0;
  page.on("request", (r) => {
    if (r.resourceType() === "document") documents++;
  });
  await page.route("**/compatible.js", (r) => r.abort());
  await page.goto("/e/123abc?compat=1&resume=example");
  await expect(page.locator(".boot-notice strong")).toBeVisible();
  await expect(page.locator("#jq-retry")).toHaveAttribute("href", page.url());
  expect(documents).toBe(1);
});
for (const mode of ["modern", "compatible"]) {
  test(
    mode + " caches versioned assets across visits",
    async ({ browser, baseURL }) => {
      const page = await browser.newPage({
        baseURL,
        userAgent: mode === "modern" ? modern : iphone,
        viewport: { width: 375, height: 667 },
        hasTouch: true,
        isMobile: true,
      });
      try {
        const visit = async (path: string) => {
          await page.goto(path);
          await expect(page.locator("html[data-ready]")).toHaveCount(1, {
            timeout: 15000,
          });
          await page.waitForLoadState("networkidle");
          return page.evaluate(() =>
            performance
              .getEntriesByType("resource")
              .map((e) => e as PerformanceResourceTiming)
              .filter((e) => /\/releases\/.+\.(js|css)$/.test(e.name))
              .map((e) => ({
                path: new URL(e.name).pathname,
                bytes: e.transferSize,
              })),
          );
        };
        const first = await visit("/");
        const second = await visit("/?return=1");
        expect(first.some((r) => r.path.endsWith(".css"))).toBe(true);
        expect(first.some((r) => r.path.endsWith(".js"))).toBe(true);
        expect(first.some((r) => r.bytes > 0)).toBe(true);
        expect(new Set(second.map((r) => r.path))).toEqual(
          new Set(first.map((r) => r.path)),
        );
        expect(second.filter((r) => r.bytes !== 0)).toEqual([]);
      } finally {
        await page.close();
      }
    },
  );
}
