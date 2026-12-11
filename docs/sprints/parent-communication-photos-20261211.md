# Optional parent communication photos (MSG-04)

Goal: allow parents to identify themselves visually in authorised school conversations.

Scope: owner-only optional adult thumbnail plus consent, replace/remove/revision handling, private staff avatar reads bound to current confirmed school contacts and conversations. PEOS retains identity/relationship ownership; private child photos remain separate. No external sends, public directory, parent-to-parent visibility, face recognition or staff uploads for parents.

Sharing: explicit school-contacts-v1 acknowledgement on every upload/replacement. Current authorised schools only at read time. Future confirmed school connections can see the shared photo; removal blocks subsequent reads. Previously viewed copies and normal backups cannot be recalled. Bounded metadata-stripped thumbnails and audit without image contents.

Acceptance: owner upload/replace/remove; no mutation by other accounts; no arbitrary person/owner query; stale revisions cannot restore a removed photo; wrong/revoked school/contact/class and withdrawn thread cannot retrieve bytes; Finance requires Finance plus current school contact authority; initials fallback; no cache/public assets; real phone capture and signed-in flow recorded separately.

Local typecheck/lint and HTTP/authority tests passed. Full database regression/CI plus isolated additive migration and Preview release tracked in completion register. Production remains unchanged.
