import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Sparkles,
  GraduationCap,
  ShieldCheck,
  ChartNoAxesCombined,
  Check,
  RotateCcw,
  Orbit,
} from "lucide-react";
import { t, en, num } from "../../../packages/i18n";
function OrbitArt() {
  return (
    <svg
      className="orbit"
      viewBox="0 0 480 156"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <clipPath id="disk">
          <circle r="62" />
        </clipPath>
        <pattern
          id="stars"
          width="93"
          height="59"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="7" cy="33" r=".8" fill="#fff" />
          <circle cx="63" cy="9" r="1" fill="#9ea7ff" />
          <circle cx="41" cy="48" r="1.5" fill="#8387e3" />
        </pattern>
        <path id="spark" d="M0 -9 Q1 -1 8 0 Q1 1 0 9 Q-1 1 -8 0 Q-1 -1 0 -9" />
      </defs>
      <path fill="#191f65" d="M0 0h480v156H0z" />
      <path fill="url(#stars)" d="M0 0h480v156H0z" />
      <g fill="none" stroke="#5257bd">
        <path d="M-20 99 Q123 -43 275 1 T530 38" />
        <path d="M82 187 Q140 95 330 115 T532 49" />
      </g>
      <circle cx="89" cy="34" r="14" fill="#94dbfc" />
      <path d="M82 22 Q83 44 102 37 A14 14 0 0 1 82 22" fill="#4a8cea" />
      <g transform="translate(239 78) rotate(-17)">
        <ellipse
          rx="119"
          ry="21"
          fill="none"
          stroke="#7f8fff"
          strokeWidth="9"
        />
        <ellipse
          rx="127"
          ry="26"
          fill="none"
          stroke="#adb4ff"
          strokeWidth="2"
        />
        <g clipPath="url(#disk)">
          <circle r="62" fill="#ffb751" />
          <path
            d="M-65 -53 Q0 -15 65 -53 M-65 3 Q0 37 65 3 M-65 36 Q0 70 65 36"
            strokeWidth="18"
            stroke="#fa7b39"
            fill="none"
          />
          <path
            d="M-65 -25 Q0 15 65 -25 M-65 25 Q0 57 65 25"
            strokeWidth="5"
            stroke="#ffe0a6"
            fill="none"
          />
          <path
            d="M13 -65 A65 65 0 0 1 -32 49 L-22 70 L80 70 V-68Z"
            fill="#b73a42"
            opacity=".34"
          />
        </g>
        <path
          d="M-119 0 A119 21 0 0 0 119 0"
          fill="none"
          stroke="#d4d7ff"
          strokeWidth="9"
        />
        <path
          d="M-127 0 A127 26 0 0 0 127 0"
          fill="none"
          stroke="#adb4ff"
          strokeWidth="2"
        />
      </g>
      <g fill="#ffdf87">
        <use href="#spark" x="143" y="46" />
        <use href="#spark" x="412" y="94" />
      </g>
      <g fill="#fff">
        <use href="#spark" x="44" y="119" />
        <use href="#spark" x="355" y="28" />
      </g>
      <path
        d="M364 53l60 -32"
        stroke="#a9b5ff"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="424" cy="21" r="4" fill="white" />
      <circle cx="391" cy="121" r="6" fill="#e997e8" />
    </svg>
  );
}
function Demo() {
  const [i, next] = useState(0),
    [choice, pick] = useState(-1);
  const quiz = [
    [
      t(
        "کدام سیاره به حلقه‌هایش معروف است؟",
        "Which planet is famous for its rings?",
      ),
      [
        t("مریخ", "Mars"),
        t("زحل", "Saturn"),
        t("زهره", "Venus"),
        t("عطارد", "Mercury"),
      ],
      1,
    ],
    [
      t(
        "بزرگ‌ترین سیارهٔ منظومهٔ شمسی کدام است؟",
        "Which planet is the largest?",
      ),
      [
        t("مشتری", "Jupiter"),
        t("زمین", "Earth"),
        t("زحل", "Saturn"),
        t("مریخ", "Mars"),
      ],
      0,
    ],
    [
      t(
        "کدام سیاره به خورشید نزدیک‌تر است؟",
        "Which planet is closest to the Sun?",
      ),
      [
        t("زمین", "Earth"),
        t("مریخ", "Mars"),
        t("عطارد", "Mercury"),
        t("زهره", "Venus"),
      ],
      2,
    ],
  ] as const;
  const [title, options, key] = quiz[i];
  return (
    <div className="demo-wrap">
      <div className="demo">
        <div className="between">
          <b>
            <Orbit />
            {t("نمونه آزمون علوم", "Science quiz")}
          </b>
          <small>
            {num(i + 1)} / {num(3)}
          </small>
        </div>
        <OrbitArt />
        <h3>{title}</h3>
        <div className="answers">
          {options.map((o, j) => (
            <button
              key={j}
              className={
                choice === j ? (choice === key ? "right" : "wrong") : ""
              }
              aria-pressed={choice === j}
              onClick={() => pick(j)}
            >
              <i>{j === choice && j === key ? <Check /> : num(j + 1)}</i>
              {o}
            </button>
          ))}
        </div>
        <div className="between demo-action">
          <small aria-live="polite">
            {choice === -1
              ? t("یک گزینه را امتحان کنید", "Try an answer")
              : choice === key
                ? t("آفرین، پاسخ درست است!", "Correct!")
                : t("دوباره امتحان کنید", "Try again")}
          </small>
          <button
            className="flat"
            onClick={() => {
              pick(-1);
              next((i + 1) % 3);
            }}
          >
            {i === 2 ? (
              <>
                <RotateCcw />
                {t("از اول", "Restart")}
              </>
            ) : (
              <>
                {t("سؤال بعدی", "Next")}
                {en ? <ArrowRight /> : <ArrowLeft />}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
export default function Home({ go }: { go: (v: string) => void }) {
  return (
    <>
      <section className="hero">
        <div className="intro">
          <div className="eyebrow">
            <span />{" "}
            {t("طراحی و برگزاری آزمون آنلاین", "Online assessment platform")}
          </div>
          <h1>
            {t("آزمون آنلاین،", "Your exam,")}
            <br />
            <strong>
              {t("به سبک شما", "your rules")}
              <svg viewBox="0 0 300 20" aria-hidden>
                <path
                  d="M4 13 Q140 -3 296 12 Q225 8 195 17"
                  stroke="#f8b827"
                  strokeWidth="6"
                  fill="none"
                  strokeLinecap="round"
                />
              </svg>
            </strong>
          </h1>
          <p>
            {t(
              "سؤال‌ها را بنویسید یا با کمک هوش مصنوعی وارد کنید. یک لینک برای کلاس بفرستید و نتیجه‌ها را همان‌جا ببینید.",
              "Write questions or import them with AI. Send your class one link and see results as they come in.",
            )}
          </p>
          <div className="row">
            <button className="primary big" onClick={() => go("signup")}>
              {t("ساخت آزمون", "Create an exam")}
              {en ? <ArrowRight /> : <ArrowLeft />}
            </button>
            <button className="big" onClick={() => go("join")}>
              <GraduationCap />
              {t("شرکت در آزمون", "Join exam")}
            </button>
          </div>
        </div>
        <Demo />
      </section>
      <div className="features" id="features">
        {[
          [
            Sparkles,
            t("ورود گروهی سؤال‌ها", "Bulk import"),
            t(
              "پرامپت را کپی کنید و پاسخ هوش مصنوعی را به سؤال‌های قابل ویرایش تبدیل کنید.",
              "Turn an AI response into editable questions with a ready-made prompt.",
            ),
          ],
          [
            ShieldCheck,
            t("قوانین روشن برای همه", "Transparent rules"),
            t(
              "قوانین را خودتان انتخاب کنید. دانش‌آموز قبل از شروع آن‌ها را می‌بیند.",
              "Set rules that students can see before they start.",
            ),
          ],
          [
            ChartNoAxesCombined,
            t("تصحیح و کارنامه", "Grading and results"),
            t(
              "تستی‌ها خودکار تصحیح می‌شوند. برای پاسخ‌های تشریحی نمره و بازخورد بنویسید.",
              "Auto-grade choices and give written feedback on essays.",
            ),
          ],
        ].map(([Icon, title, body]) => {
          const I = Icon as typeof Sparkles;
          return (
            <article key={String(title)}>
              <I />
              <div>
                <h3>{String(title)}</h3>
                <p>{String(body)}</p>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
