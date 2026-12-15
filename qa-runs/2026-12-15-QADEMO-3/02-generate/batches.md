# Writer batches

Written by `qa batches`. One `qa-worker-test-writer` per batch.

| Batch | Area | Type | Cases |
|---|---|---|---|
| batch-01 | Login, UI | UI | TC-001 Valid credentials log the user in; TC-002 Logged-in state survives a page reload; TC-003 Wrong password shows an error and does not log in; TC-004 Empty password is rejected on the login form |
| batch-02 | Login, API | API | TC-020 POST /users/login with valid credentials returns a token; TC-021 Repeated valid login returns a non-empty token each time (edge); TC-022 POST /users/login with a wrong password returns 401 without a token; TC-023 Login with the valid password altered by one character returns 401 (boundary) |
| batch-03 | Account page and current user | UI | TC-040 Logged-in user sees their own name on the account page; TC-043 Account page is not shown to a logged-out visitor |
| batch-04 | Account page and current user | API | TC-041 GET /users/me with a valid token returns the logged-in user; TC-042 GET /users/me without a token is rejected |
