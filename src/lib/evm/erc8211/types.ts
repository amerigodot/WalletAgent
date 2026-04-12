/**
 * ERC-8211 Smart Batching — Type Definitions
 * Mirrors the ERC-8211 specification published April 6, 2026.
 * https://eips.ethereum.org/EIPS/eip-8211
 */

import type { PolicyDecision } from '../../policy/types';
import type { RiskAssessmentSummary } from '../../qms/summarizer';

/** How a parameter value is sourced at execution time */
export type FetcherType =
  | 'literal'          // hardcoded value, resolved before submission
  | 'staticCall'       // read from a contract view function at execution block
  | 'onchainBalance'   // read from address.balance or token.balanceOf at execution block
  | 'zkProof';         // resolved from a ZK proof verification result (Archetype A extension)

/** Where a resolved value is routed in the call */
export type RoutingTarget = 'callTarget' | 'value' | 'calldata' | 'constraint';

/** A single parameter in a batch step — carries fetcher, routing, and inline predicate */
export interface BatchParameter {
  /** How the value is sourced at execution time */
  fetcherType: FetcherType;
  /**
   * Source configuration depends on fetcherType:
   * - literal: { value: string }
   * - staticCall: { address: string, abi: unknown[], functionName: string, args?: unknown[] }
   * - onchainBalance: { address: string, tokenAddress?: string }
   * - zkProof: { threshold: string, nullifier: string }
   */
  source: Record<string, unknown>;
  /** Where the resolved value is routed in the call */
  routeTo: RoutingTarget;
  /** Inline constraint: resolvedValue must satisfy this before batch continues */
  constraint?: ParameterConstraint;
}

/** Inline constraint on a resolved parameter value */
export interface ParameterConstraint {
  /** Comparison operator */
  op: 'gte' | 'lte' | 'eq' | 'neq' | 'between';
  /** Primary comparison value (bigint as string) */
  value: string;
  /** Secondary value for "between" operator (bigint as string) */
  value2?: string;
  /** Human-readable message if constraint fails */
  revertMessage: string;
}

/** A single step in a batch — either a call or an assertion-only predicate */
export interface BatchStep {
  /** Human-readable label for audit log */
  label: string;
  /** Target contract address. If null, this is a predicate-only step */
  to: string | null;
  /** Wei value as string */
  value: string;
  /** Hex calldata or empty */
  data: string;
  /** Parameters resolved at execution time */
  parameters: BatchParameter[];
  /** If true, this step only asserts a condition — no call is made */
  isPredicate: boolean;
}

/** A complete ERC-8211 smart batch */
export interface SmartBatch {
  /** Unique batch identifier */
  id: string;
  /** Human-readable description */
  label: string;
  /** Ordered list of batch steps */
  steps: BatchStep[];
  /** Policy decision result attached before submission */
  policyDecision?: PolicyDecision;
  /** QMS risk assessment attached before submission */
  riskAssessment?: RiskAssessmentSummary;
  /** ISO 8601 creation timestamp */
  createdAt: string;
  /** Transaction hash, set after on-chain execution */
  txHash?: string;
  /** Current batch lifecycle status */
  status: 'draft' | 'policy_checked' | 'simulated' | 'submitted' | 'confirmed' | 'reverted';
}

/** Result of simulating a batch without broadcasting */
export interface BatchSimulationResult {
  /** Whether the batch would succeed on-chain */
  willSucceed: boolean;
  /** Estimated total gas for all steps */
  estimatedGas: string;
  /** Per-step resolved parameter values */
  resolvedSteps: ResolvedStep[];
  /** Constraints that failed during simulation */
  constraintFailures: ConstraintFailure[];
  /** Policy violations detected */
  policyViolations: string[];
}

/** A single step with its parameters resolved from chain state */
export interface ResolvedStep {
  /** Index of this step in the batch */
  stepIndex: number;
  /** Human-readable step label */
  label: string;
  /** Resolved parameter values: paramIndex -> resolved value (bigint as string) */
  resolvedParameters: Record<string, string>;
  /** Estimated gas for this individual step */
  estimatedGasForStep: string;
}

/** A constraint that failed during batch simulation */
export interface ConstraintFailure {
  /** Index of the step that failed */
  stepIndex: number;
  /** Index of the parameter within the step */
  parameterIndex: number;
  /** The actual resolved value that failed the constraint */
  resolvedValue: string;
  /** Description of what was expected */
  expectedConstraint: string;
  /** Human-readable revert message */
  revertMessage: string;
}

/** Error thrown when a batch requires human oversight before submission */
export class HumanOversightRequired extends Error {
  constructor(
    message: string,
    public readonly riskAssessment: RiskAssessmentSummary,
    public readonly policyDecision: PolicyDecision,
    public readonly batch: SmartBatch,
  ) {
    super(message);
    this.name = 'HumanOversightRequired';
  }
}

// Re-export dependency types for convenience
export type { PolicyDecision } from '../../policy/types';
export type { RiskAssessmentSummary } from '../../qms/summarizer';
