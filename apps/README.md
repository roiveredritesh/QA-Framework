# App profiles

One file per app under test, `apps/<app>.md`, kept across runs and committed. A profile records what runs
learned about the app: frames and how to reach them, the login flow (`.env` variable names only), locators
checked against the real page, what to wait for, quirks, and parts Playwright cannot drive.

- Create or link: `npm run qa -- init ... --app <app>` or `npm run qa -- profile init --app <app>`
- Add a fact: `npm run qa -- profile note "<section>" "<text>"`
- Check (sections, no secrets): `npm run qa -- profile check --app <app>`

Rules and legacy-app guidance: skill `qa-app-profile` (`.claude/skills/qa-app-profile/SKILL.md`).
