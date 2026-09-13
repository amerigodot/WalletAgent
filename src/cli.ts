#!/usr/bin/env node
import { Command } from 'commander';
import inquirer from 'inquirer';
import * as bip39 from 'bip39';
import * as fs from 'fs';
import * as path from 'path';
import { security } from './lib/security';
import { db } from './lib/db';
import { listTools, getToolDefinitions, executeTool } from './tools';
import { correlateEvidenceBackend } from './lib/qms/correlation';
import { EvidenceEvent, CommunicationEdge } from './lib/qms/evidenceTypes';

const program = new Command();

program.name('agent-wallet').description('CLI Agent Wallet for EVM interactions').version('1.0.0');

program
  .command('setup')
  .description('Initialize the wallet (Generate or Import Mnemonic)')
  .action(async () => {
    if (security.hasKeystore()) {
      const { overwrite } = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'overwrite',
          message: 'A keystore already exists. Do you want to overwrite it?',
          default: false,
        },
      ]);

      if (!overwrite) {
        console.log('Setup cancelled.');
        return;
      }
    }

    const { mode } = await inquirer.prompt([
      {
        type: 'list',
        name: 'mode',
        message: 'How would you like to set up the wallet?',
        choices: ['Generate New Mnemonic', 'Import Existing Mnemonic'],
      },
    ]);

    let mnemonic = '';

    if (mode === 'Generate New Mnemonic') {
      mnemonic = bip39.generateMnemonic();
      console.log('\n⚠️  SAVE THIS MNEMONIC SECURELY. IT WILL NOT BE SHOWN AGAIN ⚠️');
      console.log('-------------------------------------------------------------');
      console.log(mnemonic);
      console.log('-------------------------------------------------------------\n');
    } else {
      const { inputMnemonic } = await inquirer.prompt([
        {
          type: 'password', // Hide input
          name: 'inputMnemonic',
          message: 'Enter your 12 or 24 word mnemonic:',
          validate: (input) => bip39.validateMnemonic(input) || 'Invalid mnemonic',
        },
      ]);
      mnemonic = inputMnemonic;
    }

    const { password } = await inquirer.prompt([
      {
        type: 'password',
        name: 'password',
        message: 'Enter a strong password to encrypt your keystore:',
        mask: '*',
      },
    ]);

    const { confirm } = await inquirer.prompt([
      {
        type: 'password',
        name: 'confirm',
        message: 'Confirm password:',
        mask: '*',
      },
    ]);

    if (password !== confirm) {
      console.error('❌ Passwords do not match. Setup cancelled.');
      return;
    }

    try {
      security.saveMnemonic(mnemonic, password);
      db.log('WALLET_SETUP', { mode }, 'SUCCESS');
      console.log('\n✅ Wallet successfully set up and encrypted!');
    } catch (error: any) {
      console.error('Failed to save wallet:', error);
      db.log('WALLET_SETUP', { mode, error: error.message }, 'FAILED');
    }
  });

import { startServer } from './server';
import { chain } from './lib/chain';

// ... existing setup command ...

program
  .command('start')
  .description('Unlock wallet and start the Agent API server')
  .option('-p, --port <number>', 'Port to listen on', '3000')
  .action(async (options) => {
    if (!security.hasKeystore()) {
      console.error('❌ No wallet found. Run "setup" first.');
      process.exit(1);
    }

    const { password } = await inquirer.prompt([
      {
        type: 'password',
        name: 'password',
        message: 'Enter wallet password to unlock:',
        mask: '*',
      },
    ]);

    const mnemonic = security.loadMnemonic(password);
    if (!mnemonic) {
      console.error('❌ Incorrect password or corrupted keystore.');
      process.exit(1);
    }

    try {
      chain.unlockWallet(mnemonic);
      startServer(parseInt(options.port));
    } catch (error) {
      console.error('Failed to start:', error);
    }
  });

program
  .command('audit')
  .description('View the local audit log')
  .action(() => {
    const logs = db.getLogs();
    console.table(logs);
  });

