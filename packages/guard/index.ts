import type { Rule } from "../shared";
export const signals = [
  "hidden",
  "visible",
  "blur",
  "focus",
  "fullscreen",
  "copy",
  "cut",
  "paste",
  "contextmenu",
  "selectstart",
  "shortcut",
  "offline",
  "online",
  "reload",
  "concurrent",
];
export function guard(rules: Record<string, Rule>, send: (s: string) => void) {
  // Older Safari accepts the options object but ignores its signal property.
  const detach: Array<() => void> = [];
  const event = (name: string, e?: Event) => {
    const r = rules[name];
    if (!r) return;
    if (name === "selectstart") {
      // Chrome also dispatches selectstart from text nodes inside controls.
      const target = e?.target;
      const element =
        target instanceof Element
          ? target
          : target instanceof Node
            ? target.parentElement
            : null;
      if (
        !element?.closest(".answer-card") ||
        element.closest("input,textarea,select,button,[contenteditable=true]")
      )
        return;
    }
    if (r.prevent && e?.cancelable) e.preventDefault();
    send(name);
  };
  const on = (target: EventTarget, key: string, f: (e: Event) => void) => {
    target.addEventListener(key, f);
    detach.push(() => target.removeEventListener(key, f));
  };
  for (const key of ["blur", "focus", "offline", "online"])
    on(window, key, () => event(key));
  for (const key of ["copy", "cut", "paste", "contextmenu", "selectstart"])
    on(document, key, (e) => event(key, e));
  on(document, "visibilitychange", () =>
    event(document.hidden ? "hidden" : "visible"),
  );
  on(document, "fullscreenchange", () => {
    if (!document.fullscreenElement) event("fullscreen");
  });
  on(document, "keydown", (e) => {
    const k = e as KeyboardEvent;
    if ((k.ctrlKey || k.metaKey) && ["p", "s"].includes(k.key.toLowerCase()))
      event("shortcut", k);
  });
  return () => detach.forEach((remove) => remove());
}
