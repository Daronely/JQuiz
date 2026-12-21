# Security

Report issues privately to the maintainer. Never post credentials or real participant data in an issue. Use a separate test account and synthetic data.

Session cookies are HTTP-only and same-site. Production cookies require HTTPS. Passwords use Argon2id. Reset links and invitations are random and only their digests are retained. The API validates the custom request header and browser origin. Frontend scripts use a generated content security policy. Treat external media hosts as data recipients. Validate hosting isolation and protect the private data directory, logs and backups.

Guard events are untrusted browser signals. Browsers can miss events and legitimate assistive tools can trigger them. No screenshot, external device, system shortcut or general cheating detection is guaranteed. Prefer human review. Guest names can be impersonated. Protect sensitive exams with private invitations and account requirements.

Uploads are limited to 500 KiB per answer and checked for type. Only the owning teacher may retrieve the data. There is no malware scanner. Treat downloaded answers as untrusted. Session storage can hold pending answers on a shared device. End the session and close tabs after use. Review result release settings before each publication. A released key can be shared with other students.
