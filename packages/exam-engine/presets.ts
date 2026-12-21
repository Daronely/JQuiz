import { signals } from "../guard";
import { t } from "../i18n";
import type { Rule } from "../shared";
export const rule = (action = "log", prevent = false): Rule => ({
  action,
  limit: 1,
  grace: 0,
  cooldown: 3,
  severity: "normal",
  message: "",
  prevent,
});
export function warning(kind: string) {
  const messages: Record<string, string> = {
    hidden: t(
      "از صفحهٔ آزمون خارج شدید. به همین صفحه برگردید.",
      "You left the exam. Return to this tab.",
    ),
    visible: t(
      "به صفحهٔ آزمون برگشتید. از همین‌جا ادامه دهید.",
      "You are back. Continue the exam here.",
    ),
    blur: t("پنجرهٔ آزمون از حالت فعال خارج شد.", "The exam window lost focus."),
    focus: t("پنجرهٔ آزمون دوباره فعال شد.", "The exam window is active again."),
    fullscreen: t(
      "از حالت تمام‌صفحه خارج شدید. دوباره تمام‌صفحه را فعال کنید.",
      "You exited fullscreen. Please return to fullscreen.",
    ),
    copy: t("کپی کردن متن آزمون مجاز نیست.", "Copying is not allowed."),
    cut: t("بریدن متن در این آزمون مجاز نیست.", "Cutting text is not allowed."),
    paste: t(
      "چسباندن متن مجاز نیست. پاسخ را خودتان بنویسید.",
      "Pasting is not allowed. Type your answer.",
    ),
    contextmenu: t(
      "منوی راست‌کلیک در آزمون بسته است.",
      "The context menu is disabled.",
    ),
    selectstart: t(
      "انتخاب متن سؤال مجاز نیست.",
      "Selecting question text is not allowed.",
    ),
    shortcut: t(
      "چاپ یا ذخیرهٔ صفحه مجاز نیست.",
      "Printing or saving the page is not allowed.",
    ),
    offline: t(
      "اینترنت قطع شد. تا اتصال دوباره صفحه را نبندید.",
      "Offline. Keep this page open.",
    ),
    online: t(
      "اتصال برقرار شد. ذخیرهٔ پاسخ‌ها ادامه دارد.",
      "Reconnected. Saving answers.",
    ),
    reload: t("بارگذاری دوبارهٔ صفحه ثبت شد.", "Page reload recorded."),
    concurrent: t(
      "آزمون در پنجرهٔ دیگری باز است. فقط یک پنجره را باز نگه دارید.",
      "Keep only one exam window open.",
    ),
  };
  return messages[kind];
}
export const strictest = () =>
  Object.fromEntries(
    signals.map((k) => [
      k,
      {
        ...rule(
          "warn",
          [
            "copy",
            "cut",
            "paste",
            "contextmenu",
            "selectstart",
            "shortcut",
          ].includes(k),
        ),
        message: warning(k),
      },
    ]),
  );
export const presets = () =>
  [
    {},
    {
      hidden: rule("warn"),
      paste: rule("warn", true),
      offline: rule(),
      online: rule(),
    },
    {
      hidden: rule("flag"),
      fullscreen: rule("warn"),
      copy: rule("warn", true),
      paste: rule("warn", true),
      contextmenu: rule("log", true),
      reload: rule(),
      concurrent: rule("notify"),
      offline: rule(),
      online: rule(),
    },
    strictest(),
  ] as Record<string, Rule>[];
