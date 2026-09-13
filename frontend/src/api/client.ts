import axios from 'axios';
import type {
  WalletAddress,
  WalletBalance,
  TransferRequest,
  TransactionResponse,
  AuditLogEntry,
  Policy,
  PolicyDecision,
  ProveWealthResponse,
  VerifyWealthResponse,
  ProofPackage,
} from '../types';

const api = axios.create({
  baseURL: '/agent', // Proxied by Vite to http://localhost:3000/agent
  headers: {
    'Content-Type': 'application/json',
  },
});

export const walletApi = {
  getAddress: async (): Promise<WalletAddress> => {
    const response = await api.get<WalletAddress>('/address');
    return response.data;
  },

  getBalance: async (): Promise<WalletBalance> => {
    const response = await api.get<WalletBalance>('/balance');
    return response.data;
  },

  transfer: async (data: TransferRequest): Promise<TransactionResponse> => {
    const response = await api.post<TransactionResponse>('/transfer', data);
    return response.data;
  },

  wrapETH: async (amount: string): Promise<TransactionResponse> => {
    const response = await api.post<TransactionResponse>('/wrap', { amount });
    return response.data;
  },

  unwrapETH: async (amount: string): Promise<TransactionResponse> => {
    const response = await api.post<TransactionResponse>('/unwrap', { amount });
    return response.data;
  },

  getAuditLogs: async (): Promise<{ logs: AuditLogEntry[] }> => {
    const response = await api.get<{ logs: AuditLogEntry[] }>('/audit');
    return response.data;
  },

  // Policy API
  getPolicies: async (): Promise<{ policies: Policy[] }> => {
    const response = await api.get<{ policies: Policy[] }>('/policies');
    return response.data;
  },

  updatePolicies: async (policies: Policy[]): Promise<{ updated: boolean; policies: Policy[] }> => {
    const response = await api.post<{ updated: boolean; policies: Policy[] }>('/policies', { policies });
    return response.data;
  },

  simulate: async (to: string, amount: string): Promise<{ decision: PolicyDecision }> => {
    const response = await api.post<{ decision: PolicyDecision }>('/simulate', { to, amount });
    return response.data;
  },

  // QMS API
  getQMSState: async (): Promise<unknown> => {
    const response = await api.get('/qms');
    return response.data;
  },

  // ZK Proof API
  proveWealth: async (threshold: string, salt?: string): Promise<ProveWealthResponse> => {
    const response = await api.post<ProveWealthResponse>('/prove-wealth', { threshold, salt });
    return response.data;
  },

  verifyWealth: async (proofPackage: ProofPackage): Promise<VerifyWealthResponse> => {
    const response = await api.post<VerifyWealthResponse>('/verify-wealth', { proofPackage });
    return response.data;
  },
};
