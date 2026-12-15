import { test, expect } from '../../../fixtures/index.ts';
import { testUser, tokenShape } from '../../../api/users.ts';
import { expectShape } from '../../../api/schemas.ts';

const SKIP_REASON = 'TEST_USER_EMAIL and TEST_USER_PASSWORD not set';
const WRONG_PASSWORD = 'Wrong-Pass-1234';

/** Returns a copy of the password with its last character changed to a different character. */
function alterLastCharacter(password: string): string {
  const last = password.slice(-1);
  const replacement = last === 'x' ? 'y' : 'x';
  return password.slice(0, -1) + replacement;
}

test('login with valid credentials returns a bearer token', { tag: ['@TC-020', '@P1'] }, async ({ apiClient, users }) => {
  const user = testUser();
  test.skip(user === null, SKIP_REASON);
  if (!user) return;

  const body = await apiClient.json<{ access_token: string; token_type?: string }>(
    await users.login(user.email, user.password),
    200,
  );

  expectShape(body, tokenShape, 'login response');
  expect(body.access_token.length, 'access_token must be non-empty').toBeGreaterThan(0);
  expect(body.token_type).toBe('bearer');
});

test('repeated valid login returns a non-empty token each time', { tag: ['@TC-021', '@P2'] }, async ({ apiClient, users }) => {
  const user = testUser();
  test.skip(user === null, SKIP_REASON);
  if (!user) return;

  const first = await apiClient.json<{ access_token: string }>(await users.login(user.email, user.password), 200);
  const second = await apiClient.json<{ access_token: string }>(await users.login(user.email, user.password), 200);

  for (const body of [first, second]) {
    expectShape(body, tokenShape, 'login response');
    expect(body.access_token.length, 'access_token must be non-empty').toBeGreaterThan(0);
    expect(body).not.toHaveProperty('error');
  }
});

test('login with a wrong password returns 401 without a token', { tag: ['@TC-022', '@P1'] }, async ({ apiClient, users }) => {
  const user = testUser();
  test.skip(user === null, SKIP_REASON);
  if (!user) return;

  const body = await apiClient.json<Record<string, unknown>>(await users.login(user.email, WRONG_PASSWORD), 401);

  expect(body).not.toHaveProperty('access_token');
  const message = body.message ?? body.error;
  expect(typeof message === 'string' && message.length > 0, 'error body must carry a non-empty message or error').toBe(true);
});

test('login with the password altered by one character returns 401', { tag: ['@TC-023', '@P2'] }, async ({ apiClient, users }) => {
  const user = testUser();
  test.skip(user === null, SKIP_REASON);
  if (!user) return;

  const altered = alterLastCharacter(user.password);
  expect(altered).not.toBe(user.password);

  const body = await apiClient.json<Record<string, unknown>>(await users.login(user.email, altered), 401);

  expect(body).not.toHaveProperty('access_token');
  const message = body.message ?? body.error;
  expect(typeof message === 'string' && message.length > 0, 'error body must carry a non-empty message or error').toBe(true);
});
