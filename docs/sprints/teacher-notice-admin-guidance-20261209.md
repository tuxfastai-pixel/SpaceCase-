# Teacher notice setup guidance


## Administrator-directed teacher notice guidance — 9 December 2026

User requests naming the school administrator as the contact when a teacher cannot create a class notice because recipients or class setup are missing. Screenshots confirm the old generic family-connections wording is still shown. Replace the known-empty audience message with an actionable administrator check for learner enrolment in the correct class, teacher assignment and confirmed parent/guardian links; ask the teacher to refresh afterwards. A failed/unknown recipient lookup is worded separately as a check failure, not proof of missing enrolment. Missing teacher-class assignment now has the heading Your class assignment needs to be completed and directs the teacher to the school administrator without requiring a second invitation.

Copy only: no new recipient, learner, family link, class assignment, API permission or message is created; empty/unknown audiences still cannot advance to publication. General notices continue to target confirmed parent/guardian inboxes, not student chats. Local/CI and isolated release evidence follows; current signed-in wording acceptance pending. Production and WhatsApp unchanged.


### Administrator-directed notice guidance release evidence

Source 0ec1a79433e89de5cb0101c1d3550a3353a9897f passed Validate 48345037792 / job 148449662620: 417 application +23 service tests, migration/runtime/restore checks, typecheck/lint and both builds. Local typecheck/lint passed. Protected development branch fast-forwarded from fbeaee11a1f78fe3ad0cb9de9ae7e3a03b762a36. READY dpl_5gh68dz9PGDiAgtuVna9kitBKeai matches exact source/protected ref; stable isolated Finance alias assigned/read back. PR #130 records the copy change. The empty audience wording uses this class/this school according to the selected scope and names the administrator as the contact for enrolment, assignment and confirmed parent links. No canonical records, permissions or messages changed. Fresh signed-in wording check pending; Production and WhatsApp unchanged.
