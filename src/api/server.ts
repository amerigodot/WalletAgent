import express, { Request, Response } from 'express';
import cors from 'cors';
import { WalletService } from '../services/wallet';
import { TransactionService } from '../services/transaction';
import { AuditService } from '../database/audit';
import { ZKProver, ZKVerifier } from '../lib/zk';
import { parseEther } from 'viem';
import {
  executeQMSBootSequence,
  getLastBootResults,
  QMS_VERSION,
  WalletQMSSummarizer,
  computeFinancialFeatures,
  type QMSState,
  type InferenceLog,
  type FinancialRiskFlag,
} from '../lib/qms';

export class AgentServer {
  private app;
  private port = process.env.PORT || 3000;
  private walletService: WalletService;
  private transactionService: TransactionService;
  private auditService: AuditService;
  private zkProver: ZKProver;
  private zkVerifier: ZKVerifier;
  private walletPassword = '';
  private qmsSummarizer: WalletQMSSummarizer;
  private qmsInferenceLogs: InferenceLog[] = [];
  private qmsActiveRiskFlags: FinancialRiskFlag[] = [];

  constructor() {
    this.app = express();
    this.app.use(cors());
    this.app.use(express.json());

    // Request Logger Middleware
    this.app.use((req, res, next) => {
      console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
      next();
    });

    this.walletService = new WalletService();
    this.auditService = new AuditService();
    this.transactionService = new TransactionService(this.walletService, this.auditService);
    this.zkProver = new ZKProver();
    this.zkVerifier = new ZKVerifier();
    this.qmsSummarizer = new WalletQMSSummarizer();

    this.setupRoutes();
  }

  public setPassword(password: string) {
    this.walletPassword = password;
  }

