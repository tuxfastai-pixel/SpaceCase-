# Shared Home navigation


## Shared Home navigation and notice administration shortcut — 9 December 2026

User asks why Teacher Notices shows School administration and requests Home throughout the platform. Source audit confirms an unconditional /admin shortcut in the shared staff notice header; it was navigation only and never granted administrator authority, but is misleading to teachers. Gate the shortcut on the currently selected notice directory school's schoolWide scope (the existing canonical Principal/administrator scope), hiding it during unknown scope and for class-only teachers. Preserve selected school in its target. Existing APIs continue current role checks.

Add a shared, visible Home icon/label in the root layout, covering role homes, nested tools, notices, help and error/setup pages. A fixed internal path mapper keeps parent/family pages in /parent. Staff and shared pages, including /notices and access-denied pages, use /dashboard's existing current-authority resolver, so Home does not trap a changed session on an unauthorised workspace URL. Home is a real anchor, not browser Back, and uses no stored roles, arbitrary return URL or permission grant. Browser unload protections remain effective. Sticky compact navigation has keyboard focus styling, a 44px target, mobile sizing and print exclusion. No identity, data, schema, canonical role or message changes.

Local/CI checks and isolated release are recorded separately. Signed-in teacher/admin visibility, Home return and phone acceptance remain pending until live walkthrough. Production and WhatsApp remain unchanged.
