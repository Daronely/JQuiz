# Changelog

## Unreleased

- Serve a separate compatible build on iOS 15 and older browsers. Preserve invitation and recovery links if the main client has to switch during startup.
- Give assets new URLs once per build and cache them between updates. Improve answer visibility on short screens and remove old Guard listeners on navigation.

- Publish a list of questions with an editable default title. Retry initial draft creation with a request ID.
- Let students clear a choice and revisit unanswered or flagged questions from the submission dialog when navigation allows it. Show points and teacher feedback for each released answer.
- Reconcile interrupted saves and isolate incomplete numbers. Accept equivalent Persian, Arabic and Latin digits in short answers and blanks.
- Apply participant filters to exports and statistics. Identify the first missing or out-of-range grade before saving.

## 0.4.0

New quizzes open directly on the AI prompt, retain the response across steps and keep shuffling in exam settings. Both import paths accept eleven question types. The editor supports ordered lists, matched rows and inline blanks. The server stores each attempt's layout and grades against its own key. File uploads finish before hand-in. An optional Guard preset warns on all 15 signals. Receipts show the student's submitted name separately from the exam title. Original owl illustrations replace the previous background and mascot.

## 0.3.0

Adds an AI prompt for a complete exam from a lesson, validated settings and optional editing, direct publishing after authentication, and a link-only success page. Repeated create requests within the session reuse a recent receipt. Updates the interface with the JX3 day and night artwork, Daronely profiles, simpler settings and a mobile hand-in review.

## 0.2.0

Five-step builder, external AI question import with validation, interactive science demo, mobile layouts, recovery links, conditional follow-ups, server-side question timers, guard presets, form enhancements, analytics and fixes to navigation and concurrent edits. Migration 003 adds auxiliary tables without replacing existing exams.

## 0.1.0

Initial shared-host release with bilingual responsive exam delivery, versioned authoring, configurable monitoring, grading, analytics, a deployable static client with PHP API and automated tests. See TASKS.md for remaining work.

Students can move through already loaded questions during a disconnection when both skipping and revisiting are allowed. The client keeps syncing in the background. The first paint loads only the appropriate scene and hides teacher controls on direct exam links.
