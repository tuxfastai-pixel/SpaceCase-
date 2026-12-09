# Platform navigation and usability audit


## Platform navigation and usability consistency pass — 9 December 2026

User requests applying earlier navigation, role-appropriate links, communication icons, search highlighting and simple guided-step fixes across the platform. Source inventory covers the page entrypoints and shared layout/components; this is not a fresh signed-in walkthrough of every role. Global Home remains in the root layout and role-specific action authority remains server-side.

Fixed: teacher-tool and day-overview returns now use explicit /teacher with the selected class preserved; roster teacher returns also preserve Teacher intent. Public billing/messaging help, pilot and founder header no longer assume school-administrator authority. Pilot Teacher goes directly to /teacher. Teacher loading/setup/error panels no longer show family-only onboarding. Class-administration denials describe the current account rather than claiming its prior authority was revoked. Added shared scroll padding so sticky Home does not obscure anchor/focus targets. Notice wizard transitions, saved notice selection and private conversation selection focus the relevant content without polling focus theft. Reopening the same notice still moves to its details. Staff copy the parent-only notice link rather than navigate into an unauthorised parent screen, with nearby clipboard success/failure feedback; this does not send the link. Restarting an activity offer returns focus to its heading and singular/plural learner wording is corrected. Draft replies and school-name/details changes warn before leaving; existing notice/assessment unsaved/unknown-operation protections remain. Failed unread checks now announce unavailable instead of perpetual checking.

Checked/retained: dedicated Notices & messages mark and positive-unread bell on Principal/admin/assigned-teacher/family homes and Finance-specific conversations; shared notice administration shortcut remains canonical-scope gated. Existing search match highlighting and submitted-result focus are used by teacher class search, assessment learner lookup, activity-offer learner search, charge-link learner lookup, finance audit filters and founder school search. Checkbox layout, mobile table containers, 44px navigation targets, date entry and upload guidance already exist; no broad restyling or new search feature is implied.

Outstanding boundaries: signed-in role/phone/keyboard validation remains pending. Parent notice delivery requires real authorised class enrolment plus a confirmed school-family connection; no rows were seeded by this pass. Principal-only school-profile/logo/workspace editing is a separate cross-service governance item: the current branch still exposes administrator setup editors, so this pass does not falsely claim a UI-hidden control secures those writes. Automatic WhatsApp/push/email, payments, OCR/AI, retention and larger-audience work remain under their existing register entries. No role, identity, class, finance record, API permission, schema, external message or Production changes.

## Acceptance by role

| Surface | Source correction/check | Live check still needed |
| --- | --- | --- |
| Teacher class tools | Explicit Teacher returns retain class; no family-only error guidance | Attendance, assessments, homework, planner, observations, reports and roster return correctly |
| Principal / school administrator | Shared Home; selected-school notice shortcut; clearer account denial; unsaved-name/details warnings | Switch schools/accounts, leave an edited form and cancel navigation |
| Finance | Existing specific conversation icon/bell, highlighted audit/learner results; restart offers focuses form | Keyboard/phone offer flow, selected recipients and read-only Finance role |
| Notices | Canonical scope controls admin link; next/back/details focus; parent link is copied with local feedback | Teacher/admin views, same-notice reopen, clipboard denial, unsaved draft warning |
| Private replies | Selected conversation focused once; polling leaves typing focus; leaving warns for unsent/uncertain text | Select conversation, type reply, receive a poll, leave with Home and cancel |
| Parent | Existing family Home and inbox mark; current parent/billing boundaries retained | Bell/read state and private reply with authorised family account |
| Founder / public help | Assigned-workspace returns replace assumed administrator shortcut | Founder without school role, signed-out help navigation |
| Search | Existing SearchMatch and SearchResults preserved | Matching text visible and submitted results focused without interrupting live typing |
| Shared/mobile | Root Home and scroll padding; existing responsive containers/touch targets retained | 320px/phone, zoom, keyboard focus, no heading obscured by Home |

Conversation-switching within a page is not an automatic save of a composed reply; this pass only adds browser-leave protection. No messages are sent by opening Home or copying a link.


### Platform usability release evidence — 9 December 2026

Source bbc31f10da19e05775bd42d32620d2032c84c315 passed Validate 48313538242 / job 148336741475: 417 application tests +23 service tests, migrations/restricted-runtime/restore checks, typecheck/lint and both builds. Local typecheck/lint and seven focused navigation/sign-in/notice tests passed. The class-access recovery follow-up also removes stale class actions after an authority denial and replaces endless initial loading with a retry route. Protected development branch fast-forwarded from 4d56e8d5fecfad1b1d7b50be3b1ed63178412e3c. READY dpl_6P5hqGM4nyT3ih72CY9RATdeCX5f matches exact source/protected ref; stable isolated Finance test alias assigned/read back. PR #128 records the source change and per-role checklist. No role, identity, class, finance record, schema, canonical permission, message or Production operations occurred. School setup governance, private reply switching within one page and all signed-in/mobile acceptance remain explicitly open in the audit; this release is not a claim that every historical requested capability is complete. Existing WhatsApp and other delivery/AI/payment activation deferrals remain unchanged.
