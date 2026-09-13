/**
 * The WalletAgent Tool Shed — Unified Registry & Invocation Dispatcher
 *
 * Provides a standardized tool interface for:
 * - Autonomous LLM agent loops (Function Calling, Tool Use)
 * - Model Context Protocol (MCP) servers
 * - REST API endpoints (/agent/tools, /agent/tools/execute)
 * - CLI commands (agent-wallet tools, agent-wallet qms ...)
 *
 * @module tools
 */

import {
  AgentTool,
  ToolContext,
  OpenAIToolDefinition,
  AnthropicToolDefinition,
  MCPToolDefinition,
} from './types';
import { qmsCorrelateTool, qmsVerifyAuditLogTool, qmsAssessRiskTool } from './qmsTool';
import {
  walletBalanceTool,
  walletAddressTool,
  walletTransferTool,
  walletSimulateTool,
  walletWrapTool,
  walletUnwrapTool,
} from './walletTools';

export * from './types';
export * from './qmsTool';
export * from './walletTools';

/**
 * Registry of all available tools in the WalletAgent Shed
 */
export const toolShed: Record<string, AgentTool> = {
  // QMS Anti-Tamper & Evidence Integrity Tools
  qms_correlate: qmsCorrelateTool,
  qms_verify_audit_log: qmsVerifyAuditLogTool,
  qms_assess_risk: qmsAssessRiskTool,

  // EVM Wallet & Policy Tools
  wallet_balance: walletBalanceTool,
  wallet_address: walletAddressTool,
  wallet_transfer: walletTransferTool,
  wallet_simulate: walletSimulateTool,
  wallet_wrap: walletWrapTool,
  wallet_unwrap: walletUnwrapTool,
};

/**
 * Returns list of all tools in the shed
 */
export function listTools(): AgentTool[] {
  return Object.values(toolShed);
}

/**
 * Retrieves a tool by its exact registered name
 */
export function getTool(name: string): AgentTool | undefined {
  return toolShed[name];
}

/**
 * Converts an AgentTool into OpenAI Function Calling format
 */
export function toOpenAIFunction(tool: AgentTool): OpenAIToolDefinition {
  return {
    type: 'function',
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    },
  };
}

/**
 * Converts an AgentTool into Anthropic Tool Use format
 */
export function toAnthropicTool(tool: AgentTool): AnthropicToolDefinition {
  return {
    name: tool.name,
    description: tool.description,
    input_schema: tool.parameters,
  };
}

/**
 * Converts an AgentTool into Model Context Protocol (MCP) format
 */
export function toMCPTool(tool: AgentTool): MCPToolDefinition {
  return {
    name: tool.name,
    description: tool.description,
    inputSchema: tool.parameters,
  };
}

/**
 * Formats all tool definitions according to target LLM or protocol framework
 */
export function getToolDefinitions(format: 'openai' | 'anthropic' | 'mcp' | 'native' = 'native') {
  const tools = listTools();
  switch (format) {
    case 'openai':
      return tools.map(toOpenAIFunction);
    case 'anthropic':
      return tools.map(toAnthropicTool);
    case 'mcp':
      return tools.map(toMCPTool);
    case 'native':
    default:
      return tools.map((t) => ({
        name: t.name,
        description: t.description,
        category: t.category,
        parameters: t.parameters,
      }));
  }
}

/**
 * Standard tool execution dispatcher. Validates required parameters and invokes the handler.
 */
export async function executeTool(
  toolName: string,
  parameters: Record<string, unknown> = {},
  context?: ToolContext,
): Promise<{ success: boolean; result?: unknown; error?: string }> {
  const tool = getTool(toolName);
  if (!tool) {
    return {
      success: false,
      error: `Tool "${toolName}" not found in WalletAgent shed. Available tools: ${Object.keys(toolShed).join(', ')}`,
    };
  }

  // Validate required parameters if specified in schema
  const required = tool.parameters.required || [];
  for (const field of required) {
    if (parameters[field] === undefined || parameters[field] === null) {
      return {
        success: false,
        error: `Missing required parameter "${field}" for tool "${toolName}".`,
      };
    }
  }

  try {
    const result = await tool.handler(parameters, context);
    return {
      success: true,
      result,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || String(err),
    };
  }
}
