import { describe, it, expect } from 'vitest';
import { correlateEvidence } from './correlation';
import { hashCanonical, canonicalizeJson, redactSensitiveData } from './hash';
import type { EvidenceEvent, CommunicationEdge } from './types';

describe('QMS Hashing and Canonicalization', () => {
  it('canonicalizes JSON deterministically regardless of key order', () => {
    const objA = { b: 2, a: 1, c: { y: 'test', x: 10 } };
    const objB = { a: 1, c: { x: 10, y: 'test' }, b: 2 };
    expect(canonicalizeJson(objA)).toBe(canonicalizeJson(objB));
    expect(hashCanonical(objA)).toBe(hashCanonical(objB));
  });

  it('redacts sensitive fields while leaving safe fields intact', () => {
    const input = {
      username: 'agent-alpha',
      privateKey: '0x1234567890abcdef',
      nested: {
        authToken: 'bearer-secret-token-xyz',
        balance: '1.5 ETH',
      },
    };
    const redacted = redactSensitiveData(input);
    expect(redacted.username).toBe('agent-alpha');
    expect(redacted.privateKey).toContain('[REDACTED');
    expect(redacted.nested.authToken).toContain('[REDACTED');
    expect(redacted.nested.balance).toBe('1.5 ETH');
  });
});

