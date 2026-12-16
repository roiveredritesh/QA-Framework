---
flow: <flow>
start_url: <url>
written_by: qa-worker-explorer
self_reported_model: <your model id, or unknown>
---
# Exploration: <flow>

## Pages visited

| # | URL | Purpose |
|---|---|---|

## Key elements and suggested locators

<!-- Prefer getByRole / getByLabel / getByPlaceholder / getByTestId (data-test attributes). -->

| Page | Element | Suggested locator | Notes |
|---|---|---|---|
| Home | Search box | `page.getByTestId('search-query')` | |

## Frames and windows

<!-- Every frame/iframe/popup on the flow and how to reach it: page.frameLocator('frame[name="main"]'). "None" if none. -->

## Observed behavior

- <what happens on each step: navigation, messages, validation, loading states>

## Open questions

- <what you could not find out from the page; the planner turns these into plan questions>

## Surprises and possible bugs

- <anything that looked wrong or inconsistent>
