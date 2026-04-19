// Tauri API实现
import { invoke } from '@tauri-apps/api/core';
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

// Safe invoke wrapper that handles errors
async function safeInvoke<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  try {
    return await invoke<T>(command, args);
  } catch (error) {
    console.error('Tauri invoke failed:', { command, args, error });
    throw error;
  }
}

export class TauriJobsApi implements IJobsApi {
  async listJobs(): Promise<Job[]> {
    return await safeInvoke<Job[]>('list_jobs');
  }

  async createJob(job: CreateJobRequest): Promise<Job> {
    return await safeInvoke<Job>('create_job', { job });
  }

  async updateJob(id: number, job: UpdateJobRequest): Promise<Job> {
    return await safeInvoke<Job>('update_job', { id, job });
  }

  async deleteJob(id: number): Promise<void> {
    return await safeInvoke<void>('delete_job', { id });
  }

  async toggleJob(id: number): Promise<Job> {
    return await safeInvoke<Job>('toggle_job', { id });
  }

  async getJob(id: number): Promise<Job> {
    return await safeInvoke<Job>('get_job', { id });
  }

  async getJobOccurrences(startTimestamp: number, endTimestamp: number): Promise<JobOccurrence[]> {
    return await safeInvoke<JobOccurrence[]>('get_job_occurrences', {
      startTimestamp,
      endTimestamp,
    });
  }

  async validateCommand(command: string): Promise<CommandValidation> {
    return await safeInvoke<CommandValidation>('validate_command', { command });
  }

  async validateCron(expression: string): Promise<boolean> {
    return await safeInvoke<boolean>('validate_cron', { expression });
  }

  async getNextRuns(expression: string, count: number = 5): Promise<NextRun[]> {
    return await safeInvoke<NextRun[]>('get_next_runs', { expression, count });
  }

  async runJob(id: number): Promise<JobLog> {
    return await safeInvoke<JobLog>('run_job', { id });
  }

  async getLastJobLog(id: number): Promise<JobLog | null> {
    return await safeInvoke<JobLog | null>('get_last_job_log', { id });
  }
}

export class TauriSettingsApi implements ISettingsApi {
  async getSettings(): Promise<Settings> {
    return await safeInvoke<Settings>('get_settings');
  }

  async updateSettings(settings: Settings): Promise<void> {
    return await safeInvoke<void>('update_settings', { settings });
  }
}

export class TauriTerminalApi implements ITerminalApi {
  async openTerminal(settingsPath: string): Promise<void> {
    return await safeInvoke<void>('open_terminal', { settingsPath });
  }
}

export class TauriSkillsApi implements ISkillsApi {
  async listLocalSkills(): Promise<LocalSkill[]> {
    return await safeInvoke<LocalSkill[]>('list_local_skills');
  }

  async getClaudeSettings(): Promise<ClaudeSettings> {
    return await safeInvoke<ClaudeSettings>('get_claude_settings');
  }

  async getMcpConfigPath(): Promise<string> {
    return await safeInvoke<string>('get_mcp_config_path');
  }

  async uninstallMcpTemplate(name: string): Promise<void> {
    return await safeInvoke<void>('uninstall_mcp_template', { name });
  }

  async updateMcpEnv(serverName: string, envKey: string, envValue: string): Promise<void> {
    return await safeInvoke<void>('update_mcp_env', { serverName, envKey, envValue });
  }

  async openSkillsFolder(): Promise<void> {
    return await safeInvoke<void>('open_skills_folder');
  }

  async openClaudeFolder(): Promise<void> {
    return await safeInvoke<void>('open_claude_folder');
  }
}
