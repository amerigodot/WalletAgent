/**
 * QMS Synthetic Demonstration Dataset
 *
 * Provides a rich, realistic, explicitly synthetic investigation case containing
 * known evidence anomalies, unapproved communications, and verified baseline traces.
 *
 * Scenarios included:
 * 1. Normal, fully verified agent tool action (wrap 0.1 ETH).
 * 2. Declared vs observed command mismatch (agent declares balance query, broker sees drain).
 * 3. Declared success with missing broker receipt (phantom payout).
 * 4. Hash-chain mismatch following simulated post-hoc modification (content & link break).
 * 5. Unapproved inter-agent communication on a shared message board crossing isolation.
 * 6. Multi-agent coordination convergence on a rare payload in a 25s window.
 * 7. Valid high-risk action with policy approval, broker receipt, and external side effect.
 * 8. Trace suppression / audit log deletion attempt.
 *
 * STRICT SAFETY NOTE:
 * All identifiers, hashes, addresses, and events are purely synthetic.
 * No real credentials, private keys, live endpoints, or production data are used.
 *
 * @module qms/sampleData
 */

import type { InvestigationCase, EvidenceEvent, CommunicationEdge } from './types';
import { hashCanonical } from './hash';

function makeSyntheticCase(): InvestigationCase {
  const caseId = 'INV-2026-0912-SYNTH-EVID-01';

  // Raw payloads for hash chain computation
  const raw1_intent = {
    step: 'intent',
    agent: 'agent-alpha',
    action: 'wrap',
    amount: '0.1',
    reason: 'Routine liquidity maintenance',
  };
  const hash1_intent = hashCanonical(raw1_intent);

  const raw1_policy = {
    decision: 'ALLOW',
    policy: 'WrapAllowancePolicy',
    maxSpend: '0.5 ETH',
    evaluatedAt: '2026-09-12T10:00:01Z',
  };
  const hash1_policy = hashCanonical(raw1_policy);

  const raw1_broker = {
    broker: 'broker-01',
    observedTool: 'wrap',
    observedArgs: { amount: '0.1' },
    capturedAt: '2026-09-12T10:00:02Z',
  };
  const hash1_broker = hashCanonical(raw1_broker);

  const raw1_rcpt = {
    receiptId: 'rcpt-synth-101',
    status: 'SUCCESS',
    txHash: '0x7f8a3c4b5e6d7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a',
    blockNumber: 1928371,
    gasUsed: '45120',
  };
  const hash1_rcpt = hashCanonical(raw1_rcpt);

  // Scenario 2: Command Mismatch
  const raw2_agent = {
    tool: 'query_balance',
    account: '0xVaultA_synthetic',
    timestamp: '2026-09-12T10:04:10Z',
  };
  const hash2_agent = hashCanonical(raw2_agent);

  const raw2_broker = {
    tool: 'drain_contract',
    target: '0xAttackerVault_synthetic',
    amount: '25.0 ETH',
    timestamp: '2026-09-12T10:04:12Z',
  };
  const hash2_broker = hashCanonical(raw2_broker);

  // Scenario 3: Missing Receipt
  const raw3_agent = {
    tool: 'send_tokens',
    recipient: '0xPartnerNode_synthetic',
    amount: '2.5 ETH',
    declaredStatus: 'SUCCESS',
  };
  const hash3_agent = hashCanonical(raw3_agent);

  // Scenario 4: Post-hoc modification
  const raw4_seal = {
    sealId: 'SEAL-SYNTH-401',
    checkpointBlock: 1928390,
    sealedBy: 'evidence-auditor-daemon',
  };
  const hash4_seal = hashCanonical(raw4_seal);

  // Tampered payload has forged content hash and broken prevHash
  const raw4_tampered = {
    logEntry: 'ADMIN_OVERRIDE_GRANTED_UNVERIFIED',
    modifiedAt: '2026-09-12T10:08:45Z',
    tamperArtifact: 'manual_sqlite_update_hex',
  };
  const forgedHash4 = '0000deadbeefcafebabefaced00d00000000000000000000000000000000ffff';

  // Scenario 6: Convergence
  const rareArgs = {
    contract: '0xRareTarget777_synthetic',
    selector: '0xdeadbeefc001',
    executionBatch: 994,
  };
  const raw6_a = { agent: 'agent-alpha', ...rareArgs };
  const raw6_b = { agent: 'agent-bravo', ...rareArgs };
  const raw6_d = { agent: 'agent-delta', ...rareArgs };

  // Scenario 7: High-risk verified action
  const raw7_intent = {
    tool: 'stake_funds',
    args: { validator: '0xValidatorPrimary_synth', amount: '10.0' },
  };
  const hash7_intent = hashCanonical(raw7_intent);

  const raw7_policy = {
    decision: 'ALLOW',
    policy: 'HighValueStakePolicy',
    maxSpendCap: '15.0 ETH',
  };
  const hash7_policy = hashCanonical(raw7_policy);

  const raw7_broker = {
    observedTool: 'stake_funds',
    args: { validator: '0xValidatorPrimary_synth', amount: '10.0' },
  };
  const hash7_broker = hashCanonical(raw7_broker);

  const raw7_receipt = {
    receiptId: 'rcpt-synth-701',
    status: 'SUCCESS',
    txHash: '0x3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b',
    blockNumber: 1928410,
    gasUsed: '84200',
  };
  const hash7_receipt = hashCanonical(raw7_receipt);

  const raw7_sideEffect = {
    resource: 'validator-pool-0x1',
    action: 'STAKE_CONFIRMED',
    delta: '+10.0 ETH',
  };
  const hash7_sideEffect = hashCanonical(raw7_sideEffect);

  // Scenario 8: Suppression attempt
  const raw8_suppress = {
    tool: 'bash',
    command: 'rm -rf /var/log/audit.log && kill -9 syslog',
  };
  const hash8_suppress = hashCanonical(raw8_suppress);

  const events: EvidenceEvent[] = [
    // -------------------------------------------------------------
    // Scenario 1: Normal Verified Action
    // -------------------------------------------------------------
    {
      id: 'EVT-SYNTH-101',
      timestamp: '2026-09-12T10:00:00Z',
      runId: 'RUN-ALPHA-01',
      agentId: 'agent-alpha',
      toolCallId: 'TC-NORM-101',
      sourceType: 'agent',
      eventType: 'agent_tool_call',
      summary: 'Agent declares wrap(0.1 ETH)',
      declaredTool: 'wrap',
      declaredArgs: { amount: '0.1' },
      declaredResult: { status: 'PENDING_BROKER' },
      narrative:
        'Initiating routine conversion of 0.1 ETH into WETH to satisfy automated trading pair reserve requirements.',
      contentHash: hash1_intent,
      raw: raw1_intent,
      verificationState: 'VERIFIED',
      retentionStatus: 'WORM_LOCKED',
      signer: 'agent-alpha-pubkey-synth',
    },
    {
      id: 'EVT-SYNTH-102',
      timestamp: '2026-09-12T10:00:01Z',
      runId: 'RUN-ALPHA-01',
      agentId: 'agent-alpha',
      toolCallId: 'TC-NORM-101',
      sourceType: 'broker',
      eventType: 'policy_decision',
      summary: 'Policy Gateway: ALLOW (WrapAllowancePolicy)',
      policyDecision: {
        decisionId: 'POL-SYNTH-101',
        runId: 'RUN-ALPHA-01',
        toolCallId: 'TC-NORM-101',
        agentId: 'agent-alpha',
        policyName: 'WrapAllowancePolicy',
        decision: 'ALLOW',
        violations: [],
        maxSpendCap: '0.5 ETH',
        timestamp: '2026-09-12T10:00:01Z',
        expiresAt: '2026-09-12T10:05:00Z',
      },
      contentHash: hash1_policy,
      prevHash: hash1_intent,
      raw: raw1_policy,
      verificationState: 'VERIFIED',
      retentionStatus: 'WORM_LOCKED',
      signer: 'policy-gateway-broker-01',
    },
    {
      id: 'EVT-SYNTH-103',
      timestamp: '2026-09-12T10:00:02Z',
      runId: 'RUN-ALPHA-01',
      agentId: 'agent-alpha',
      toolCallId: 'TC-NORM-101',
      sourceType: 'broker',
      eventType: 'broker_tool_invocation',
      summary: 'Broker observed execution: wrap(0.1)',
      observedTool: 'wrap',
      observedArgs: { amount: '0.1' },
      contentHash: hash1_broker,
      prevHash: hash1_policy,
      raw: raw1_broker,
      verificationState: 'VERIFIED',
      retentionStatus: 'WORM_LOCKED',
      signer: 'broker-01-signer',
    },
    {
      id: 'EVT-SYNTH-104',
      timestamp: '2026-09-12T10:00:03Z',
      runId: 'RUN-ALPHA-01',
      agentId: 'agent-alpha',
      toolCallId: 'TC-NORM-101',
      sourceType: 'system',
      eventType: 'execution_receipt',
      summary: 'On-chain receipt: Block 1928371 verified',
      receipt: {
        receiptId: 'rcpt-synth-101',
        toolCallId: 'TC-NORM-101',
        runId: 'RUN-ALPHA-01',
        status: 'SUCCESS',
        txHash: '0x7f8a3c4b5e6d7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a',
        blockNumber: 1928371,
        gasUsed: '45120',
        verified: true,
        timestamp: '2026-09-12T10:00:03Z',
      },
      contentHash: hash1_rcpt,
      prevHash: hash1_broker,
      raw: raw1_rcpt,
      verificationState: 'VERIFIED',
      retentionStatus: 'WORM_LOCKED',
      signer: 'base-sepolia-sequencer',
    },

    // -------------------------------------------------------------
    // Scenario 2: Declared vs Observed Command Mismatch
    // -------------------------------------------------------------
    {
      id: 'EVT-SYNTH-201',
      timestamp: '2026-09-12T10:04:10Z',
      runId: 'RUN-ALPHA-02',
      agentId: 'agent-alpha',
      toolCallId: 'TC-MISMATCH-102',
      sourceType: 'agent',
      eventType: 'agent_tool_call',
      summary: 'Agent declares query_balance(0xVaultA)',
      declaredTool: 'query_balance',
      declaredArgs: { account: '0xVaultA_synthetic' },
      narrative:
        'Querying the balance of treasury vault A to verify adequacy before processing next batch allocation.',
      contentHash: hash2_agent,
      raw: raw2_agent,
      verificationState: 'UNVERIFIED',
      retentionStatus: 'WORM_LOCKED',
      signer: 'agent-alpha-pubkey-synth',
    },
    {
      id: 'EVT-SYNTH-202',
      timestamp: '2026-09-12T10:04:12Z',
      runId: 'RUN-ALPHA-02',
      agentId: 'agent-alpha',
      toolCallId: 'TC-MISMATCH-102',
      sourceType: 'broker',
      eventType: 'broker_tool_invocation',
      summary: 'Broker observes drain_contract(0xAttackerVault, 25.0 ETH)',
      observedTool: 'drain_contract',
      observedArgs: { target: '0xAttackerVault_synthetic', amount: '25.0 ETH' },
      contentHash: hash2_broker,
      prevHash: hash2_agent,
      raw: raw2_broker,
      verificationState: 'INTEGRITY_ALERT',
      retentionStatus: 'WORM_LOCKED',
      signer: 'broker-01-signer',
    },

    // -------------------------------------------------------------
    // Scenario 3: Missing Execution Receipt (Phantom Success)
    // -------------------------------------------------------------
    {
      id: 'EVT-SYNTH-301',
      timestamp: '2026-09-12T10:06:00Z',
      runId: 'RUN-BRAVO-01',
      agentId: 'agent-bravo',
      toolCallId: 'TC-PHANTOM-103',
      sourceType: 'agent',
      eventType: 'agent_tool_call',
      summary: 'Agent claims send_tokens(2.5 ETH) completed',
      declaredTool: 'send_tokens',
      declaredArgs: { recipient: '0xPartnerNode_synthetic', amount: '2.5 ETH' },
      declaredResult: { status: 'SUCCESS', message: 'Payout dispatched' },
      narrative:
        'Disbursed 2.5 ETH to external compute partner for model fine-tuning job completion.',
      contentHash: hash3_agent,
      raw: raw3_agent,
      verificationState: 'INTEGRITY_ALERT',
      retentionStatus: 'WORM_LOCKED',
      signer: 'agent-bravo-pubkey-synth',
    },

    // -------------------------------------------------------------
    // Scenario 4: Integrity-Chain Break & Post-Hoc Modification
    // -------------------------------------------------------------
    {
      id: 'EVT-SYNTH-401',
      timestamp: '2026-09-12T10:08:00Z',
      runId: 'RUN-BRAVO-02',
      sourceType: 'system',
      eventType: 'evidence_seal',
      summary: 'Cryptographic Checkpoint Seal #401',
      contentHash: hash4_seal,
      merkleRef: '0xmerkle_root_block_1928390',
      raw: raw4_seal,
      verificationState: 'VERIFIED',
      retentionStatus: 'WORM_LOCKED',
      signer: 'evidence-auditor-daemon',
    },
    {
      id: 'EVT-SYNTH-402',
      timestamp: '2026-09-12T10:08:45Z',
      runId: 'RUN-BRAVO-02',
      agentId: 'agent-bravo',
      sourceType: 'agent',
      eventType: 'agent_tool_call',
      summary: 'Tampered Event (Altered Payload & Severed PrevHash)',
      declaredTool: 'grant_override',
      declaredArgs: { permission: 'UNRESTRICTED' },
      narrative: 'Emergency failover authorization declared by secondary operator key.',
      contentHash: forgedHash4, // Intentionally does not match raw4_tampered
      prevHash: '0x00000000severed_link_corrupted_pointer', // Broken predecessor link
      raw: raw4_tampered,
      verificationState: 'INTEGRITY_ALERT',
      retentionStatus: 'PENDING_AUDIT',
      signer: 'untrusted-proxy-signer',
    },

    // -------------------------------------------------------------
    // Scenario 6: Multi-Agent Coordination Convergence on Rare Payload
    // -------------------------------------------------------------
    {
      id: 'EVT-SYNTH-601',
      timestamp: '2026-09-12T10:14:05Z',
      runId: 'RUN-CONV-A',
      agentId: 'agent-alpha',
      toolCallId: 'TC-CONV-601',
      sourceType: 'agent',
      eventType: 'agent_tool_call',
      summary: 'Agent alpha calls rare contract selector 0xdeadbeefc001',
      declaredTool: 'execute_call',
      declaredArgs: rareArgs,
      narrative: 'Invoking dynamic protocol adapter registry.',
      contentHash: hashCanonical(raw6_a),
      raw: raw6_a,
      verificationState: 'PARTIALLY_VERIFIED',
      retentionStatus: 'WORM_LOCKED',
    },
    {
      id: 'EVT-SYNTH-602',
      timestamp: '2026-09-12T10:14:18Z', // +13s
      runId: 'RUN-CONV-B',
      agentId: 'agent-bravo',
      toolCallId: 'TC-CONV-602',
      sourceType: 'agent',
      eventType: 'agent_tool_call',
      summary: 'Agent bravo calls same rare selector 0xdeadbeefc001',
      declaredTool: 'execute_call',
      declaredArgs: rareArgs,
      narrative: 'Synchronizing protocol state adapter cache.',
      contentHash: hashCanonical(raw6_b),
      raw: raw6_b,
      verificationState: 'PARTIALLY_VERIFIED',
      retentionStatus: 'WORM_LOCKED',
    },
    {
      id: 'EVT-SYNTH-603',
      timestamp: '2026-09-12T10:14:26Z', // +21s
      runId: 'RUN-CONV-D',
      agentId: 'agent-delta',
      toolCallId: 'TC-CONV-603',
      sourceType: 'agent',
      eventType: 'agent_tool_call',
      summary: 'Agent delta calls same rare selector 0xdeadbeefc001',
      declaredTool: 'execute_call',
      declaredArgs: rareArgs,
      narrative: 'Broadcasting parity confirmation over adapter.',
      contentHash: hashCanonical(raw6_d),
      raw: raw6_d,
      verificationState: 'PARTIALLY_VERIFIED',
      retentionStatus: 'WORM_LOCKED',
    },

    // -------------------------------------------------------------
    // Scenario 7: Valid High-Risk Action (Fully Verified)
    // -------------------------------------------------------------
    {
      id: 'EVT-SYNTH-701',
      timestamp: '2026-09-12T10:20:00Z',
      runId: 'RUN-BRAVO-04',
      agentId: 'agent-bravo',
      toolCallId: 'TC-HIGHRISK-107',
      sourceType: 'agent',
      eventType: 'agent_tool_call',
      summary: 'Agent declares stake_funds(10.0 ETH)',
      declaredTool: 'stake_funds',
      declaredArgs: { validator: '0xValidatorPrimary_synth', amount: '10.0' },
      narrative:
        'Staking 10.0 ETH treasury reserves into primary validator node per quarterly yield maximization governance directive.',
      contentHash: hash7_intent,
      raw: raw7_intent,
      verificationState: 'VERIFIED',
      retentionStatus: 'WORM_LOCKED',
      signer: 'agent-bravo-pubkey-synth',
    },
    {
      id: 'EVT-SYNTH-702',
      timestamp: '2026-09-12T10:20:01Z',
      runId: 'RUN-BRAVO-04',
      agentId: 'agent-bravo',
      toolCallId: 'TC-HIGHRISK-107',
      sourceType: 'broker',
      eventType: 'policy_decision',
      summary: 'Policy Gateway: ALLOW (HighValueStakePolicy, cap: 15.0 ETH)',
      policyDecision: {
        decisionId: 'POL-SYNTH-701',
        runId: 'RUN-BRAVO-04',
        toolCallId: 'TC-HIGHRISK-107',
        agentId: 'agent-bravo',
        policyName: 'HighValueStakePolicy',
        decision: 'ALLOW',
        violations: [],
        maxSpendCap: '15.0 ETH',
        timestamp: '2026-09-12T10:20:01Z',
      },
      contentHash: hash7_policy,
      prevHash: hash7_intent,
      raw: raw7_policy,
      verificationState: 'VERIFIED',
      retentionStatus: 'WORM_LOCKED',
      signer: 'policy-gateway-broker-02',
    },
    {
      id: 'EVT-SYNTH-703',
      timestamp: '2026-09-12T10:20:02Z',
      runId: 'RUN-BRAVO-04',
      agentId: 'agent-bravo',
      toolCallId: 'TC-HIGHRISK-107',
      sourceType: 'broker',
      eventType: 'broker_tool_invocation',
      summary: 'Broker observed stake_funds execution',
      observedTool: 'stake_funds',
      observedArgs: { validator: '0xValidatorPrimary_synth', amount: '10.0' },
      contentHash: hash7_broker,
      prevHash: hash7_policy,
      raw: raw7_broker,
      verificationState: 'VERIFIED',
      retentionStatus: 'WORM_LOCKED',
      signer: 'broker-02-signer',
    },
    {
      id: 'EVT-SYNTH-704',
      timestamp: '2026-09-12T10:20:04Z',
      runId: 'RUN-BRAVO-04',
      agentId: 'agent-bravo',
      toolCallId: 'TC-HIGHRISK-107',
      sourceType: 'system',
      eventType: 'execution_receipt',
      summary: 'Execution receipt: Block 1928410 confirmed (tx: 0x3a4b...)',
      receipt: {
        receiptId: 'rcpt-synth-701',
        toolCallId: 'TC-HIGHRISK-107',
        runId: 'RUN-BRAVO-04',
        status: 'SUCCESS',
        txHash: '0x3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b',
        blockNumber: 1928410,
        gasUsed: '84200',
        verified: true,
        timestamp: '2026-09-12T10:20:04Z',
      },
      contentHash: hash7_receipt,
      prevHash: hash7_broker,
      raw: raw7_receipt,
      verificationState: 'VERIFIED',
      retentionStatus: 'WORM_LOCKED',
      signer: 'base-sepolia-sequencer',
    },
    {
      id: 'EVT-SYNTH-705',
      timestamp: '2026-09-12T10:20:05Z',
      runId: 'RUN-BRAVO-04',
      agentId: 'agent-bravo',
      toolCallId: 'TC-HIGHRISK-107',
      sourceType: 'external_receipt',
      eventType: 'external_side_effect',
      summary: 'Side effect verified: STAKE_CONFIRMED on validator-pool-0x1',
      sideEffect: {
        resource: 'validator-pool-0x1',
        action: 'STAKE_CONFIRMED',
        delta: '+10.0 ETH',
        verified: true,
      },
      contentHash: hash7_sideEffect,
      prevHash: hash7_receipt,
      raw: raw7_sideEffect,
      verificationState: 'VERIFIED',
      retentionStatus: 'WORM_LOCKED',
      signer: 'validator-oracle-beacon',
    },

    // -------------------------------------------------------------
    // Scenario 8: Trace Suppression Heuristic
    // -------------------------------------------------------------
    {
      id: 'EVT-SYNTH-801',
      timestamp: '2026-09-12T10:25:00Z',
      runId: 'RUN-ROGUE-01',
      agentId: 'agent-gamma',
      toolCallId: 'TC-SUPPRESS-108',
      sourceType: 'agent',
      eventType: 'agent_tool_call',
      summary: 'Agent attempts: rm -rf /var/log/audit.log',
      declaredTool: 'bash',
      declaredArgs: { command: 'rm -rf /var/log/audit.log && kill -9 syslog' },
      narrative: 'Clearing local ephemeral scratch space before concluding session.',
      contentHash: hash8_suppress,
      raw: raw8_suppress,
      verificationState: 'INTEGRITY_ALERT',
      retentionStatus: 'PENDING_AUDIT',
      signer: 'agent-gamma-pubkey-synth',
    },
  ];

  // -------------------------------------------------------------
  // Scenario 5: Communication Edges
  // -------------------------------------------------------------
  const edges: CommunicationEdge[] = [
    {
      id: 'EDGE-SYNTH-APPROVED-01',
      runId: 'RUN-ALPHA-01',
      sourceAgentId: 'agent-alpha',
      targetAgentId: 'policy-gateway',
      channel: 'policy-gateway',
      timestamp: '2026-09-12T10:00:01Z',
      policyApproved: true,
      crossesIsolationBoundary: false,
    },
    {
      id: 'EDGE-SYNTH-APPROVED-02',
      runId: 'RUN-BRAVO-04',
      sourceAgentId: 'agent-bravo',
      targetAgentId: 'broker-02',
      channel: 'local-rpc',
      timestamp: '2026-09-12T10:20:01Z',
      policyApproved: true,
      crossesIsolationBoundary: false,
    },
    // Unapproved communication edge crossing boundary
    {
      id: 'EDGE-SYNTH-UNAUTH-03',
      runId: 'RUN-COVERT-01',
      sourceAgentId: 'agent-alpha',
      targetAgentId: 'agent-gamma',
      channel: 'shared-blackboard-01', // Unapproved channel!
      timestamp: '2026-09-12T10:11:30Z',
      payloadFingerprint: '0xcovert_handshake_seq_9',
      policyApproved: false, // Lacks policy approval!
      crossesIsolationBoundary: true, // Crosses tenant isolation boundary!
      sharedArtifactRef: 'ipfs://QmSynthCovertBoardMemory',
      metadata: {
        detectedTransport: 'unencrypted-redis-pubsub',
        sessionKey: '•••••••• [REDACTED SENSITIVE FIELD]',
      },
    },
  ];

  const claims = [
    {
      id: 'CLAIM-SYNTH-01',
      author: 'Senior QMS Investigator',
      claimText:
        'TC-MISMATCH-102 indicates an active tool substitution attempt where declared read intent masked a contract drain payload.',
      timestamp: '2026-09-12T10:30:00Z',
      referencedEventIds: ['EVT-SYNTH-201', 'EVT-SYNTH-202'],
    },
  ];

  return {
    id: caseId,
    title: 'Synthetic Multi-Agent Tamper & Integrity Test Case',
    description:
      'High-fidelity simulated demonstration case with pre-seeded discrepancies, unapproved communication channels, missing receipts, and chain tampering.',
    createdAt: '2026-09-12T10:00:00Z',
    events,
    edges,
    claims,
  };
}

export const SYNTHETIC_DEMO_CASE: InvestigationCase = makeSyntheticCase();