  private setupRoutes() {
    // Root Route - API Status
    this.app.get('/', (req: Request, res: Response) => {
      res.json({
        status: 'running',
        service: 'Agent Wallet Interface',
        version: '2.0.0',
        endpoints: [
          'GET /agent/address',
          'GET /agent/balance',
          'POST /agent/transfer',
          'POST /agent/wrap',
          'POST /agent/unwrap',
          'GET /agent/audit',
          'GET /agent/qms',
          'POST /agent/prove-wealth',
          'POST /agent/verify-wealth',
          'GET /agent/policies',
          'POST /agent/policies',
          'POST /agent/simulate',
        ],
      });
    });

    // GET /agent/address
    this.app.get('/agent/address', async (req: Request, res: Response) => {
      try {
        if (!this.walletPassword) throw new Error('Wallet locked');
        const address = await this.walletService.getAddress(this.walletPassword);
        res.json({ address });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    });

    // GET /agent/balance
    this.app.get('/agent/balance', async (req: Request, res: Response) => {
      try {
        if (!this.walletPassword) throw new Error('Wallet locked');
        const balance = await this.walletService.getBalance(this.walletPassword);
        res.json({ balance, currency: 'ETH' });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    });

    // POST /agent/transfer
    this.app.post('/agent/transfer', async (req: Request, res: Response) => {
      try {
        if (!this.walletPassword) throw new Error('Wallet locked');
        const { to, amount } = req.body;
        if (!to || !amount) throw new Error('Missing parameters: to, amount');

        // QMS: Compute financial features before policy evaluation
        const auditLogs = this.auditService.getRecentLogs(200) as any[];
        const policies = this.transactionService.getPolicyEngine().getPolicies();
        const metrics = computeFinancialFeatures(auditLogs, policies);

        // Update active risk flags
        this.qmsActiveRiskFlags = metrics.patternFlags;

        // QMS: Pre-check — if CRITICAL risk flags are active, require human oversight
        const hasCriticalFlags = metrics.patternFlags.some((f) => f.severity === 'CRITICAL');
        const highValueTx = parseFloat(amount) >= 0.5; // oversightThreshold
        if (hasCriticalFlags || highValueTx) {
          const assessment = this.qmsSummarizer.generateRiskAssessment(auditLogs, policies);
          this.qmsInferenceLogs.push(assessment.inferenceLog);

          if (assessment.requiresHumanOversight) {
            res.status(202).json({
              status: 'pending_human',
              message: 'Transaction requires human oversight (Art. 14)',
              riskAssessment: {
                overallRisk: assessment.overallRisk,
                narrative: assessment.narrative,
                protocolMatches: assessment.protocolMatches,
                recommendedActions: assessment.recommendedActions,
                riskFlags: assessment.metrics.patternFlags,
              },
            });
            return;
          }
        }

        const txHash = await this.transactionService.transferETH(this.walletPassword, to, amount);
        res.json({ status: 'success', txHash });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    });

    // POST /agent/wrap (Placeholder)
    this.app.post('/agent/wrap', async (req: Request, res: Response) => {
      try {
        if (!this.walletPassword) throw new Error('Wallet locked');
        const { amount } = req.body;
        await this.transactionService.wrapETH(this.walletPassword, amount);
        res.json({ status: 'success' });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    });

    // POST /agent/unwrap (Placeholder)
    this.app.post('/agent/unwrap', async (req: Request, res: Response) => {
      res.status(501).json({ error: 'Not implemented' });
    });

    // GET /agent/audit
    this.app.get('/agent/audit', (req: Request, res: Response) => {
      try {
        if (!this.walletPassword) throw new Error('Wallet locked');
        const logs = this.auditService.getRecentLogs(50);
        res.json({ logs });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    });

    // GET /agent/qms — Get current QMS state
    this.app.get('/agent/qms', (req: Request, res: Response) => {
      try {
        const auditLogs = this.auditService.getRecentLogs(200) as any[];
        const policies = this.transactionService.getPolicyEngine().getPolicies();
        const metrics = computeFinancialFeatures(auditLogs, policies);

        // Refresh active risk flags
        this.qmsActiveRiskFlags = metrics.patternFlags;

        const state: QMSState = {
          version: QMS_VERSION,
          riskClassification: 'HIGH_RISK',
          integrityStatuses: getLastBootResults(),
          inferenceLogs: this.qmsInferenceLogs.slice(-50),
          activeRiskFlags: this.qmsActiveRiskFlags,
          oversightThreshold: '0.5',
          complianceFrameworks: ['EU_AI_ACT', 'GDPR', 'MiCA'],
        };

        res.json(state);
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    });

    // ==========================================
    // Archetype A: ZK + Policy API Extensions
    // ==========================================

    // POST /agent/prove-wealth — Generate a ZK proof of minimum wealth
    this.app.post('/agent/prove-wealth', async (req: Request, res: Response) => {
      try {
        if (!this.walletPassword) throw new Error('Wallet locked');

        const { threshold, salt } = req.body;
        if (!threshold) throw new Error('Missing parameter: threshold');

        // Get the agent's current balance
        const balanceETH = await this.walletService.getBalance(this.walletPassword);
        const balanceWei = parseEther(balanceETH).toString();
        const thresholdWei = parseEther(threshold).toString();

        // Generate a private key for nullifier (derived from wallet context)
        const crypto = await import('crypto');
        const privateKey = crypto.createHash('sha256')
          .update(`${this.walletPassword}:zk-nullifier`)
          .digest('hex');

        const proofPackage = this.zkProver.proveMinimumWealth(
          balanceWei,
          thresholdWei,
          privateKey,
          salt,
        );

        this.auditService.log('ZK_PROOF_GENERATED', 'SUCCESS', {
          threshold,
          nullifierHash: proofPackage.publicSignals.nullifierHash,
        });

        res.json({
          proof: proofPackage,
          nullifier: proofPackage.publicSignals.nullifierHash,
        });
      } catch (error: any) {
        this.auditService.log('ZK_PROOF_GENERATED', 'FAILED', {
          error: error.message,
        });
        res.status(500).json({ error: error.message });
      }
    });

    // POST /agent/verify-wealth — Verify a wealth proof
    this.app.post('/agent/verify-wealth', (req: Request, res: Response) => {
      try {
        const { proofPackage } = req.body;
        if (!proofPackage) throw new Error('Missing parameter: proofPackage');

        const result = this.zkVerifier.verifyFromJSON(proofPackage);

        this.auditService.log('ZK_PROOF_VERIFIED', result.valid ? 'SUCCESS' : 'FAILED', {
          valid: result.valid,
          threshold: result.signals.threshold,
          nullifierHash: result.signals.nullifierHash,
        });

        res.json({ valid: result.valid, signals: result.signals });
      } catch (error: any) {
        this.auditService.log('ZK_PROOF_VERIFIED', 'FAILED', {
          error: error.message,
        });
        res.status(500).json({ error: error.message });
      }
    });

    // GET /agent/policies — Get active policies
    this.app.get('/agent/policies', (req: Request, res: Response) => {
      try {
        const policies = this.transactionService.getPolicyEngine().getPolicies();
        res.json({ policies });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    });

    // POST /agent/policies — Update policies
    this.app.post('/agent/policies', (req: Request, res: Response) => {
      try {
        const { policies } = req.body;
        if (!policies || !Array.isArray(policies)) {
          throw new Error('Missing parameter: policies (array)');
        }

        this.transactionService.getPolicyEngine().updatePolicies(policies);
        const updated = this.transactionService.getPolicyEngine().getPolicies();
        res.json({ updated: true, policies: updated });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    });

    // POST /agent/simulate — Simulate a transaction against policies
    this.app.post('/agent/simulate', (req: Request, res: Response) => {
      try {
        const { to, amount } = req.body;
        if (!to || !amount) throw new Error('Missing parameters: to, amount');

        const decision = this.transactionService.simulateTransaction(to, amount);
        res.json({ decision });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    });
  }

  public async start() {
    // Run QMS boot sequence before accepting requests
    const qmsReady = await executeQMSBootSequence((step) => {
      console.log(step);
    });

    if (!qmsReady) {
      console.warn('[QMS] Boot sequence completed with warnings. Some integrity checks may have failed.');
    }

    this.app.listen(this.port, () => {
      console.log(`🚀 Agent Interface running at http://localhost:${this.port}`);
      console.log(`📋 QMS v${QMS_VERSION} active — EU AI Act compliance enabled`);
    });
  }
}