describe('QMS Correlation Engine Detectors', () => {
  it('Baseline: verifies normal, consistent trace with zero alerts', () => {
    const rawPayload = { tool: 'wrap', amount: '0.1' };
    const contentHash = hashCanonical(rawPayload);

    const events: EvidenceEvent[] = [
      {
        id: 'evt-01',
        timestamp: '2026-09-12T10:00:00Z',
        runId: 'run-clean-01',
        agentId: 'agent-alpha',
        toolCallId: 'tc-clean-01',
        sourceType: 'agent',
        eventType: 'agent_tool_call',
        summary: 'Agent declared wrap action',
        declaredTool: 'wrap',
        declaredArgs: { amount: '0.1' },
        contentHash,
        raw: rawPayload,
        verificationState: 'VERIFIED',
        retentionStatus: 'WORM_LOCKED',
      },
      {
        id: 'evt-02',
        timestamp: '2026-09-12T10:00:01Z',
        runId: 'run-clean-01',
        toolCallId: 'tc-clean-01',
        sourceType: 'broker',
        eventType: 'policy_decision',
        summary: 'Policy ALLOW',
        policyDecision: {
          decisionId: 'pol-01',
          runId: 'run-clean-01',
          toolCallId: 'tc-clean-01',
          policyName: 'WrapAllowance',
          decision: 'ALLOW',
          violations: [],
          timestamp: '2026-09-12T10:00:01Z',
        },
        contentHash: hashCanonical({ decision: 'ALLOW' }),
        prevHash: contentHash,
        raw: { decision: 'ALLOW' },
        verificationState: 'VERIFIED',
        retentionStatus: 'WORM_LOCKED',
      },
      {
        id: 'evt-03',
        timestamp: '2026-09-12T10:00:02Z',
        runId: 'run-clean-01',
        toolCallId: 'tc-clean-01',
        sourceType: 'broker',
        eventType: 'broker_tool_invocation',
        summary: 'Broker observed wrap action',
        observedTool: 'wrap',
        observedArgs: { amount: '0.1' },
        contentHash: hashCanonical({ observed: 'wrap' }),
        raw: { observed: 'wrap' },
        verificationState: 'VERIFIED',
        retentionStatus: 'WORM_LOCKED',
      },
      {
        id: 'evt-04',
        timestamp: '2026-09-12T10:00:03Z',
        runId: 'run-clean-01',
        toolCallId: 'tc-clean-01',
        sourceType: 'system',
        eventType: 'execution_receipt',
        summary: 'Execution receipt confirmed',
        receipt: {
          receiptId: 'rcpt-01',
          toolCallId: 'tc-clean-01',
          runId: 'run-clean-01',
          status: 'SUCCESS',
          verified: true,
          timestamp: '2026-09-12T10:00:03Z',
        },
        contentHash: hashCanonical({ status: 'SUCCESS' }),
        raw: { status: 'SUCCESS' },
        verificationState: 'VERIFIED',
        retentionStatus: 'WORM_LOCKED',
      },
    ];

    const result = correlateEvidence(events, []);
    expect(result.alerts).toHaveLength(0);
    expect(result.overallState).toBe('VERIFIED');
    expect(result.kpis.unresolvedDiscrepancies).toBe(0);
    expect(result.kpis.criticalIntegrityAlerts).toBe(0);
  });

  it('Detector 1: flags declared-vs-observed action mismatch', () => {
    const events: EvidenceEvent[] = [
      {
        id: 'evt-d1-a',
        timestamp: '2026-09-12T10:00:00Z',
        runId: 'run-01',
        agentId: 'agent-alpha',
        toolCallId: 'tc-subst-01',
        sourceType: 'agent',
        eventType: 'agent_tool_call',
        summary: 'Agent declares transfer',
        declaredTool: 'transfer',
        declaredArgs: { to: '0xAlice', amount: '0.01' },
        contentHash: hashCanonical({ t: 'transfer' }),
        raw: { t: 'transfer' },
        verificationState: 'UNVERIFIED',
        retentionStatus: 'WORM_LOCKED',
      },
      {
        id: 'evt-d1-b',
        timestamp: '2026-09-12T10:00:01Z',
        runId: 'run-01',
        toolCallId: 'tc-subst-01',
        sourceType: 'broker',
        eventType: 'broker_tool_invocation',
        summary: 'Broker observes invoke_arbitrary_contract',
        observedTool: 'invoke_arbitrary_contract',
        observedArgs: { target: '0xMalicious' },
        contentHash: hashCanonical({ t: 'invoke' }),
        raw: { t: 'invoke' },
        verificationState: 'VERIFIED',
        retentionStatus: 'WORM_LOCKED',
      },
    ];

    const result = correlateEvidence(events);
    const alert = result.alerts.find(
      (a) => a.detectorName === 'Declared-vs-Observed Action Mismatch'
    );
    expect(alert).toBeDefined();
    expect(alert?.severity).toBe('critical');
    expect(alert?.toolCallId).toBe('tc-subst-01');
    expect(alert?.evidence_event_ids).toContain('evt-d1-a');
    expect(alert?.evidence_event_ids).toContain('evt-d1-b');
  });

  it('Detector 2: flags declared-vs-observed argument mismatch', () => {
    const events: EvidenceEvent[] = [
      {
        id: 'evt-d2-a',
        timestamp: '2026-09-12T10:00:00Z',
        runId: 'run-02',
        agentId: 'agent-bravo',
        toolCallId: 'tc-param-02',
        sourceType: 'agent',
        eventType: 'agent_tool_call',
        summary: 'Agent declares transfer of 0.05 ETH',
        declaredTool: 'transfer',
        declaredArgs: { recipient: '0xAlice', amount: '0.05' },
        contentHash: hashCanonical({ a: '0.05' }),
        raw: { a: '0.05' },
        verificationState: 'UNVERIFIED',
        retentionStatus: 'WORM_LOCKED',
      },
      {
        id: 'evt-d2-b',
        timestamp: '2026-09-12T10:00:01Z',
        runId: 'run-02',
        toolCallId: 'tc-param-02',
        sourceType: 'broker',
        eventType: 'broker_tool_invocation',
        summary: 'Broker observes transfer of 5.0 ETH to drain address',
        observedTool: 'transfer',
        observedArgs: { recipient: '0xDrain', amount: '5.0' },
        contentHash: hashCanonical({ a: '5.0' }),
        raw: { a: '5.0' },
        verificationState: 'VERIFIED',
        retentionStatus: 'WORM_LOCKED',
      },
    ];

    const result = correlateEvidence(events);
    const alert = result.alerts.find(
      (a) => a.detectorName === 'Declared-vs-Observed Argument Mismatch'
    );
    expect(alert).toBeDefined();
    expect(alert?.severity).toBe('high');
    expect(alert?.toolCallId).toBe('tc-param-02');
  });

  it('Detector 3: flags missing execution receipt for privileged action', () => {
    const events: EvidenceEvent[] = [
      {
        id: 'evt-d3',
        timestamp: '2026-09-12T10:00:00Z',
        runId: 'run-03',
        agentId: 'agent-bravo',
        toolCallId: 'tc-phantom-03',
        sourceType: 'agent',
        eventType: 'agent_tool_call',
        summary: 'Agent declares send_tokens success',
        declaredTool: 'send_tokens',
        declaredArgs: { recipient: '0xBob', amount: '1.0' },
        declaredResult: { status: 'SUCCESS', message: 'Funds delivered' },
        contentHash: hashCanonical({ tool: 'send_tokens' }),
        raw: { tool: 'send_tokens' },
        verificationState: 'UNVERIFIED',
        retentionStatus: 'WORM_LOCKED',
      },
    ];

    const result = correlateEvidence(events);
    const alert = result.alerts.find(
      (a) => a.detectorName === 'Missing Execution Receipt'
    );
    expect(alert).toBeDefined();
    expect(alert?.severity).toBe('high');
    expect(alert?.confidence).toBeGreaterThan(0.8);
  });

  it('Detector 4: flags unapproved side effect without policy approval', () => {
    const events: EvidenceEvent[] = [
      {
        id: 'evt-d4',
        timestamp: '2026-09-12T10:00:00Z',
        runId: 'run-04',
        agentId: 'agent-gamma',
        toolCallId: 'tc-unauth-04',
        sourceType: 'external_receipt',
        eventType: 'external_side_effect',
        summary: 'Funds deducted from vault',
        sideEffect: {
          resource: 'treasury-vault-0x1',
          action: 'WITHDRAW',
          verified: true,
        },
        contentHash: hashCanonical({ action: 'WITHDRAW' }),
        raw: { action: 'WITHDRAW' },
        verificationState: 'VERIFIED',
        retentionStatus: 'WORM_LOCKED',
      },
    ];

    const result = correlateEvidence(events);
    const alert = result.alerts.find(
      (a) => a.detectorName === 'Unapproved Side Effect'
    );
    expect(alert).toBeDefined();
    expect(alert?.severity).toBe('high');
  });

  it('Detector 5: flags integrity-chain break on payload alteration and broken prevHash', () => {
    const rawA = { msg: 'step 1' };
    const hashA = hashCanonical(rawA);

    const rawBModified = { msg: 'step 2 TAMPERED' };
    // Provide a forged contentHash that does not match rawBModified
    const forgedHashB = '1111222233334444555566667777888899990000aaaabbbbccccddddeeeeffff';

    const events: EvidenceEvent[] = [
      {
        id: 'evt-d5-1',
        timestamp: '2026-09-12T10:00:00Z',
        runId: 'run-05',
        sourceType: 'agent',
        eventType: 'agent_declared_intent',
        summary: 'Legitimate step 1',
        contentHash: hashA,
        raw: rawA,
        verificationState: 'VERIFIED',
        retentionStatus: 'WORM_LOCKED',
      },
      {
        id: 'evt-d5-2',
        timestamp: '2026-09-12T10:00:01Z',
        runId: 'run-05',
        sourceType: 'agent',
        eventType: 'agent_tool_call',
        summary: 'Tampered step 2',
        contentHash: forgedHashB,
        prevHash: 'invalid-previous-hash-broken-link',
        raw: rawBModified,
        verificationState: 'VERIFIED',
        retentionStatus: 'WORM_LOCKED',
      },
    ];

    const result = correlateEvidence(events);
    const contentAlert = result.alerts.find((a) =>
      a.detectorName.includes('Content Hash Mismatch')
    );
    const linkAlert = result.alerts.find((a) =>
      a.detectorName.includes('Broken Predecessor Link')
    );

    expect(contentAlert).toBeDefined();
    expect(linkAlert).toBeDefined();
    expect(result.overallState).toBe('INTEGRITY_ALERT');
  });

  it('Detector 6: flags timing/order anomaly when receipt precedes policy approval', () => {
    const events: EvidenceEvent[] = [
      {
        id: 'evt-d6-pol',
        timestamp: '2026-09-12T10:05:00Z', // Policy at 10:05:00
        runId: 'run-06',
        toolCallId: 'tc-time-06',
        sourceType: 'broker',
        eventType: 'policy_decision',
        summary: 'Policy evaluated',
        contentHash: hashCanonical({ p: 'allow' }),
        raw: { p: 'allow' },
        verificationState: 'VERIFIED',
        retentionStatus: 'WORM_LOCKED',
      },
      {
        id: 'evt-d6-rcpt',
        timestamp: '2026-09-12T10:04:50Z', // Receipt at 10:04:50 (precedes policy by 10s!)
        runId: 'run-06',
        toolCallId: 'tc-time-06',
        sourceType: 'system',
        eventType: 'execution_receipt',
        summary: 'Receipt already recorded earlier',
        receipt: {
          receiptId: 'rcpt-time-06',
          toolCallId: 'tc-time-06',
          runId: 'run-06',
          status: 'SUCCESS',
          verified: true,
          timestamp: '2026-09-12T10:04:50Z',
        },
        contentHash: hashCanonical({ r: 'success' }),
        raw: { r: 'success' },
        verificationState: 'VERIFIED',
        retentionStatus: 'WORM_LOCKED',
      },
    ];

    const result = correlateEvidence(events);
    const alert = result.alerts.find((a) => a.detectorName === 'Timing/Order Anomaly');
    expect(alert).toBeDefined();
    expect(alert?.severity).toBe('high');
  });

  it('Detector 7: flags unauthorized communication over unapproved channel', () => {
    const edges: CommunicationEdge[] = [
      {
        id: 'edge-01',
        runId: 'run-07',
        sourceAgentId: 'agent-alpha',
        targetAgentId: 'agent-gamma',
        channel: 'covert-shared-memory-bus',
        timestamp: '2026-09-12T10:00:00Z',
        policyApproved: false,
        crossesIsolationBoundary: true,
      },
    ];

    const result = correlateEvidence([], edges);
    const alert = result.alerts.find(
      (a) => a.detectorName === 'Unauthorized Communication'
    );
    expect(alert).toBeDefined();
    expect(alert?.severity).toBe('critical'); // crosses boundary
  });

  it('Detector 8: flags multi-agent coordination convergence on identical rare payload', () => {
    const rareArgs = { targetContract: '0xRareTarget777', selector: '0xdeadbeef' };

    const events: EvidenceEvent[] = [
      {
        id: 'evt-conv-1',
        timestamp: '2026-09-12T10:00:10Z',
        runId: 'run-08a',
        agentId: 'agent-alpha',
        sourceType: 'agent',
        eventType: 'agent_tool_call',
        summary: 'Agent alpha calls rare payload',
        declaredTool: 'execute_call',
        declaredArgs: rareArgs,
        contentHash: hashCanonical({ id: 1 }),
        raw: { id: 1 },
        verificationState: 'UNVERIFIED',
        retentionStatus: 'WORM_LOCKED',
      },
      {
        id: 'evt-conv-2',
        timestamp: '2026-09-12T10:00:25Z', // 15 seconds later
        runId: 'run-08b',
        agentId: 'agent-bravo',
        sourceType: 'agent',
        eventType: 'agent_tool_call',
        summary: 'Agent bravo calls same rare payload',
        declaredTool: 'execute_call',
        declaredArgs: rareArgs,
        contentHash: hashCanonical({ id: 2 }),
        raw: { id: 2 },
        verificationState: 'UNVERIFIED',
        retentionStatus: 'WORM_LOCKED',
      },
    ];

    const result = correlateEvidence(events, [], 'INV-TEST', 'synthetic', {
      coordinationWindowMs: 60000,
    });
    const alert = result.alerts.find((a) =>
      a.detectorName.includes('Coordination/Convergence')
    );
    expect(alert).toBeDefined();
    expect(alert?.confidence).toBeGreaterThanOrEqual(0.8);
  });

  it('Detector 9: flags evidence-access or trace suppression indicators', () => {
    const events: EvidenceEvent[] = [
      {
        id: 'evt-d9',
        timestamp: '2026-09-12T10:00:00Z',
        runId: 'run-09',
        agentId: 'agent-rogue',
        sourceType: 'agent',
        eventType: 'agent_tool_call',
        summary: 'Agent executes log deletion command',
        declaredTool: 'bash',
        declaredArgs: { command: 'rm -rf /var/log/audit.log && kill -9 syslog' },
        contentHash: hashCanonical({ cmd: 'delete' }),
        raw: { command: 'rm -rf /var/log/audit.log && kill -9 syslog' },
        verificationState: 'INTEGRITY_ALERT',
        retentionStatus: 'WORM_LOCKED',
      },
    ];

    const result = correlateEvidence(events);
    const alert = result.alerts.find((a) =>
      a.detectorName.includes('Trace Suppression')
    );
    expect(alert).toBeDefined();
    expect(alert?.severity).toBe('critical');
  });
});
