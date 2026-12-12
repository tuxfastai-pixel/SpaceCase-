# Family photo save flow

Goal: allow parents to take or select a child photo without manually saving and reopening the editor.

Scope: current private family editor, photo-save ordering and guidance. No permission/schema/PEOS/school submission changes.

Acceptance: controls available while text is unsaved; prepared image uploads only after successful private detail save, with its new revision; editor stays open; save/validation failure stops photo request; owner and stale-revision boundaries remain; original children/photos survive additions. Phone camera, file selection and reload require user walkthrough after release.

Validation: local typecheck/lint and nine focused tests passed; full CI/deployment pending. Synthetic PostgreSQL regression extended for new child photo/revision behavior. No hosted private data accessed. See completion register and continuity for release evidence.
