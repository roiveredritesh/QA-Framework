import { expect } from '@playwright/test';

/**
 * Minimal response-shape checks without a schema library.
 * Shape values: 'string' | 'number' | 'boolean' | 'object' | 'array' | 'null' | 'string?' (nullable) |
 * a nested shape object | [shape] (array whose items match shape).
 */
export type Shape = string | Shape[] | { [key: string]: Shape };

export function shapeErrors(value: unknown, shape: Shape, path = '$'): string[] {
  if (typeof shape === 'string') {
    const nullable = shape.endsWith('?');
    const type = nullable ? shape.slice(0, -1) : shape;
    if (value === null) return nullable || type === 'null' ? [] : [`${path}: expected ${type}, got null`];
    const actual = Array.isArray(value) ? 'array' : typeof value;
    return actual === type ? [] : [`${path}: expected ${type}, got ${actual}`];
  }
  if (Array.isArray(shape)) {
    if (!Array.isArray(value)) return [`${path}: expected array, got ${value === null ? 'null' : typeof value}`];
    return value.flatMap((item, i) => shapeErrors(item, shape[0], `${path}[${i}]`));
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return [`${path}: expected object`];
  const obj = value as Record<string, unknown>;
  return Object.entries(shape).flatMap(([k, s]) => {
    const optional = typeof s === 'string' && s.endsWith('?');
    if (!(k in obj)) return optional ? [] : [`${path}.${k}: missing`];
    return shapeErrors(obj[k], s, `${path}.${k}`);
  });
}

/** Fails the test with every mismatch listed. */
export function expectShape(value: unknown, shape: Shape, label = 'response'): void {
  const errors = shapeErrors(value, shape);
  expect(errors, `${label} does not match its schema:\n${errors.join('\n')}`).toEqual([]);
}
