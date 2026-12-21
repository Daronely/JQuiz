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
  ] as Record<string, Rule>[];
