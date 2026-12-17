# Isolated school activation rehearsal

The registration request is not a school. Use two different verified test accounts. The applicant must have nominated themselves as Principal. No new account, email, invitation, payment, or learner record is created.

1. In the dedicated preview, sign in as the applicant. Under **Your registration requests**, open the Under review request and choose **Confirm my Principal sign-in**. The API matches the session to its verified email and canonical applicant identity. School access should still be absent.
2. Sign in as a different test Founder. Open the same registration. Check that the sign-in is confirmed and that possible duplicates are absent. After independently checking synthetic authority, enter a dummy proof reference such as `TEST-ABC123`, mark verified, and confirm **Activate test school**.
3. Sign in again as the applicant. The request should show **Activated**. **Open Principal workspace** should select that school. Verify that an unrelated existing account does not gain access.
4. Stop on unexpected state. Do not re-submit an ambiguous action until checking the queue and audit. Leave previous pilot schools, production and email delivery untouched.

This paired change requires the PEOS migration and a dedicated, disposable PEOS rehearsal database. Do not point the rehearsal at the existing Finance or learning preview, and do not merge or promote it on the strength of a green build. Production activation, administrator-nominated Principals, verified evidence collection and a real-school launch are outside this rehearsal.
