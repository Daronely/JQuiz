import { test, expect, request, APIRequestContext } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { blank, question } from "../packages/shared";
async function call(
  c: APIRequestContext,
  op: string,
  p: object = {},
  status = 200,
) {
  const res = await c.post("/api/v1.php", {
    headers: { "X-JQuiz": "1" },
    data: { op, ...p },
  });
  const body = await res.json();
  expect(res.status(), op + " " + body.error).toBe(status);
  return body.data;
}
test("ownership, version isolation, field checks, Guard, concurrency, immutable submission and release", async ({
  baseURL,
}) => {
  const [a, b, s] = await Promise.all(
    [1, 2, 3].map(() =>
      request.newContext({
        baseURL,
        proxy:
          baseURL?.startsWith("https:") && process.env.HTTPS_PROXY
            ? { server: process.env.HTTPS_PROXY }
            : undefined,
      }),
    ),
  );
  const password = randomUUID();
  for (const c of [a, b])
    await call(c, "signup", {
      name: "QA",
      email: randomUUID() + "@example.invalid",
      password,
    });
  const d = blank();
  d.title = "Integration";
  d.guard.paste = {
    action: "flag",
    limit: 1,
    grace: 0,
    cooldown: 30,
    prevent: true,
    severity: "high",
    message: "",
  };
  d.questions = [
    {
      ...question(),
      title: "Test",
      type: "short",
      key: "hidden-key",
      required: true,
    },
  ];
  const { id } = await call(a, "publish", { draft: d });
  const [{ slug }] = await call(a, "list");
  await call(b, "report", { id }, 404);
  await call(b, "delete", { id }, 404);
  await call(s, "join", { slug, person: [] }, 422);
  const x = await call(s, "join", { slug, person: ["A"] });
  expect(JSON.stringify(x)).not.toContain("hidden-key");
  await call(s, "join", { slug, person: ["A"] }, 422);
  await call(s, "submit", { slug, revision: 0, answers: {} }, 422);
  await call(s, "save", { slug, revision: 0, answers: ["hidden-key"] });
  await call(s, "save", { slug, revision: 0, answers: ["changed"] }, 409);
  await call(a, "publish", {
    id,
    draft: { ...d, questions: [{ ...d.questions[0], key: "later-key" }] },
  });
  await call(s, "event", { slug, kind: "paste" });
  await call(s, "event", { slug, kind: "paste" });
  const [attempt] = await call(a, "report", { id });
  expect(attempt.flag).toBe(1);
  expect(
    attempt.events.filter((e: { kind: string }) => e.kind === "paste"),
  ).toHaveLength(1);
  await call(a, "manage", { id, attempt: attempt.id, action: "lock" });
  expect((await call(s, "pulse", { slug })).state).toBe("locked");
  await call(a, "manage", { id, attempt: attempt.id, action: "unlock" });
  const result = await call(s, "submit", { slug, revision: 1 });
  expect(result.grades).toBeUndefined();
  await call(a, "release", { id });
  const replay = await call(s, "submit", {
    slug,
    revision: 1,
    answers: ["changed"],
  });
  expect(replay.grades[0].score).toBe(1);
  expect(replay.questions[0].key).toBeUndefined();
  await call(a, "delete", { id });
  for (const c of [a, b]) await call(c, "removeAccount", { old: password });
});
test("server deadline overrides a late answer", async ({ baseURL }) => {
  const a = await request.newContext({
      baseURL,
      proxy:
        baseURL?.startsWith("https:") && process.env.HTTPS_PROXY
          ? { server: process.env.HTTPS_PROXY }
          : undefined,
    }),
    s = await request.newContext({
      baseURL,
      proxy:
        baseURL?.startsWith("https:") && process.env.HTTPS_PROXY
          ? { server: process.env.HTTPS_PROXY }
          : undefined,
    });
  const password = randomUUID();
  await call(a, "signup", {
    name: "QA",
    email: randomUUID() + "@example.invalid",
    password,
  });
  const draft = {
    ...blank(),
    title: "Timer",
    end: Math.floor(Date.now() / 1000) + 6,
    questions: [{ ...question(), type: "short", title: "Test", key: "a" }],
  };
  const { id } = await call(a, "publish", { draft });
  const [{ slug }] = await call(a, "list");
  await call(s, "join", { slug, person: ["B"] });
  await new Promise((resolve) => setTimeout(resolve, 7000));
  const result = await call(s, "save", { slug, revision: 0, answers: ["a"] });
  expect(result.state).toBe("done");
  const [attempt] = await call(a, "report", { id });
  expect(attempt.grades[0].score).toBe(0);
  await call(a, "delete", { id });
  await call(a, "removeAccount", { old: password });
});
test("required one-way navigation, stale teacher edits and shuffled grading", async ({
  baseURL,
}) => {
  const context = () =>
    request.newContext({
      baseURL,
      proxy:
        baseURL?.startsWith("https:") && process.env.HTTPS_PROXY
          ? { server: process.env.HTTPS_PROXY }
          : undefined,
    });
  const a = await context(),
    s = await context(),
    password = randomUUID();
  await call(a, "signup", {
    name: "QA",
    email: randomUUID() + "@example.invalid",
    password,
  });
  const draft = {
    ...blank(),
    title: "QA",
    back: false,
    release: true,
    shuffleOptions: true,
    questions: [
      {
        ...question(),
        title: "1+1",
        options: ["2", "8"],
        key: "0",
        required: true,
      },
      { ...question(), title: "3+3", type: "number", key: "۶" },
    ],
  };
  const { id, etag } = await call(a, "publish", { draft });
  const [{ slug }] = await call(a, "list");
  await call(a, "draft", { id, etag, draft: { ...draft, title: "Next" } });
  await call(a, "draft", { id, etag, draft }, 409);
  const x = await call(s, "join", { slug, person: ["A"] });
  await call(s, "save", { slug, cursor: 1, revision: 0, answers: {} }, 422);
  const v = String(x.questions[0].options.indexOf("2"));
  const save = {
    slug,
    cursor: 1,
    revision: 0,
    answers: [v],
    changeId: randomUUID(),
  };
  await call(s, "save", save);
  expect((await call(s, "save", save)).revision).toBe(1);
  const result = await call(s, "submit", {
    slug,
    cursor: 1,
    revision: 1,
    answers: [v, "6"],
  });
  expect(result.grades.map((g: { score: number }) => g.score)).toEqual([1, 1]);
  await call(a, "delete", { id });
  await call(a, "removeAccount", { old: password });
});
test("private links, timed and conditional questions, recovery and online revisions", async ({
  baseURL,
}) => {
  const context = () =>
    request.newContext({
      baseURL,
      proxy:
        baseURL?.startsWith("https:") && process.env.HTTPS_PROXY
          ? { server: process.env.HTTPS_PROXY }
          : undefined,
    });
  const a = await context(),
    s = await context(),
    second = await context(),
    password = randomUUID();
  await call(a, "signup", {
    name: "QA",
    email: randomUUID() + "@example.invalid",
    password,
  });
  const draft = {
    ...blank(),
    title: "QA timed",
    back: false,
    private: true,
    release: true,
    questions: [
      { ...question(), title: "Choose a route", options: ["A", "B"], key: "0" },
      {
        ...question(),
        title: "Conditional",
        when: "1",
        type: "short",
        key: "hidden-key",
      },
      { ...question(), title: "Final", seconds: 4, type: "short", key: "x" },
    ],
  };
  const { id } = await call(a, "publish", { draft });
  const [{ slug }] = await call(a, "list");
  await call(s, "access", { slug }, 403);
  const invite = await call(a, "invite", { id });
  const joined = await call(s, "join", { slug, invite, person: ["A"] });
  expect(joined.questions[1].title).toBe("");
  await call(second, "join", { slug, invite, person: ["B"] }, 403);
  const [attempt] = await call(a, "report", { id });
  const resume = await call(a, "manage", {
    id,
    attempt: attempt.id,
    action: "resume",
  });
  await call(second, "access", { slug, resume });
  await call(s, "pulse", { slug }, 404);
  const next = await call(second, "save", {
    slug,
    cursor: 1,
    revision: 0,
    answers: ["0"],
  });
  expect(next.questions.map((q: { title: string }) => q.title)).toEqual([
    "Choose a route",
    "Final",
  ]);
  expect(next.questionDeadline).toBeGreaterThan(0);
  await new Promise((resolve) => setTimeout(resolve, 5100));
  const result = await call(second, "submit", {
    slug,
    cursor: 1,
    revision: 1,
    answers: ["0", "x"],
  });
  expect(result.state).toBe("done");
  expect(result.grades.map((g: { score: number }) => g.score)).toEqual([1, 0]);
  await call(a, "delete", { id });
  await call(a, "removeAccount", { old: password });
});
