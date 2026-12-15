import { type APIResponse } from '@playwright/test';
import { type ApiClient } from './client.ts';
import { type Shape } from './schemas.ts';

/** Shapes documented in the Toolshop Swagger docs (only the fields the tests rely on). */
export const productShape: Shape = {
  id: 'string',
  name: 'string',
  description: 'string?',
  price: 'number',
  is_location_offer: 'boolean?',
  is_rental: 'boolean?',
  category: 'object?',
  brand: 'object?',
};

export const productPageShape: Shape = {
  current_page: 'number',
  data: [productShape],
  from: 'number?',
  last_page: 'number',
  per_page: 'number',
  to: 'number?',
  total: 'number',
};

export const errorShape: Shape = { message: 'string' };

export interface Product { id: string; name: string; price: number; [k: string]: unknown }
export interface ProductPage { current_page: number; data: Product[]; last_page: number; per_page: number; total: number; from: number | null; to: number | null }

export class ProductsApi {
  readonly api: ApiClient;
  constructor(api: ApiClient) {
    this.api = api;
  }
  list(page?: number | string): Promise<APIResponse> {
    return this.api.get('/products', page === undefined ? undefined : { page });
  }
  search(q: string): Promise<APIResponse> {
    return this.api.get('/products/search', { q });
  }
  byId(id: string | number): Promise<APIResponse> {
    return this.api.get(`/products/${encodeURIComponent(String(id))}`);
  }
}