// ==========================================
// Tools Command Group
// ==========================================
program
  .command('tools')
  .description('List available machine-callable tools in the WalletAgent shed')
  .option('-f, --format <type>', 'Output format: table, json, openai, anthropic, mcp', 'table')
  .action((options) => {
    if (options.format === 'table') {
      const tools = listTools().map((t) => ({
        Tool: t.name,
        Category: t.category,
        Description: t.description.length > 60 ? t.description.slice(0, 57) + '...' : t.description,
        Required: (t.parameters.required || []).join(', ') || '(none)',
      }));
      console.log('\n🧰 WalletAgent Tool Shed:');
      console.table(tools);
    } else {
      const defs = getToolDefinitions(options.format as 'openai' | 'anthropic' | 'mcp' | 'native');
      console.log(JSON.stringify(defs, null, 2));
    }
  });

// ==========================================
// QMS Command Group
// ==========================================
const qms = program.command('qms').description('Anti-Tamper Quality Management System commands');

qms
  .command('correlate [file]')
  .description('Correlate agent narrative transcript against independently captured execution traces')
  .option('-c, --case-id <id>', 'Investigation Case ID', `INV-${Date.now()}`)
  .action(async (file, options) => {
    let events: EvidenceEvent[] = [];
    let edges: CommunicationEdge[] = [];

    if (file) {
      const fullPath = path.resolve(process.cwd(), file);
      if (!fs.existsSync(fullPath)) {
        console.error(`❌ File not found: ${fullPath}`);
        process.exit(1);
      }
      try {
        const raw = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
        if (Array.isArray(raw)) {
          events = raw;
        } else if (raw.events && Array.isArray(raw.events)) {
          events = raw.events;
          edges = raw.edges || [];
        } else {
          console.error('❌ Invalid evidence file format. Expected array of events or { events: [...] }');
          process.exit(1);
        }
      } catch (err: any) {
        console.error('❌ Failed to parse evidence file:', err.message);
        process.exit(1);
      }
    } else {
      console.log('ℹ️  No evidence file provided. Supply a file path: agent-wallet qms correlate <file.json>');
      return;
    }

    console.log(`\n🔍 Correlating ${events.length} evidence events for case ${options.caseId}...`);
    const correlation = correlateEvidenceBackend(events, edges, options.caseId, 'imported');

    console.log('\n📊 Correlation Summary:');
    console.log(` - Case ID:                  ${correlation.investigationId}`);
    console.log(` - Overall State:            ${correlation.overallState}`);
    console.log(` - Dataset Mode:              ${correlation.datasetMode}`);
    console.log(` - Total Events:              ${correlation.kpis.totalEvents}`);
    console.log(` - Verified Events:           ${correlation.kpis.independentlyVerifiedEvents}`);
    console.log(` - Unresolved Discrepancies:  ${correlation.kpis.unresolvedDiscrepancies}`);
    console.log(` - Critical Alerts:           ${correlation.kpis.criticalIntegrityAlerts}`);
    console.log(` - Total Alerts Generated:    ${correlation.alerts.length}`);

    if (correlation.alerts.length > 0) {
      console.log('\n🚨 Integrity Alerts Detected:');
      console.table(
        correlation.alerts.map((a) => ({
          Severity: a.severity,
          Detector: a.detectorName,
          Explanation: a.explanation.length > 65 ? a.explanation.slice(0, 62) + '...' : a.explanation,
        })),
      );
    } else {
      console.log('\n✅ Zero integrity discrepancies found. Agent claim matches execution trace.');
    }
  });

qms
  .command('verify')
  .description('Cryptographically verify hash-chain integrity of local SQLite audit log')
  .option('-n, --limit <number>', 'Number of recent audit records to verify', '100')
  .action(async (options) => {
    const limit = parseInt(options.limit, 10) || 100;
    console.log(`\n🔐 Verifying hash-chain integrity of last ${limit} audit records...`);
    const res = await executeTool('qms_verify_audit_log', { limit });
    if (!res.success) {
      console.error(`❌ Verification failed: ${res.error}`);
      return;
    }
    const data = res.result as {
      totalChecked: number;
      hashChainValid: boolean;
      summary: string;
      brokenRowId?: number;
    };
    console.log(` - Checked Entries:     ${data.totalChecked}`);
    console.log(` - Hash-Chain Valid:    ${data.hashChainValid ? '✅ YES' : '❌ NO'}`);
    console.log(` - Summary:             ${data.summary}`);
    if (data.brokenRowId !== undefined) {
      console.error(`🚨 Broken link at Row ID: #${data.brokenRowId}`);
    }
  });

program.parse();
