import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { User, api, notify, warn } from "../../../packages/shared";
import { t } from "../../../packages/i18n";
import { Input } from "./common";
export function Account({ u, update }: { u: User; update: (x: User) => void }) {
  const [secret, set] = useState(""),
    [old, pw] = useState(""),
    [otp, code] = useState("");
  return (
    <section className="narrow panel stack">
      <h3>{u.email}</h3>
      {u.verified ? (
        <small>{t("تأیید شده", "Verified")}</small>
      ) : (
        <button
          onClick={() =>
            api("verifyMail")
              .then(() => notify(t("ایمیل را بررسی کنید", "Check email")))
              .catch(warn)
          }
        >
          {t("تأیید ایمیل", "Verify email")}
        </button>
      )}
      <button
        onClick={() =>
          api("revoke")
            .then(() => notify(t("نشست‌ها لغو شد", "Sessions revoked")))
            .catch(warn)
        }
      >
        {t("خروج از سایر دستگاه‌ها", "Sign out other devices")}
      </button>
      <h3>{t("ورود دومرحله‌ای", "Two-factor sign in")}</h3>
      <Input
        name={t("رمز حساب", "Account password")}
        type="password"
        value={old}
        on={pw}
      />
      {secret && (
        <>
          <QRCodeSVG
            marginSize={3}
            size={160}
            style={{ width: 160, height: 160 }}
            value={
              "otpauth://totp/JQuiz:" +
              encodeURIComponent(u.email) +
              "?secret=" +
              secret +
              "&issuer=JQuiz"
            }
          />
          <code dir="ltr">{secret}</code>
        </>
      )}
      {secret || u.hasOtp ? (
        <>
          <Input
            name={t("کد برنامه رمزساز", "Authenticator code")}
            value={otp}
            on={code}
          />
          <button
            onClick={() =>
              api<User>("otpToggle", { old, otp })
                .then((x) => {
                  update(x);
                  set("");
                  pw("");
                  code("");
                })
                .catch(warn)
            }
          >
            {u.hasOtp ? t("غیرفعال‌سازی", "Disable") : t("فعال‌سازی", "Enable")}
          </button>
        </>
      ) : (
        <button
          onClick={() => api<string>("otpStart", { old }).then(set).catch(warn)}
        >
          {t("تنظیم رمزساز", "Set up authenticator")}
        </button>
      )}
      <button
        onClick={() => {
          if (
            confirm(
              t(
                "ابتدا آزمون‌های خود را حذف کنید. حساب حذف شود؟",
                "Delete your exams first. Delete account?",
              ),
            )
          )
            api("removeAccount", { old })
              .then(() => location.assign("/"))
              .catch(warn);
        }}
      >
        {t("حذف حساب", "Delete account")}
      </button>
    </section>
  );
}
export function Recovery({ mode, back }: { mode: string; back: () => void }) {
  const [value, set] = useState("");
  return (
    <section className="panel stack narrow">
      {mode !== "verify" && (
        <Input
          name={
            mode === "recover"
              ? t("ایمیل", "Email")
              : t("رمز جدید، حداقل ۱۰ نویسه", "New password (10+ characters)")
          }
          value={value}
          on={set}
          type={mode === "recover" ? "email" : "password"}
        />
      )}
      <button
        onClick={() =>
          api(mode, {
            code: location.hash.split("=")[1],
            email: value,
            password: value,
          })
            .then(() => {
              history.replaceState(null, "", "/");
              notify(
                mode === "recover"
                  ? t(
                      "اگر حساب موجود باشد، ایمیل را بررسی کنید.",
                      "Check email if registered.",
                    )
                  : t("انجام شد", "Done"),
              );
              back();
            })
            .catch(warn)
        }
      >
        {mode === "verify"
          ? t("تأیید ایمیل", "Verify email")
          : t("بازیابی رمز", "Reset password")}
      </button>
    </section>
  );
}
