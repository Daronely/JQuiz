import { owl } from "./assets";
import { t } from "../../../packages/i18n";
export function Social() {
  return (
    <div dir="ltr" className="profiles">
      <a href="https://jx3.ir/" rel="noopener noreferrer" target="_blank">
        <img src={owl} width="30" height="24" alt="" />
        Daronely
      </a>
      <a
        href="https://github.com/Daronely"
        title="GitHub"
        aria-label="GitHub"
        target="_blank"
        rel="noopener noreferrer"
      >
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 .7a11.5 11.5 0 0 0-3.64 22.42c.58.1.79-.25.79-.56v-2.14c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.72.08-.7.08-.7 1.16.08 1.76 1.19 1.76 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.12-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.64 1.59.24 2.76.12 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.42.36.78 1.06.78 2.14v3.14c0 .31.21.67.79.56A11.5 11.5 0 0 0 12 .7Z" />
        </svg>
      </a>
      <a
        href="https://instagram.com/daronelydev"
        title={t("اینستاگرام", "Instagram")}
        aria-label="Instagram"
        target="_blank"
        rel="noopener noreferrer"
      >
        <svg
          viewBox="0 0 24 24"
          stroke="currentColor"
          fill="none"
          strokeWidth="2"
        >
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4.3" />
          <circle cx="17.5" cy="6.7" r=".4" />
        </svg>
      </a>
      <a
        href="https://t.me/daronelydev"
        aria-label="Telegram"
        title={t("تلگرام", "Telegram")}
        target="_blank"
        rel="noopener noreferrer"
      >
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M2 10.7 20.7 3c1.2-.5 1.8.2 1.6 1.6l-3.1 15.1c-.2 1.3-1 1.6-2 1l-5.7-4.1-2.8 2.8-.5-5.6 10-9-12.1 7.9L2 11.5q-1-.3 0-.8" />
        </svg>
      </a>
    </div>
  );
}
