# Report review checklist (phase agent)

- [ ] `npm run qa -- report --check` passes.
- [ ] Executive summary: 3 to 6 sentences, starts with the verdict (ready / not ready / ready with risks),
      every number matches `report-data.json`.
- [ ] Risk assessment names each product bug and untested or failing AC, with its impact, highest first.
- [ ] Next steps are concrete actions with an owner type (dev, QA, product), not generic advice.
- [ ] No invented facts: everything is traceable to the data file or the execute summary.
- [ ] `summary.html` opens, shows the narrative, and its links to `playwright-report/index.html` work.
