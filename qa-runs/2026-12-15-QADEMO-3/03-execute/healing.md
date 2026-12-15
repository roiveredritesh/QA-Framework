# Test fixes after the first run (rework requested by Ritesh, 2026-12-15 06:46 UTC: "Fix test mistakes, rerun first")

Healing is disabled in config, so these were made as a rework after the report gate, not during execute.
No assertion's intent changed.

| Case | Change | File |
|---|---|---|
| TC-040 | `AccountPage.userName` points at the user menu button (`nav-menu`), where Toolshop shows the logged-in name. | tests/pages/AccountPage.ts |
| TC-003 | The generated wrong password is short enough to pass the form's length rule, so the credentials check is reached. | tests/specs/ui/qademo-3/login-ui.batch-01.spec.ts |
