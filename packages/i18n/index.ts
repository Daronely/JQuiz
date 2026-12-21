export let en = false;
export function language(x: boolean) {
  en = x;
  document.documentElement.dir = x ? "ltr" : "rtl";
  document.documentElement.lang = x ? "en" : "fa";
  try {
    localStorage.language = x ? "en" : "fa";
  } catch {
    /* Private browsing */
  }
}
export function t(fa: string, english: string) {
  return en ? english : fa;
}
export const num = (n: number) =>
  n.toLocaleString(en ? "en" : "fa", { maximumFractionDigits: 2 });
export const date = (n: number) =>
  new Date(n * 1000).toLocaleString(en ? "en-GB" : "fa-IR", {
    dateStyle: "short",
    timeStyle: "short",
  });
export function label(s: string) {
  const fa: Record<string, string> = {
    draft: "پیش‌نویس",
    published: "منتشر شده",
    close: "بسته",
    archive: "بایگانی",
    active: "در حال آزمون",
    locked: "قفل شده",
    waiting: "اتاق انتظار",
    done: "تحویل شده",
    scheduled: "زمان‌بندی شده",
    concurrent: "ورود هم‌زمان",
    notify: "اطلاع به معلم",
    checkbox: "چند انتخاب",
    radio: "تک انتخاب",
    questionTimeout: "پایان زمان سؤال",
    resumed: "ادامه با لینک معلم",
    file: "ارسال فایل",
    math: "ریاضی",
    single: "تستی با یک پاسخ درست",
    multi: "تستی با چند پاسخ درست",
    boolean: "درست و نادرست",
    number: "عددی",
    short: "پاسخ کوتاه",
    essay: "تشریحی",
    code: "کدنویسی",
    blank: "جای خالی",
    image: "تصویری",
    order: "مرتب‌سازی",
    match: "تطبیق",
    text: "متن",
    tel: "تلفن",
    email: "ایمیل",
    date: "تاریخ",
    select: "فهرست",
    copy: "کپی",
    cut: "برش",
    paste: "چسباندن متن",
    blur: "خروج از پنجره",
    hidden: "خروج از صفحه",
    contextmenu: "راست‌کلیک",
    fullscreen: "خروج از تمام‌صفحه",
    offline: "قطع اتصال",
    online: "اتصال مجدد",
    reload: "بارگذاری مجدد",
    selectstart: "انتخاب متن",
    shortcut: "میانبر",
    log: "ثبت",
    flag: "علامت‌گذاری",
    lock: "قفل",
    warn: "هشدار",
    confirm: "تأیید هشدار",
    submit: "تحویل",
    start: "شروع",
    timeout: "پایان زمان",
    teacher: "معلم",
    student: "دانش‌آموز",
    admin: "مدیر",
    low: "کم",
    high: "زیاد",
    normal: "معمولی",
    visible: "بازگشت به زبانه",
    focus: "بازگشت به پنجره",
  };
  return t(fa[s] || s, s.charAt(0).toUpperCase() + s.slice(1));
}
export function error(s: string) {
  return (
    (
      {
        draftConflict: t(
          "این آزمون در پنجرهٔ دیگری تغییر کرده است. پیش از ادامه نسخهٔ جدید را باز کنید.",
          "Another editor saved changes. Reopen this exam.",
        ),
        options: t(
          "گزینه‌های تکراری یا خالی را اصلاح کنید.",
          "Check duplicate or missing options.",
        ),
        navigation: t("این جابه‌جایی مجاز نیست.", "Navigation is restricted."),
        disabled: t("عضویت موقتاً بسته است.", "Registration paused."),
        otp: t("کد رمزساز معتبر لازم است", "Valid authenticator code required"),
        invalid: t(
          "اطلاعات واردشده را بررسی کنید",
          "Check the submitted values",
        ),
        key: t("پاسخ درست را انتخاب کنید", "Select an answer key"),
        taken: t("این ایمیل قبلاً ثبت شده است", "Email already registered"),
        credentials: t("اطلاعات ورود صحیح نیست", "Invalid credentials"),
        closed: t("آزمون بسته است", "Exam closed"),
        private: t("دعوت‌نامه معتبر لازم است", "Valid invitation required"),
        early: t("هنوز زمان شروع نرسیده است", "Too early"),
        required: t("به پرسش‌های الزامی پاسخ دهید", "Required answers missing"),
        gone: t("آزمون یا نشست یافت نشد", "Exam or session unavailable"),
        duplicate: t("فرصت شرکت مجدد ندارید", "Attempt limit reached"),
        conflict: t(
          "پاسخ‌ها در پنجره‌ای دیگر تغییر کرده‌اند. صفحه را تازه کنید.",
          "Another window changed the answers. Reload to continue.",
        ),
        slow: t("کمی بعد تلاش کنید", "Try again later"),
        full: t("ظرفیت تکمیل است", "Exam full"),
        denied: t("دسترسی ندارید", "Access denied"),
        login: t("ابتدا وارد حساب شوید", "Sign in first"),
        network: t("اتصال برقرار نشد", "Connection lost"),
        server: t("خطای سرور", "Server error"),
      } as Record<string, string>
    )[s] || s
  );
}
