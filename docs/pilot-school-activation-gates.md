# Pilot school activation gates

Source baseline: SpaceCase 741dae55fe2da2e9136b352ffea65a016e1fccb7; PEOS e6ea291357649301d6bc6e51e17c063600c5c97c. Registration is intake only. This document proposes requirements, not implemented authority.

1. Independently verify school identity and investigate duplicate name/EMIS candidates. Keep evidence references in an approved restricted process; do not collect identity documents in the current intake form.
2. Verify nominated principal identity and school mandate independently of the applicant. Require nominee acceptance and verified account binding. No email match alone grants authority.
3. Require current founder authority, step-up authentication, independent reviewer, revision check and recorded evidence before provisioning. Deny self review and revoked roles.
4. PEOS owns canonical school and role creation. Inspect existing provisioning contracts before adding writes. Require transactional idempotency, duplicate prevention, audit and recovery; do not create a second authority store in SpaceCase.
5. Separate applicant-visible review progress from actual school activation. Never display active before canonical provisioning and principal acceptance are confirmed.
6. Synthetic acceptance: duplicate school, concurrent approval, stale revision, wrong nominee, revoked founder, self review, failed transaction, cross-school isolation, retry, recovery and correct landing workspace.
7. Pilot coordinator may use an existing independently verified provisioning procedure only if its authority and audit controls are confirmed. No direct database shortcut or production migration under this design.

Release requires backend-first integration tests, signed-in synthetic walkthrough, rollback and explicit production release approval. Until then registration remains intake-only.
