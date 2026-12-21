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
