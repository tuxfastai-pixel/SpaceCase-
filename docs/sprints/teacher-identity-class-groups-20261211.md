# Teacher identity and opt-in class groups

Goal: distinguish school administration from named teachers in private and shared conversations. User chose replies visible to everyone in new groups, with explicit parental opt-in.

Scope: owner-managed teacher presentation profile; authenticated sender snapshot; school logos; new class group domain with CREATE/JOIN/LEAVE/MESSAGE/READ/CLOSE, current PEOS-backed class/contact authority, per-group optional photo consent, unread aggregation and explicit retry state. Existing private threads remain separate.

No canonical identity changes, invented staff names, automatic group membership, reuse of child photos, parent phone/email directory or external WhatsApp activation. Teacher display name is self-managed presentation; role is server-derived. Dual-role school-wide staff use institutional identity. Parent group-photo consent is separate from staff-only contact photo sharing. Leaving removes future photo visibility but does not erase existing message/name history.

Acceptance: teacher upload and personal sender identity; administration logos; wrong-class/revoked viewer denial; opt-in before reading/posting; versioned membership and idempotent request retries; shared photo choice; leave/close/history boundaries; immutable message/audit permissions; unread/read persistence; desktop/phone and real signed-in walkthrough recorded separately from CI. Latest 100 messages/groups only in this pilot; older pagination remains open.

Local typecheck/lint pass. Full CI, guarded isolated additive migrations and exact-source Preview evidence recorded in completion register. No Production changes.
