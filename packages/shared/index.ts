import { t, error } from "../i18n";
export type User = {
  id: string;
  name: string;
  role: string;
  email: string;
  blocked: number;
  verified: number;
  hasOtp: number;
};
export type Field = {
  label: string;
  type: string;
  required: boolean;
  unique: boolean;
  options: string;
  hint: string;
  placeholder: string;
  initial?: string;
};
export type Rule = {
  action: string;
  limit: number;
  severity: string;
  grace: number;
  cooldown: number;
  message: string;
  prevent: boolean;
};
export const question = () => ({
  type: "single",
  section: "",
  title: "",
  description: "",
  media: "",
  options: ["", "", "", ""],
  key: "",
  score: 1,
  penalty: 0,
  partial: false,
  required: false,
  explanation: "",
  rubric: "",
  seconds: 0,
  when: "",
  items: [] as string[],
});
export type Q = ReturnType<typeof question>;
export const field = (): Field => ({
  label: t("نام و نام خانوادگی", "Full name"),
  type: "text",
  required: true,
  unique: false,
  options: "",
  hint: "",
  placeholder: "",
});
export const blank = () => ({
  title: "",
  description: "",
  instructions: "",
  minutes: 30,
  start: 0,
  end: 0,
  attempts: 1,
  capacity: 0,
  pass: 50,
  release: false,
  showKey: false,
  showFeedback: true,
  showExplanation: false,
  late: 0,
  retention: 0,
  review: true,
  shuffle: false,
  shuffleOptions: false,
  sample: 0,
  back: true,
  skip: true,
  all: false,
  waiting: false,
  private: false,
  account: false,
  password: "",
  whitelist: "",
  completion: "",
  questions: [question()],
  fields: [field()],
  guard: {} as Record<string, Rule>,
});
export type Draft = ReturnType<typeof blank>;
export type Exam = {
  etag?: string;
  pending: number;
  live?: Pick<
    Draft,
    "title" | "pass" | "private" | "start" | "end" | "minutes"
  >;
  id: string;
  slug: string;
  draft: Draft;
  status: string;
  version: number;
  participants: number;
  released: number;
  modified: number;
};
export type Grade = { score: number | null; feedback: string };
export type Attempt = {
  version: number;
  pass: number;
  indices: number[];
  history: { stamp: number; detail: string }[];
  etag: string;
  revision: number;
  id: string;
  state: string;
  started: number;
  finished: number;
  seen: number;
  deadline: number;
  flag: number;
  cursor: number;
  message: string;
  person: string[];
  displayName?: string;
  fields: Field[];
  questions: Q[];
  answers: Record<number, string>;
  grades: Grade[];
  events: {
    duration?: number;
    kind: string;
    stamp: number;
    action: string;
    policy: string;
  }[];
};
export type Session = Attempt & {
  exam: Draft;
  protected: boolean;
  count: number;
  questionDeadline: number;
  action?: string;
  finalWhen?: string;
};
export let skew = 0;
export const now = () => Math.floor((Date.now() + skew) / 1000);
export async function api<T = void>(op: string, p: object = {}): Promise<T> {
  const res = await fetch("/api/v1.php", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-JQuiz": "1" },
    body: JSON.stringify({ op, ...p }),
    signal: AbortSignal.timeout?.(20000),
  }).catch(() => {
    throw Error("network");
  });
  const x = await res.json().catch(() => {
    throw Error("server");
  });
  if (!res.ok || x.error) throw Error(x.error || "server");
  skew = x.now * 1000 - Date.now();
  return x.data;
}
export function notify(s: string) {
  window.dispatchEvent(new CustomEvent("toast", { detail: s }));
}
export function warn(e: unknown) {
  notify(error(e instanceof Error ? e.message : "server"));
}
export const link = (slug: string) => location.origin + "/e/" + slug;
export const total = (a: Attempt) =>
  a.questions.reduce((n, q) => n + q.score, 0);
export const score = (a: Attempt) =>
  a.grades.reduce((n, g) => n + Number(g.score), 0);
export const percent = (a: Attempt) => (100 * score(a)) / total(a);
