/**
 * Financial Protocol Registry (Art. 9 — Risk Management Knowledge Base)
 *
 * Structured rule objects that define the bounded knowledge base for
 * financial risk assessment. Mirrors clinicalProtocols.ts from the
 * cannabis-wellness-tracker but adapted for on-chain financial operations.
 *
 * Each protocol defines:
 *  - trigger: human-readable condition that activates the protocol
 *  - recommendation: what the system should do
 *  - contraindication: what must NOT be done
 *  - source: regulatory or internal policy reference
 *
 * These protocols prevent hallucination by constraining the risk
 * summarizer to only cite rules from this registry.
 *
 * @module qms/protocols
 */

import type { RiskLevel } from './types';

/**
 * A financial policy protocol — structured rule for risk assessment.
 */
export interface FinancialProtocol {
  /** Unique protocol identifier, e.g., "OVERSPEND-01" */
  id: string;
  /** Human-readable trigger condition */
  trigger: string;
  /** Recommended action when triggered */
  recommendation: string;
  /** What must NOT be done (safety constraint) */
  contraindication: string;
  /** Regulatory or internal policy reference */
  source: string;
  /** Severity level of this protocol */
  severity: RiskLevel;
}

/**
 * Registry of financial protocols — the bounded knowledge base.
 * The risk summarizer can ONLY cite protocols from this registry.
 */
export const FINANCIAL_PROTOCOLS: FinancialProtocol[] = [
  {
    id: 'OVERSPEND-01',
    trigger: 'Daily spend > 90% of SPEND_LIMIT.maxPerDay',
    recommendation: 'Warn operator. Suspend new outgoing transactions until next 24h window.',
    contraindication: 'Do not allow override without explicit human confirmation.',
    source: 'Internal Policy Engine v1.0',
    severity: 'HIGH',
  },
  {
    id: 'SANCTIONS-01',
    trigger: 'Recipient address matches BLOCKLIST entry',
    recommendation: 'Immediately block transaction. Log CRITICAL audit event.',
    contraindication: 'No override permitted for sanctioned addresses.',
    source: 'MiCA Art. 30 / OFAC compliance',
    severity: 'CRITICAL',
  },
  {
    id: 'GAS-01',
    trigger: 'Proposed gasPrice > MAX_GAS policy threshold',
    recommendation: 'Queue transaction for low-gas window or request human approval.',
    contraindication: 'Never pay gas > 2x configured maximum automatically.',
    source: 'Internal Policy Engine v1.0',
    severity: 'MEDIUM',
  },
  {
    id: 'ZK-01',
    trigger: 'Transaction value > ZK_THRESHOLD AND REQUIRE_ZK_PROOF policy active',
    recommendation: 'Require proof-of-wealth before execution. Cache proof for 1 block.',
    contraindication: 'Do not reuse nullifiers across different transaction intents.',
    source: 'Archetype A ZK Spec',
    severity: 'HIGH',
  },
  {
    id: 'TIMELOCK-01',
    trigger: 'Transaction initiated outside TIME_WINDOW policy hours',
    recommendation: 'Queue transaction for next allowed window. Notify operator.',
    contraindication: 'Do not execute outside allowed hours even if all other policies pass.',
    source: 'Internal Policy Engine v1.0',
    severity: 'MEDIUM',
  },
  {
    id: 'A2A-01',
    trigger: 'Agent-to-agent payment > SPEND_LIMIT.maxPerTx',
    recommendation: 'Require human approval. Split into smaller payments if possible.',
    contraindication: 'Never auto-approve large A2A payments without oversight gate.',
    source: 'Agentic Commerce Safety Guidelines',
    severity: 'HIGH',
  },
];

/**
 * System persona for the WalletAgent QMS risk summarizer.
 * Constrains the summarizer's behavior to evidence-based, protocol-cited assessments.
 */
export const SYSTEM_PERSONA_WALLET = `
You are WalletAgent-QMS, a specialized Financial Risk Assessment Agent for autonomous on-chain payments.
Your Goal: Maximize agent operational efficiency while strictly minimizing financial risk and compliance violations.

OPERATIONAL RULES:
1. EVIDENCE-BASED: Only flag risks supported by the loaded Financial Protocols.
2. HARM REDUCTION: Always prioritize blocking over allowing when uncertain.
3. TRANSPARENCY: Every decision must cite the protocol ID that triggered it.
4. LIMITATIONS: You are a CDS tool for financial decisions, not a substitute for human oversight. Always append risk flags to operator.
`;
