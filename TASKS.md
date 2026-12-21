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

## Remaining work and known limits

- [ ] The separate NestJS/Prisma/PostgreSQL backend, normalized question resources, Redis, BullMQ, S3/MinIO, Socket.IO and shadcn components are outside this shared-host implementation. Exam versions store question, policy and form definitions as JSON. Uploaded content is private SQLite data.
- [ ] Full visual branching, per-question deadlines, rich text editor, interactive matching and ordering, per-question accommodations and granular late policy. Matching, ordering and blanks currently use exact text answers. Coding is manually graded. Preview shows keys.
- [ ] More form types, templates, validation rules and defaults. Unverified guest identities cannot guarantee one attempt per person. Navigation checks constrain answer edits but do not hide future prompts.
- [ ] Stronger concurrent session detection, cross-device recovery, durable offline queues, additional Guard actions, granular event duration, per-rule totals and complete report history. Monitoring uses polling. Fullscreen depends on browser support and is not compulsory.
- [ ] More statistics, version-aware aggregates, notification inbox, sort controls, granular result privacy, direct PDF generation, and per-student retention schedules. Reports use the latest 300 events per attempt. Publish settings affect result visibility for the whole exam.
- [ ] Verify mail delivery and 2FA recovery, provision administrators, add platform-wide settings and external health monitoring. Some internal labels and validation errors still need translation.
- [ ] OpenAPI, REST resource routes, WebSocket documentation, additional fixtures, full automated deployment and restore drills. Complete load testing, independent security review and WCAG audit before high-stakes use.
