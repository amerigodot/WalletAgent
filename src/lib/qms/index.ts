/**
 * AI Quality Management System — Module Exports
 *
 * Central export point for the WalletAgent QMS.
 * Provides integrity validation, deterministic feature engineering,
 * financial protocol registry, and risk assessment summarization.
 *
 * @module qms
 */

// Types
export type {
  RiskLevel,
  FinancialRiskFlag,
  InferenceLog,
  IntegrityStatus,
  QMSState,
} from './types';

// Weight / Integrity Manager
export {
  QMS_VERSION,
  QMS_COMPONENTS,
  validateComponentIntegrity,
  executeQMSBootSequence,
  getLastBootResults,
  hashString,
  type ComponentMetadata,
} from './weightManager';

// Feature Engineering
export {
  computeFinancialFeatures,
  generateTransactionNarrative,
  type AuditEntry,
  type FinancialMetrics,
} from './featureEngineering';

// Protocols
export {
  FINANCIAL_PROTOCOLS,
  SYSTEM_PERSONA_WALLET,
  type FinancialProtocol,
} from './protocols';

// Summarizer
export {
  WalletQMSSummarizer,
  type RiskAssessmentSummary,
} from './summarizer';
