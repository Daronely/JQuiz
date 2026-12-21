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
