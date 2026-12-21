# Changelog

## 0.3.0

Adds an AI prompt for a complete exam from a lesson, validated settings and optional editing, direct publishing after authentication, and a link-only success page. Repeated create requests within the session reuse a recent receipt. Updates the interface with the JX3 day and night artwork, Daronely profiles, simpler settings and a mobile hand-in review.

## 0.2.0

Five-step builder, external AI question import with validation, interactive science demo, mobile layouts, recovery links, conditional follow-ups, server-side question timers, guard presets, form enhancements, analytics and fixes to navigation and concurrent edits. Migration 003 adds auxiliary tables without replacing existing exams.

## 0.1.0

Initial shared-host release with bilingual responsive exam delivery, versioned authoring, configurable monitoring, grading, analytics, a deployable static client with PHP API and automated tests. See TASKS.md for remaining work.

Students can move through already loaded questions during a disconnection when both skipping and revisiting are allowed. The client keeps syncing in the background. The first paint loads only the appropriate scene and hides teacher controls on direct exam links.
