# Organised messaging workspace

Goal: replace stacked messaging sections with a calm category-based workspace for parents and school staff.

Scope: labelled Notice board / Group chats / Private chats tabs, circular profile/photo edit affordance, compact group and notice topic rows, separate announcement preview and private reply, accurate category unread projections.

Acceptance: keyboard tabs support arrows/Home/End and focus; phone tabs retain text labels; avatar can be edited by touch or keyboard; switching categories preserves drafts; hidden panels do not mark conversations read; announcement viewing does not clear private reply unread state; direct notice/activity links remain usable.

Security: preserve existing server authority, automatic class roster/leave/photo choices, message retry IDs and read visibility. No schema, new dependency, message send, membership seeding, Production or WhatsApp change.

Verification: local typecheck/lint passed; PostgreSQL unread regression extended. Full CI/release evidence will be recorded in continuity/register. Signed-in teacher/admin/parent, keyboard, photo picker, draft switching and phone acceptance pending.
