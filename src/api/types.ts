// API类型定义

export interface Job {
  id: number;
  name: string;
  cron_expression: string;
  command: string;
  description: string;
  is_enabled: boolean;
  tags: string[];
  created_at: string;
  updated_at: string;
  next_run?: string;
}

export interface JobOccurrence {
  job_id: number;
  job_name: string;
  occurrence_timestamp: number;
  is_enabled: boolean;
}

export interface JobLog {
  id: number;
  job_id: number;
  status: 'running' | 'success' | 'failed';
  exit_code?: number;
  output: string;
  started_at: string;
  finished_at?: string;
}

export interface CreateJobRequest {
  name: string;
  cron_expression: string;
  command: string;
  description?: string;
  is_enabled?: boolean;
  tags?: string[];
}

export interface UpdateJobRequest {
  name?: string;
  cron_expression?: string;
  command?: string;
  description?: string;
  is_enabled?: boolean;
  tags?: string[];
}

export interface Settings {
  env: {
    ENABLE_TOOL_SEARCH?: string;
    ANTHROPIC_BASE_URL?: string;
    ANTHROPIC_AUTH_TOKEN?: string;
    CLAUDE_CODE_ATTRIBUTION_HEADER?: string;
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC?: string;
    CLAUDE_CODE_DISABLE_TERMINAL_TITLE?: string;
    ANTHROPIC_MODEL?: string;
    ANTHROPIC_DEFAULT_HAIKU_MODEL?: string;
    ANTHROPIC_DEFAULT_SONNET_MODEL?: string;
    ANTHROPIC_DEFAULT_OPUS_MODEL?: string;
    [key: string]: string | undefined;
  };
  skipDangerousModePermissionPrompt?: boolean;
}

export interface NextRun {
  datetime: string;
  relative: string;
}

export interface CommandValidation {
  executable_found: boolean;
  executable_path?: string;
  warnings: string[];
}

export interface MarketplaceMeta {
  source_id?: string;
  source_name?: string;
  author?: string;
  downloads?: number;
  template_path?: string;
}

export interface LocalSkill {
  name: string;
  path: string;
  description?: string;
  content: string;
  marketplace?: MarketplaceMeta;
}

export interface McpServer {
  name: string;
  type?: string;
  url?: string;
  command?: string;
  args?: string[];
  description?: string;
  env: Record<string, string>;
}

export interface ClaudeSettings {
  mcp_servers?: McpServer[];
}
