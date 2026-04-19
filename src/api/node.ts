// Node.js HTTP API实现 - 用于开发环境 (pnpm dev)
import type {
  Job,
  JobOccurrence,
  JobLog,
  CreateJobRequest,
  UpdateJobRequest,
  Settings,
  NextRun,
  CommandValidation,
  LocalSkill,
  ClaudeSettings,
} from './types';
import type { IJobsApi, ISettingsApi, ITerminalApi, ISkillsApi } from './interface';

const API_BASE_URL = 'http://localhost:8787/api';

// HTTP request helper
async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const options: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
    },
  };

  if (body !== undefined) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

export class NodeJobsApi implements IJobsApi {
  async listJobs(): Promise<Job[]> {
    return request<Job[]>('GET', '/jobs');
  }

  async createJob(job: CreateJobRequest): Promise<Job> {
    return request<Job>('POST', '/jobs', job);
  }

  async updateJob(id: number, job: UpdateJobRequest): Promise<Job> {
    return request<Job>('PUT', `/jobs/${id}`, job);
  }

  async deleteJob(id: number): Promise<void> {
    await request<void>('DELETE', `/jobs/${id}`);
  }

  async toggleJob(id: number): Promise<Job> {
    return request<Job>('POST', `/jobs/${id}/toggle`);
  }

  async getJob(id: number): Promise<Job> {
    return request<Job>('GET', `/jobs/${id}`);
  }

  async getJobOccurrences(startTimestamp: number, endTimestamp: number): Promise<JobOccurrence[]> {
    return request<JobOccurrence[]>('GET', `/jobs/occurrences?startTimestamp=${startTimestamp}&endTimestamp=${endTimestamp}`);
  }

  async validateCommand(command: string): Promise<CommandValidation> {
    return request<CommandValidation>('POST', '/jobs/validate-command', { command });
  }

  async validateCron(expression: string): Promise<boolean> {
    return request<boolean>('POST', '/jobs/validate-cron', { expression });
  }

  async getNextRuns(expression: string, count: number = 5): Promise<NextRun[]> {
    return request<NextRun[]>('POST', '/jobs/next-runs', { expression, count });
  }

  async runJob(id: number): Promise<JobLog> {
    return request<JobLog>('POST', `/jobs/${id}/run`);
  }

  async getLastJobLog(id: number): Promise<JobLog | null> {
    return request<JobLog | null>('GET', `/jobs/${id}/last-log`);
  }
}

export class NodeSettingsApi implements ISettingsApi {
  async getSettings(): Promise<Settings> {
    return request<Settings>('GET', '/settings');
  }

  async updateSettings(settings: Settings): Promise<void> {
    await request<void>('PUT', '/settings', settings);
  }
}

export class NodeTerminalApi implements ITerminalApi {
  async openTerminal(settingsPath: string): Promise<void> {
    await request<void>('POST', '/terminal/open', { settingsPath });
  }
}

export class NodeSkillsApi implements ISkillsApi {
  async listLocalSkills(): Promise<LocalSkill[]> {
    return request<LocalSkill[]>('GET', '/skills');
  }

  async getClaudeSettings(): Promise<ClaudeSettings> {
    return request<ClaudeSettings>('GET', '/skills/claude-settings');
  }

  async getMcpConfigPath(): Promise<string> {
    const result = await request<string>('GET', '/skills/mcp-config-path');
    return result;
  }

  async uninstallMcpTemplate(name: string): Promise<void> {
    await request<void>('DELETE', `/skills/mcp/${name}`);
  }

  async updateMcpEnv(serverName: string, envKey: string, envValue: string): Promise<void> {
    await request<void>('PUT', `/skills/mcp/${serverName}/env`, { envKey, envValue });
  }

  async openSkillsFolder(): Promise<void> {
    await request<void>('POST', '/skills/open-skills-folder');
  }

  async openClaudeFolder(): Promise<void> {
    await request<void>('POST', '/skills/open-claude-folder');
  }
}
