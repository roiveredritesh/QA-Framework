---
name: qa-app-profile
description: App profiles and legacy apps - how to read and update apps/<app>.md (frames, login flow, stable selectors, waits, quirks), and how to find locators and waits on old web apps (framesets, postbacks, no test ids). Loaded by the coordinator, the phase agents and the workers that touch the app.
user-invocable: false
---

# App profiles and legacy apps

An **app profile** is one markdown file per app under test, `apps/<app>.md`. It is not part of a run: it
outlives runs and is committed, so what one run learned about an app (its frames, how to log in, which
locators hold, what to wait for) is there for the next run. The template is `templates/app-profile.md`
in this skill's folder; the CLI fills it in.

| Command | What it does |
|---|---|
| `npm run qa -- init ... --app <app>` | Creates the run and links it to `apps/<app>.md`, creating the profile if it is new. |
| `npm run qa -- profile init --app <app> [--base-url URL]` | Creates the profile (no-op if it exists) and links the open run to it. |
| `npm run qa -- profile` | Path and check of the run's profile. `profile check` exits 1 on errors. |
| `npm run qa -- profile note "<section>" "<text>"` | Appends a dated line to a section. A line starting with `\|` is added as a table row. |

`<app>` is a short lower-case name, like `back-office` or `toolshop`. The run's `handoff.md` shows the
profile path.

## Who reads it, who writes it

| Who | Reads | Writes (with `profile note`, never by rewriting the file) |
|---|---|---|
| Coordinator, intake | Whole file, if it exists: tell the user at gate 0 that it was found. | Creates it (`--app`). Fills `base_url`, and `stack`/`legacy` if the user says. Login flow from what the user tells you (.env variable names only). |
| Planner and case drafters | Login flow, Known quirks, Not testable here. | Planner: what exploration found (Frames, Known quirks). |
| Explorer | Whole file before exploring, so it does not rediscover known things. | Nothing: it writes its exploration file; the planner copies facts over. |
| Generator and test writers | Frames, Stable selectors, Waits, Login flow. | Generator, after review: every locator a writer verified on the real page (Stable selectors row with the run id), new frames and waits. |
| Executor and chunk runners | Waits, Known quirks (to tell a flaky wait from a bug). | Executor: environment quirks seen in the run (timeouts, nightly resets, session expiry). |

Only phase agents (or the coordinator in flat mode) write notes. Workers report facts in their own file,
and the phase agent decides what goes into the profile. Write facts you saw, with the run id; no guesses,
no secrets, no personal data. If a fact in the profile turns out wrong, add a line saying so and why
(the change log keeps the history).

## Locators on legacy apps

Old apps (ASP.NET WebForms, JSF, Struts, early jQuery) often have no test ids, table layouts instead of
labels, framesets, and generated ids. Pick locators in this order and say why you left the order:

1. **Test id** if the app has any (`test_id_attribute` in the profile sets Playwright's attribute).
2. **Role and accessible name**: `getByRole('button', { name: 'Go' })`, `getByRole('link', { name: 'Orders' })`.
   Old submit buttons are `<input type="submit" value="Go">`; their name is the value.
3. **Label**: `getByLabel('Order number')` when a `<label for>` or `aria-label` exists.
4. **Visible text** for read-only content: `getByText('Status: Shipped')`, or a cell via `getByRole('row', { name: /1001/ })`.
5. **CSS on a stable attribute** when the control has no label: `locator('input[name="ctl00$Main$txtOrder"]')`.
   `name` attributes in WebForms are stable between builds; generated ids (`ctl00_...`, `j_id...`, long
   numbers) are not stable unless the profile says so. Add a one-line comment with the reason.
6. **XPath only as a last resort**, for a control you can only reach through the text next to it, e.g.
   `locator('xpath=//td[normalize-space()="Order No:"]/following-sibling::td//input')`. Comment why, and
   record it in the profile's Stable selectors with the reason. The review flags any XPath without one.

**Frames.** Framesets and iframes need `page.frameLocator('frame[name="main"]')` (or `iframe[title=...]`,
`iframe[src*=...]`), then locators inside it. Put the frame locator in the page object, not the spec. A
locator that times out on a page with frames is usually missing its frame.

**Waits.** Never `waitForTimeout` or a sleep. Wait for the thing the user would see:

- Full-page postback (the form submits and the page reloads): click, then assert on the new content
  with a web-first assertion (`await expect(frame.getByText('Status: Shipped')).toBeVisible()`).
  Playwright waits for the navigation the click starts.
- Partial postback (UpdatePanel, AJAX grid): wait for the request with `page.waitForResponse(...)` started
  before the click, or for the busy indicator to go (`await expect(spinner).toBeHidden()`), then assert.
- Slow reports: raise the timeout of that one assertion (`{ timeout: 30_000 }`) and note why.
- Alerts and confirms: handle them with `page.once('dialog', ...)` before the click that opens them.

**Not testable with Playwright.** IE-mode-only pages, ActiveX, Java applets, Silverlight, native OS dialogs.
Record them under "Not testable here" and tell the user at the plan gate; do not write tests that fake them.

## Seeing the real page (any tool, no MCP needed)

`npm run qa -- snapshot <name> <step>...` opens the page headless and read-only, and writes every frame,
every form control with a ranked suggested locator (marking ones with no label, name or stable id), the
test ids and the ARIA tree. Targets are a test id, or `label:<text>`, `role:<role>:<name>`, `text:<text>`,
`css:<selector>`; prefix `in:<frame css>|` to act inside a frame. Example:

```bash
npm run qa -- snapshot lookup goto:/legacy/ 'fill:in:frame[name="main"]|css:input[name="ctl00$Main$txtOrder"]=1001' 'click:in:frame[name="main"]|role:button:Go' snap:after-go
```

Never use it to submit payments, delete data, change accounts, or anything the intake marks off-limits.
