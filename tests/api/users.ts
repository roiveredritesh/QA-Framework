import { type APIResponse } from '@playwright/test';
import { type ApiClient } from './client.ts';
import { type Shape } from './schemas.ts';

export const tokenShape: Shape = { access_token: 'string', token_type: 'string?', expires_in: 'number?' };
export const userShape: Shape = { id: 'string', first_name: 'string', last_name: 'string', email: 'string' };

export function testUser(): { email: string; password: string } | null {
  const email = process.env.TEST_USER_EMAIL;
  const password = process.env.TEST_USER_PASSWORD;
  return email && password ? { email, password } : null;
}

export class UsersApi {
  readonly api: ApiClient;
  constructor(api: ApiClient) {
    this.api = api;
  }
  login(email: string, password: string): Promise<APIResponse> {
    return this.api.post('/users/login', { email, password });
  }
  me(token?: string): Promise<APIResponse> {
    return this.api.request.get('/users/me', { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  }
}
