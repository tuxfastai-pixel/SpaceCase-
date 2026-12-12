# Single-school context

Goal: remove redundant school selection for accounts with one authorised school.

Scope: notices, principal, finance, support and operations directory selectors. Existing administration, teacher and parent school context reviewed. Preserve multi-school switching, notice draft discard checks, finance state resets, server authorization, zero-school states and learner/account selectors. No API, schema, default identity, role or shared relationship change.

Acceptance: exactly one authorised school displays its name without a dropdown; multiple schools retain current options/handlers; zero schools do not fabricate a school. Local typecheck/lint and full existing CI required. Live single/multiple-school and phone visual acceptance tracked separately. Production/WhatsApp unchanged.
