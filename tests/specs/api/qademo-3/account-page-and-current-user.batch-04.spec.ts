import { test, expect } from '../../../fixtures/index.ts';
import { testUser, tokenShape, userShape } from '../../../api/users.ts';
import { expectShape } from '../../../api/schemas.ts';

test.describe('Account page and current user (API)', () => {
  test('GET /users/me with a valid token returns the logged-in user', { tag: ['@TC-041', '@P1'] }, async ({ users, apiClient }) => {
    const creds = testUser();
    test.skip(creds === null, 'TEST_USER_EMAIL and TEST_USER_PASSWORD not set');
    if (creds === null) return;

    const login = await apiClient.json<{ access_token: string }>(
      await users.login(creds.email, creds.password),
      200,
    );
    expectShape(login, tokenShape, 'login response');

    const res = await users.me(login.access_token);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type'] ?? '').toContain('application/json');

    const me = (await res.json()) as Record<string, unknown>;
    expectShape(me, userShape, 'GET /users/me response');
    expect(me.email).toBe(creds.email);
    expect(typeof me.first_name === 'string' && me.first_name.trim().length > 0).toBe(true);
    expect(typeof me.last_name === 'string' && me.last_name.trim().length > 0).toBe(true);
  });

  test('GET /users/me without a token is rejected', { tag: ['@TC-042', '@P1'] }, async ({ users }) => {
    const res = await users.me();
    expect(res.status()).toBe(401);

    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    expect(typeof body).toBe('object');
    expect(body).not.toHaveProperty('id');
    expect(body).not.toHaveProperty('email');
    expect(body).not.toHaveProperty('first_name');
    expect(body).not.toHaveProperty('last_name');
  });
});
