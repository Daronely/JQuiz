# Delivery plan

1. Confirm infrastructure and design users, immutable versions, attempts, events and audit tables.
2. Implement account, teacher authoring, publishing and invitation flows.
3. Enforce student access, deadlines, saves and submission on server.
4. Integrate configurable Guard signals, monitoring and interventions.
5. Grade, release results and export reports.
6. Verify build, mobile layouts, permissions, production and recovery. Record gaps.

## Implemented for the shared host

- [x] Architecture decision, SQL migrations, password hashing, role checks and session rotation.
- [x] Teacher dashboard, editable drafts, version publishing, reusable questions, participant fields, QR sharing, private invitations and schedules.
- [x] Guest attempts, server deadlines, revision checks, offline retry, review and submission.
- [x] Independent browser Guard module, thresholds, audit trail, polling monitor, interventions and student messages.
- [x] Auto and manual grading, release controls, core statistics, JSON, CSV, XLSX and printable reports.
- [x] Persian and English UI, responsive layouts, themes, automated tests and hosting package.

## Additional shared-host work

- [x] Five-stage RTL and LTR builder, step validation, live preview, focused question editor, AI prompt and strict response parser, append, replace and one-step undo.
- [x] Fix forward-only required answers, stale teacher writes, concurrent grading, retry receipts, question masking, Persian digits, and answer keys after option shuffling.
- [x] Interactive matching and ordering, basic bold and math formatting, per-question deadlines and conditional follow-ups. Added radio and checkbox fields, defaults, presets, late-entry windows and automatic retention.
- [x] Guard presets, heartbeat session signals, teacher-issued single-use recovery links and separate feedback and explanation visibility.
- [x] Version-aware score and question distributions, grade history, complete event export, sort filters, administration settings, OpenAPI command schema and Persian guide.

## Remaining work and known limits

- [ ] The chosen cPanel host cannot run the specified PostgreSQL and Node services. This edition uses PHP, SQLite, private database uploads and polling. It does not include the separate NestJS/Prisma, Redis, BullMQ, S3, shadcn or WebSocket stack. Question data is versioned JSON. The HTTP API is command based.
- [ ] General branching graphs, arbitrary rich-text editing, custom validation expressions, per-student policies, a persistent notification inbox, full browser-assisted fullscreen enforcement and more detailed event durations remain open. Print to PDF uses the browser. The preview does not run live timers or Guard.
- [ ] Unverified guest identities cannot guarantee one attempt per person. Pending saves rely on the same tab. Browser signals do not prove cheating. Release applies across versions of a single exam.
- [ ] Administrator provisioning and mail delivery depend on the operator. Independent security and WCAG audits, high-concurrency capacity tests, production recovery drills and automated promotion of builds to cPanel remain open.

## Simpler creation and exam delivery

- [x] Start with a copyable, complete exam prompt and accept a lesson-based AI response before account creation.
- [x] Validate configuration, optional form, Guard and answer keys, publish once and return the link.
- [x] Simplify the manual editor, theme, signup, learner navigation and results. Link verified developer profiles.
- [x] Test real clipboard input, existing workflows, failed imports, publishing, reconnects and phone layouts.

## Exam usability follow-up

- [x] Reproduce the student receipt and verify the submitted name in both roles.
- [x] Keep question import open by default, preserve work when moving between steps and put ordering with exam settings.
- [x] Add a preset for all Guard signals with immediate warnings and clear explanations.
- [x] Differentiate question controls, simplify keys and test every visible type.
- [x] Apply original JQuiz artwork and verify the hosted release.
