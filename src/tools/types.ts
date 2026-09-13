/**
 * The WalletAgent Tool Shed — Types & Standard Contracts
 *
 * Defines the unified tool structure compatible with:
 * - OpenAI Function Calling
 * - Anthropic Tool Use
 * - Model Context Protocol (MCP)
 * - LangChain / Eliza / Autonomous Agent loops
 *
 * @module tools/types
 */

export interface ToolParameterProperty {
  type: string;
  description: string;
  enum?: string[];
  items?: Record<string, unknown>;
  properties?: Record<string, unknown>;
  default?: unknown;
}

export interface ToolParametersSchema {
  type: 'object';
  properties: Record<string, ToolParameterProperty>;
  required?: string[];
  additionalProperties?: boolean;
}

export interface ToolContext {
  walletPassword?: string;
  walletService?: any;
  auditService?: any;
  transactionService?: any;
  qmsSummarizer?: any;
}

export interface AgentTool<TParams = any, TResult = any> {
  name: string;
  description: string;
  category: 'qms' | 'wallet' | 'zk' | 'policy' | 'batch';
  parameters: ToolParametersSchema;
  handler: (params: TParams, context?: ToolContext) => Promise<TResult>;
}

/**
 * OpenAI Function Calling format
 */
export interface OpenAIToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: ToolParametersSchema;
  };
}

/**
 * Anthropic Tool Use format
 */
export interface AnthropicToolDefinition {
  name: string;
  description: string;
  input_schema: ToolParametersSchema;
}

/**
 * Model Context Protocol (MCP) format
 */
export interface MCPToolDefinition {
  name: string;
  description: string;
  inputSchema: ToolParametersSchema;
}
