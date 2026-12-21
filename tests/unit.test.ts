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
