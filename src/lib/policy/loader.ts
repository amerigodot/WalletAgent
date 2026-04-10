/**
 * Policy Loader
 *
 * Loads, validates, and persists policy configurations from JSON files.
 * Provides runtime validation of policy schemas before they're used
 * by the policy engine.
 */

import fs from 'fs';
import path from 'path';
import type { Policy, PolicyFile, PolicyType } from './types';

const VALID_POLICY_TYPES: PolicyType[] = [
  'SPEND_LIMIT',
  'ALLOWLIST',
  'BLOCKLIST',
  'TIME_WINDOW',
  'REQUIRE_ZK_PROOF',
  'MAX_GAS',
];

/**
 * Validates a single policy object for correct structure.
 * @throws Error if the policy is malformed
 */
function validatePolicy(policy: Policy): void {
  if (!policy.id || typeof policy.id !== 'string') {
    throw new Error(`Policy missing valid 'id' field`);
  }
  if (!policy.name || typeof policy.name !== 'string') {
    throw new Error(`Policy '${policy.id}' missing valid 'name' field`);
  }
  if (!VALID_POLICY_TYPES.includes(policy.type)) {
    throw new Error(`Policy '${policy.id}' has invalid type '${policy.type}'`);
  }
  if (typeof policy.enabled !== 'boolean') {
    throw new Error(`Policy '${policy.id}' missing valid 'enabled' field`);
  }
  if (!policy.config || typeof policy.config !== 'object') {
    throw new Error(`Policy '${policy.id}' missing valid 'config' object`);
  }
}

/**
 * Validates a full policy file structure.
 * @throws Error if the file is malformed
 */
function validatePolicyFile(data: unknown): PolicyFile {
  if (!data || typeof data !== 'object') {
    throw new Error('Policy file must be a JSON object');
  }

  const file = data as PolicyFile;

  if (!file.version || typeof file.version !== 'string') {
    throw new Error("Policy file missing 'version' field");
  }

  if (!Array.isArray(file.policies)) {
    throw new Error("Policy file missing 'policies' array");
  }

  for (const policy of file.policies) {
    validatePolicy(policy);
  }

  return file;
}

export class PolicyLoader {
  private filePath: string;

  constructor(filePath?: string) {
    this.filePath = filePath || path.join(process.cwd(), 'policies.json');
  }

  /**
   * Loads and validates policies from the JSON file.
   * Returns an empty array if the file doesn't exist.
   */
  load(): Policy[] {
    if (!fs.existsSync(this.filePath)) {
      return [];
    }

    const raw = fs.readFileSync(this.filePath, 'utf-8');
    const data = JSON.parse(raw);
    const file = validatePolicyFile(data);
    return file.policies;
  }

  /**
   * Saves policies to the JSON file after validation.
   */
  save(policies: Policy[]): void {
    for (const policy of policies) {
      validatePolicy(policy);
    }

    const file: PolicyFile = {
      version: '1.0.0',
      policies,
    };

    fs.writeFileSync(this.filePath, JSON.stringify(file, null, 2));
  }

  /** Returns the path to the policy file */
  getFilePath(): string {
    return this.filePath;
  }
}
