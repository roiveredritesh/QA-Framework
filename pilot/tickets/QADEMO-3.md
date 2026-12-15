# QADEMO-3 · Registered customer can log in and see their account

- **Type:** Story
- **Scope:** both
- **App:** https://practicesoftwaretesting.com · **API:** https://api.practicesoftwaretesting.com

## Acceptance criteria

- **AC1:** Valid credentials log the user in (UI) and `POST /users/login` returns a token (API).
- **AC2:** Invalid password shows an error (UI) and returns 401 (API).
- **AC3:** A logged-in user sees their name on the account page; `GET /users/me` with the token returns the same user.

## Notes

Use the public demo accounts listed on the Toolshop site. Never put real personal data in tests.
