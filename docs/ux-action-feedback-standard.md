# SpaceCase action feedback standard

Required for all new or changed user-facing workflows across Founder, Principal, Administrator, Teacher, Finance and Parent workspaces.

## Behaviour
- While submitting, show progress and prevent accidental duplicate submissions.
- Confirm success only after a successful server response. Distinguish saved, submitted, pending review, approved, published and activated.
- For creation, upload or submission, reveal the exact returned record by its canonical ID. If outside the visible area, navigate or scroll to it after rendering; focus a meaningful accessible heading or result container without stealing focus from ongoing input.
- Highlight the affected record with a visible outline and textual status, not colour alone. Include its reference where appropriate and explain the next action.
- If a result is on another page or filtered out, offer a direct authorised link or reveal it without losing unrelated user work.
- For updates, retain context and highlight the updated record. For deletion or withdrawal, confirm the resulting state and focus a sensible surviving control.
- On failure, preserve input, explain the problem and provide a retry path. Never show false success.
- Respect reduced-motion preferences; use instant scrolling when needed. Do not scroll on background refresh.
- Never expose records outside the current authorised school or role. Do not change approval, audit or permission semantics for UX convenience.

## Acceptance gates
For each changed mutation workflow verify successful response, exact record visibility, focus/keyboard access, clear status, failure handling, duplicate prevention, mobile layout and role/school isolation. Test actual signed-in behaviour as well as automated checks.

## Pilot audit backlog
| Area | Workflows to review |
|---|---|
| Founder | registration review, activation, requests |
| Principal / administrator | school setup, invitations, learner enrolment, class setup, notices |
| Teacher | attendance, corrections, learner work uploads |
| Finance | invoices, receipts, allocations, reconciliation, approval and rejection |
| Parent | onboarding, payment evidence, acknowledgements and replies |

Registration submission is the first implementation under this standard. Other workflows require individual inspection and verification; this document does not certify existing compliance.
