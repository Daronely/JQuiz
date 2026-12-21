# HTTP API v1

GET /api/v1.php?health checks the database. POST JSON to /api/v1.php with X-JQuiz set to 1, same origin and a session cookie. The op property selects the action. Success returns data and now (Unix seconds). Failures return error with a stable identifier and a non-2xx status. See packages/shared for client types and tests/api.spec.ts for complete working requests.

| Scope | Operations | Input |
| --- | --- | --- |
| Identity | signup, login, me, logout, recover, reset, account, otpStart, otpToggle, revoke | email, password, name, optional student, otp or one-time confirmation code |
| Teacher | list, draft, publish, duplicate, archive, close, rotate, invite, delete, release | id and draft on save, empty id creates a new exam |
| Guest | access, join | slug, invite, password, person array in field order |
| Attempt | pulse, save, submit, event, upload | slug and current revision, answers and cursor for saves, kind and client time for events |
| Review | report, file, broadcast, manage | exam id, attempt, action and relevant grades, minutes or message |
| Administrator | admin, block | target user id for block |

Answers use zero-based option indices serialized as strings. Multiple indices are comma-separated. A stale revision yields HTTP 409. Repeated submission returns the terminal state. The API checks ownership and the server deadline in the same transaction. The first field identifies guests. Use invitations and authenticated users for stronger admission controls. Events are advisory. Students poll at five-second intervals and teachers at six seconds.
