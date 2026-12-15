import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';

/** Shared API client. Add typed helpers per resource in tests/api/<resource>.ts. */
export class ApiClient {
  readonly request: APIRequestContext;
  token: string | undefined;

  constructor(request: APIRequestContext) {
    this.request = request;
  }

  headers(): Record<string, string> {
    return this.token ? { Authorization: `Bearer ${this.token}` } : {};
  }

  async get(path: string, params?: Record<string, string | number>): Promise<APIResponse> {
    return this.request.get(path, { params, headers: this.headers() });
  }

  async post(path: string, data: unknown): Promise<APIResponse> {
    return this.request.post(path, { data, headers: this.headers() });
  }

  /** Assert status and JSON content type, then return the parsed body. */
  async json<T = unknown>(res: APIResponse, status: number): Promise<T> {
    expect(res.status(), `${res.url()} → ${res.status()}`).toBe(status);
    expect(res.headers()['content-type'] ?? '').toContain('application/json');
    return (await res.json()) as T;
  }
}
