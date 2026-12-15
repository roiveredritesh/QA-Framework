import { request } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import { proxyFromEnv } from './proxy.ts';

/**
 * Gives login tests an account without anyone writing a password into a file.
 * If TEST_USER_EMAIL / TEST_USER_PASSWORD are not set and TEST_USER_REGISTER=1, this registers a
 * throwaway customer with made-up data through POST /users/register and passes its email and a
 * random password to the test workers through process.env. Nothing is written to disk.
 */
export default async function globalSetup(): Promise<void> {
  if (process.env.TEST_USER_EMAIL && process.env.TEST_USER_PASSWORD) return;
  if (process.env.TEST_USER_REGISTER !== '1') return;

  const id = `${Date.now().toString(36)}${randomBytes(3).toString('hex')}`;
  const email = `qa-${id}@example.com`;
  const password = `Qa!${randomBytes(9).toString('base64url')}7z`;
  const ctx = await request.newContext({
    baseURL: process.env.API_URL || 'https://api.practicesoftwaretesting.com',
    extraHTTPHeaders: { Accept: 'application/json' },
    proxy: proxyFromEnv(),
  });
  try {
    const res = await ctx.post('/users/register', {
      data: {
        first_name: 'Qa',
        last_name: `Tester${id.slice(-4)}`,
        address: { street: 'Test Street 1', city: 'Testville', state: 'Test', country: 'NL', postal_code: '1234AB' },
        phone: '0612345678',
        dob: '1990-01-01',
        email,
        password,
      },
    });
    if (res.status() !== 201 && res.status() !== 200) {
      throw new Error(`TEST_USER_REGISTER: POST /users/register returned ${res.status()}: ${(await res.text()).slice(0, 300)}`);
    }
  } finally {
    await ctx.dispose();
  }
  process.env.TEST_USER_EMAIL = email;
  process.env.TEST_USER_PASSWORD = password;
}
