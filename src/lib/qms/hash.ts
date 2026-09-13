/**
 * QMS Backend Canonicalization, Cryptographic Hashing, and Redaction
 *
 * @module lib/qms/hash
 */

import * as crypto from 'crypto';

/**
 * Deterministic JSON Canonicalizer
 * Recursively sorts object keys alphabetically to guarantee identical SHA-256 hashes.
 */
export function canonicalizeJson(obj: unknown): string {
  if (obj === null || obj === undefined) {
    return 'null';
  }

  if (typeof obj === 'number' || typeof obj === 'boolean') {
    return JSON.stringify(obj);
  }

  if (typeof obj === 'string') {
    return JSON.stringify(obj);
  }

  if (Array.isArray(obj)) {
    const items = obj.map((item) => canonicalizeJson(item));
    return `[${items.join(',')}]`;
  }

  if (typeof obj === 'object') {
    const record = obj as Record<string, unknown>;
    const keys = Object.keys(record).sort();
    const entries = keys.map(
      (key) => `${JSON.stringify(key)}:${canonicalizeJson(record[key])}`
    );
    return `{${entries.join(',')}}`;
  }

  return JSON.stringify(String(obj));
}

/**
 * Computes SHA-256 hash using Node crypto
 */
export function sha256(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

/**
 * Computes canonical hash of any object
 */
export function hashCanonical(obj: unknown): string {
  return sha256(canonicalizeJson(obj));
}

const SENSITIVE_KEY_PATTERN = /(?:secret|token|authorization|private|password|seed|key|bearer|credential)/i;

/**
 * Recursively redacts sensitive fields
 */
export function redactSensitiveData<T>(input: T): T {
  if (input === null || input === undefined) {
    return input;
  }

  if (typeof input !== 'object') {
    return input;
  }

  if (Array.isArray(input)) {
    return input.map((item) => redactSensitiveData(item)) as unknown as T;
  }

  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      result[key] = '•••••••• [REDACTED SENSITIVE FIELD]';
    } else if (typeof value === 'object' && value !== null) {
      result[key] = redactSensitiveData(value);
    } else {
      result[key] = value;
    }
  }

  return result as T;
}
