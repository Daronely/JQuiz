# JQuiz

**Your Exam, Your Rules.** [سامانه آزمون آنلاین](https://quiz.jx3.ir)

[راهنمای ساخت سریع و دستی آزمون](docs/teacher-fa.md)

«کپی پرامپت» را بزنید و به همراه متن درس به هوش مصنوعی بدهید. پاسخ را در «ساخت سریع» بچسبانید، کلیدها را بررسی کنید و «انتشار و دریافت لینک» را بزنید. انتشار به حساب معلم نیاز دارد.

برای طراحی از ابتدا «ساخت دستی» را انتخاب کنید. گزینه‌های هر سؤال و پاسخ درست را وارد کنید. در تنظیمات، زمان و نحوهٔ انتشار کارنامه را مشخص کنید. پس از انتشار، لینک یا کد QR را به دانش‌آموز بدهید. برای آزمون خصوصی از دعوت‌نامهٔ یک‌بارمصرف استفاده کنید. در صفحهٔ «لینک و نتایج» می‌توانید پاسخ‌ها را بررسی و نمره را اصلاح کنید.

دانش‌آموز باید لینک را در مرورگر عادی باز کند و برای بازگشت از همان دستگاه و مرورگر استفاده کند. در صورت قطع ارتباط، زبانه را نبندید. زمان آزمون در حالت آفلاین هم می‌گذرد.

## Shared-host edition

This release supports bilingual RTL/LTR exam authoring and delivery. It is intended for pilots. Review [limitations](TASKS.md) and [security](SECURITY.md) before collecting student data or running a consequential exam.

The selected host disables its Node selector and PostgreSQL service. The UI uses Next.js static export, React, strict TypeScript and Tailwind. A PHP 8.3 API and SQLite implement the server functions. This edition uses periodic refresh for teacher monitoring. No Node process runs on the shared host.

## Run locally

Install Docker with Compose. Build the client first with `pnpm install --frozen-lockfile && pnpm build`. Run `docker compose up --build -d` and visit http://localhost:3000. Use the exact hostname and port for local cookies. Set PUBLIC_URL and terminate HTTPS at a reverse proxy for remote use. The proxy must preserve the Host header. Data lives in the data volume. Keep that volume on a local disk.

For development use Node 24, pnpm 10.33.0 and PHP 8.3 with PDO SQLite, fileinfo and Argon2id.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm check
pnpm test
JQUIZ_DATA="$PWD/.local-data" php -S 127.0.0.1:3000 -t apps/web/out apps/hosting/router.php
# In another terminal
pnpm exec playwright install chromium
pnpm e2e
```

[Deployment and backup](docs/operations.md) · [API](docs/api.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

The JQuiz campus, day and night illustrations and owl mark are original assets for this release. The interface takes its palette from [Daronely](https://jx3.ir/).
