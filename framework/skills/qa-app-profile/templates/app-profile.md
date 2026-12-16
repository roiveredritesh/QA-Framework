---
app: {{APP}}
base_url: {{BASE_URL}}
stack: unknown
legacy: unknown
test_id_attribute: none
updated: {{DATE}}
---
# App profile: {{APP}}

<!-- One file per app under test, kept across runs (apps/<app>.md). Planners, test writers and chunk
     runners read it; every run adds what it learned with `npm run qa -- profile note`.
     Facts only: what you saw on the real app, with the run id. Never a password, token or personal data;
     name credentials by their .env variable. stack: e.g. ASP.NET WebForms, JSF, Struts, Angular.
     legacy: yes when the app uses framesets, postbacks, table layouts or has no test ids.
     test_id_attribute: the attribute the app uses for test ids (data-test, data-testid, id) or none. -->

## Frames and windows

<!-- Framesets, iframes and popups the tests must go through, with a stable way to reach each.
     Example: - Main content is in `<frame name="main">`: `page.frameLocator('frame[name="main"]')`. -->

## Login flow

<!-- Steps to sign in, the .env variable names used, what proves you are in, session timeout.
     Example: 1. /login.aspx 2. User name, Password (TEST_USER_EMAIL, TEST_USER_PASSWORD) 3. "Sign in" -> "Welcome" heading. -->

## Stable selectors

<!-- Locators checked against the real page. Prefer getByRole / getByLabel / getByText. XPath or CSS only
     when nothing else works, with the reason. Verified: the run id that last saw it work. -->

| Page | Element | Locator | Why this one | Verified |
|---|---|---|---|---|

## Waits and loading

<!-- What to wait for instead of sleeping: full-page postbacks, partial updates (UpdatePanel), spinners,
     "Please wait" overlays, slow reports. Example: after "Search", wait for the results grid heading. -->

## Known quirks

<!-- Anything that surprised a test or a person: alerts/confirm dialogs, popups, IE-only pages, odd
     validation, data that resets nightly, flaky areas. -->

## Not testable here

<!-- Parts Playwright cannot drive (IE mode, ActiveX, Java applets, native file dialogs), with what to do instead. -->

## Change log

- {{DATE}}: profile created
