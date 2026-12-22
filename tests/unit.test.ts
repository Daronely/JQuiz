import { expect, test } from "vitest";
import { csvCell, joinCode, median } from "../packages/exam-engine";
test("CSV prevents formulas and quotes separators", () => {
  expect(csvCell(" =1+1")).toBe('"\' =1+1"');
  expect(csvCell('a,"b')).toBe('"a,""b"');
});
test("median for odd, even and missing scores", () => {
  expect(median([3, 5, 1])).toBe(3);
  expect(median([100, 0])).toBe(50);
  expect(median([])).toBeNull();
});
test("join links retain only the code and optional invitation", () => {
  const code = "a".repeat(36);
  expect(
    joinCode.parse("https://example.test/e/" + code + "?invite=" + code),
  ).toBe(code + "?invite=" + code);
  expect(joinCode.parse("/e/" + code + "/?invite=" + code + "&compat=1")).toBe(
    code + "?invite=" + code + "&compat=1",
  );
  expect(joinCode.parse(code + "?compat=1")).toBe(code + "?compat=1");
  expect(joinCode.safeParse(code + "?compat=1&bad=1").success).toBe(false);
  expect(joinCode.safeParse(code + "/extra").success).toBe(false);
});
import {
  parseQuestions,
  template,
  aiPrompt,
} from "../packages/exam-engine/import";
test("AI prompt sample and fenced responses map one-based answers to the grading keys", () => {
  const source = JSON.stringify(template);
  expect(aiPrompt()).toContain("questions");
  expect(
    parseQuestions("```json\n" + source + "\n```").map((q) => q.key),
  ).toEqual(["2", "0,2", ""]);
  expect(
    parseQuestions(
      JSON.stringify([{ ...template.questions[0], answer: "۳", score: "۲٫۵" }]),
    )[0],
  ).toMatchObject({ key: "2", score: 2.5 });
});
test("invalid AI output fails atomically and never trusts a provided key", () => {
  for (const bad of [
    { answer: 0 },
    { answer: 5 },
    { answer: [1, 2] },
    { score: -1 },
    { options: ["x", "x"] },
    { answer: undefined, key: "0" },
  ]) {
    expect(() =>
      parseQuestions(
        JSON.stringify([
          template.questions[0],
          { ...template.questions[0], ...bad },
        ]),
      ),
    ).toThrow();
  }
  expect(() => parseQuestions("not json")).toThrow();
});
import {
  fullPrompt,
  exampleExam,
  parseExam,
} from "../packages/exam-engine/quick";
test("whole-exam prompt configures fields, policy, timing, navigation and grading", () => {
  expect(fullPrompt()).toContain('"settings"');
  const x = exampleExam();
  const d = parseExam(
    JSON.stringify({
      ...x,
      settings: {
        ...x.settings,
        minutes: "۲۵",
        guard: "strict",
        fields: ["کد", "نام"],
        all: true,
      },
      questions: x.questions.map((q) => ({
        ...q,
        seconds: 50,
        required: true,
      })),
    }),
  );
  expect(d).toMatchObject({
    title: x.settings.title,
    minutes: 25,
    release: true,
    all: false,
    back: false,
    guard: { copy: { prevent: true } },
  });
  expect(d.questions[1]).toMatchObject({
    key: "0,2",
    seconds: 50,
    required: true,
  });
  expect(d.fields.map((f) => f.label)).toEqual(["کد", "نام"]);
  expect(parseExam(JSON.stringify(x.questions)).questions).toHaveLength(2);
  for (const payload of [x.questions, { questions: x.questions }]) {
    expect(parseExam(JSON.stringify(payload)).title).toBe("آزمون جدید");
  }
});
test("unsafe or malformed generated settings cannot publish", () => {
  for (const bad of [
    { minutes: 0 },
    { guard: "lock" },
    { sample: 9 },
    { fields: [] },
    { retention: 1 },
    { end: "2020-01-02T03:04:00Z" },
    { account: "false" },
    { private: true },
    { password: "bad" },
  ])
    expect(() =>
      parseExam(JSON.stringify({ ...exampleExam(), settings: bad })),
    ).toThrow();
});
import { strictest } from "../packages/exam-engine/presets";
import { signals } from "../packages/guard";
test("ruthless is opt-in and warns on the first instance of all supported signals", () => {
  const guard = strictest();
  expect(Object.keys(guard)).toEqual([...signals]);
  expect(Object.values(guard).filter((r) => r.prevent)).toHaveLength(6);
  for (const rule of Object.values(guard)) {
    expect(rule.action).toBe("warn");
    expect(rule.limit).toBe(1);
    expect(rule.message.length).toBeGreaterThan(5);
  }
  const example = exampleExam();
  expect(
    parseExam(
      JSON.stringify({
        ...example,
        settings: { ...example.settings, guard: "ruthless" },
      }),
    ).guard,
  ).toEqual(guard);
});
test("AI imports each structured answer without exposing keys in the question", () => {
  const items = ["a", "b"];
  const set = [
    { type: "match", question: "M", items, options: ["1", "2"] },
    { type: "order", question: "O", items },
    { type: "blank", question: "Fill ___", answer: "yes" },
    { type: "code", question: "Code" },
    { type: "file", question: "PDF" },
  ];
  for (const prompt of [fullPrompt(), aiPrompt()])
    expect(prompt).toContain("match");
  const text = JSON.stringify({ ...exampleExam(), questions: set });
  expect(parseExam(text).questions.map((q) => q.key)).toEqual([
    "0,1",
    "0,1",
    "yes",
    "",
    "",
  ]);
  expect(parseQuestions(text)[0].items).toEqual(items);
  for (const invalid of [
    { items: ["a", "a"] },
    { options: ["a", "b", "c"] },
    { answer: [1, 0] },
  ])
    expect(() =>
      parseQuestions(JSON.stringify([{ ...set[0], ...invalid }])),
    ).toThrow();
});
test("mobile Markdown escapes outside JSON strings work for both import paths", () => {
  const title = String.raw`a \\[literal\\] "quoted" [x]`;
  for (const slash of ["\\", "\\\\"]) {
    const raw =
      '{"questions":' +
      slash +
      '[{"question":' +
      JSON.stringify(title) +
      ',"type":"single","options":' +
      slash +
      '["الف","ب"' +
      slash +
      '],"answer":2,"score":1}' +
      slash +
      "]}";
    for (const q of [parseQuestions(raw)[0], parseExam(raw).questions[0]]) {
      expect(q.title).toBe(title);
      expect(q.key).toBe("1");
    }
  }
  expect(() => parseQuestions('{"questions":\\[}')).toThrow();
});
