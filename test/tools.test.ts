/**
 * The WalletAgent Tool Shed Verification Tests
 *
 * Verifies tool discovery, schema transformation (OpenAI, Anthropic, MCP),
 * execution dispatcher, parameter validation, and QMS detectors.
 */

import assert from 'node:assert';
import * as fs from 'fs';
import * as path from 'path';
import {
  listTools,
  getTool,
  getToolDefinitions,
  executeTool,
  toolShed,
} from '../src/tools';

async function runTests() {
  console.log('🧪 Starting WalletAgent Tool Shed Verification Tests...\n');

  // Test 1: Registry Discovery
  console.log('1. Testing tool registry discovery...');
  const tools = listTools();
  assert.strictEqual(tools.length, 9, 'Tool shed should contain exactly 9 tools');
  assert.ok(getTool('qms_correlate'), 'qms_correlate must be registered');
  assert.ok(getTool('qms_verify_audit_log'), 'qms_verify_audit_log must be registered');
  assert.ok(getTool('qms_assess_risk'), 'qms_assess_risk must be registered');
  assert.ok(getTool('wallet_balance'), 'wallet_balance must be registered');
  assert.ok(getTool('wallet_address'), 'wallet_address must be registered');
  assert.ok(getTool('wallet_transfer'), 'wallet_transfer must be registered');
  assert.ok(getTool('wallet_simulate'), 'wallet_simulate must be registered');
  assert.ok(getTool('wallet_wrap'), 'wallet_wrap must be registered');
  assert.ok(getTool('wallet_unwrap'), 'wallet_unwrap must be registered');
  console.log('   ✅ All 9 tools discovered in the shed.');

  // Test 2: OpenAI Schema Export
  console.log('2. Testing OpenAI function format export...');
  const openaiDefs = getToolDefinitions('openai') as any[];
  assert.strictEqual(openaiDefs.length, 9);
  for (const def of openaiDefs) {
    assert.strictEqual(def.type, 'function');
    assert.ok(def.function.name);
    assert.ok(def.function.description);
    assert.strictEqual(def.function.parameters.type, 'object');
  }
  console.log('   ✅ OpenAI Function Calling format verified.');

  // Test 3: Anthropic Schema Export
  console.log('3. Testing Anthropic Tool Use format export...');
  const anthropicDefs = getToolDefinitions('anthropic') as any[];
  assert.strictEqual(anthropicDefs.length, 9);
  for (const def of anthropicDefs) {
    assert.ok(def.name);
    assert.ok(def.description);
    assert.strictEqual(def.input_schema.type, 'object');
  }
  console.log('   ✅ Anthropic Tool Use format verified.');

  // Test 4: MCP Schema Export
  console.log('4. Testing Model Context Protocol (MCP) format export...');
  const mcpDefs = getToolDefinitions('mcp') as any[];
  assert.strictEqual(mcpDefs.length, 9);
  for (const def of mcpDefs) {
    assert.ok(def.name);
    assert.ok(def.description);
    assert.strictEqual(def.inputSchema.type, 'object');
  }
  console.log('   ✅ MCP Tool format verified.');

  // Test 5: Parameter Validation & Error Handling
  console.log('5. Testing dispatcher error handling and parameter validation...');
  const missingParamResult = await executeTool('wallet_transfer', { to: '0x123' });
  assert.strictEqual(missingParamResult.success, false);
  assert.ok(missingParamResult.error?.includes('Missing required parameter "amount"'));

  const unknownToolResult = await executeTool('phantom_tool', {});
  assert.strictEqual(unknownToolResult.success, false);
  assert.ok(unknownToolResult.error?.includes('not found in WalletAgent shed'));
  console.log('   ✅ Parameter validation & unknown tool trapping verified.');

  // Test 6: QMS Risk Assessment Tool Execution
  console.log('6. Testing qms_assess_risk execution...');
  const lowRisk = await executeTool('qms_assess_risk', {
    to: '0x1111111111111111111111111111111111111111',
    amount: '0.05',
  });
  assert.strictEqual(lowRisk.success, true);
  assert.strictEqual((lowRisk.result as any).overallRisk, 'LOW');
  assert.strictEqual((lowRisk.result as any).requiresHumanOversight, false);

  const highRisk = await executeTool('qms_assess_risk', {
    to: '0x1111111111111111111111111111111111111111',
    amount: '2.5',
  });
  assert.strictEqual(highRisk.success, true);
  assert.strictEqual((highRisk.result as any).overallRisk, 'HIGH');
  assert.strictEqual((highRisk.result as any).requiresHumanOversight, true);

  const criticalRisk = await executeTool('qms_assess_risk', {
    to: 'invalid-address',
    amount: '0.01',
  });
  assert.strictEqual(criticalRisk.success, true);
  assert.strictEqual((criticalRisk.result as any).overallRisk, 'CRITICAL');
  assert.strictEqual((criticalRisk.result as any).requiresHumanOversight, true);
  console.log('   ✅ qms_assess_risk correctly enforced risk tiers and oversight gates.');

  // Test 7: QMS Audit Log Verification Tool Execution
  console.log('7. Testing qms_verify_audit_log execution...');
  const auditRes = await executeTool('qms_verify_audit_log', { limit: 50 });
  assert.strictEqual(auditRes.success, true);
  assert.strictEqual(typeof (auditRes.result as any).hashChainValid, 'boolean');
  console.log('   ✅ qms_verify_audit_log cryptographic hash-chain inspection verified.');

  // Test 8: QMS Correlation Tool Execution
  console.log('8. Testing qms_correlate execution on synthetic case...');
  const fixturePath = path.resolve(__dirname, 'fixtures/sample_evidence.json');
  const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));

  const corrRes = await executeTool('qms_correlate', {
    investigationId: fixture.investigationId,
    events: fixture.events,
    edges: fixture.edges,
  });
  assert.strictEqual(corrRes.success, true);
  const corr = corrRes.result as any;
  assert.strictEqual(corr.investigationId, 'INV-2026-SYNTH-01');
  assert.strictEqual(corr.overallState, 'INTEGRITY_ALERT');
  assert.ok(corr.alerts.length > 0, 'Alerts should be detected from synthetic discrepancies');
  console.log(`   ✅ qms_correlate generated ${corr.alerts.length} integrity alerts.`);

  // Test 9: Wallet Policy Simulation Tool Execution
  console.log('9. Testing wallet_simulate policy check...');
  const simRes = await executeTool('wallet_simulate', {
    to: '0x1111111111111111111111111111111111111111',
    amount: '0.01',
  });
  assert.strictEqual(simRes.success, true);
  assert.strictEqual(typeof (simRes.result as any).allowed, 'boolean');
  console.log('   ✅ wallet_simulate evaluated policy rules without broadcast.');

  console.log('\n🎉 ALL 9 TOOL SHED VERIFICATION TESTS PASSED SUCCESSFULLY!\n');
}

runTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
