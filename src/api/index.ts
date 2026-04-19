import { invoke } from '@tauri-apps/api/core';
import { useState, useEffect } from 'react';

// Check if we're running in Tauri environment
// Tauri v2 uses window.__TAURI_INTERNALS__
const isTauri = typeof window !== 'undefined' && (
  '__TAURI__' in window || 
  '__TAURI_INTERNALS__' in window ||
  '__TAURI_INVOKE__' in window
);

// Safe invoke wrapper that handles non-Tauri environments
async function safeInvoke<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  try {
    return await invoke<T>(command, args);
  } catch (error) {
    console.error('Tauri invoke failed:', { command, args, error });
    throw error;
  }
}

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

export const jobsApi = {
  listJobs: async (): Promise<Job[]> => {
    return await safeInvoke<Job[]>('list_jobs');
  },

  createJob: async (job: CreateJobRequest): Promise<Job> => {
    return await safeInvoke<Job>('create_job', { job });
  },

  updateJob: async (id: number, job: UpdateJobRequest): Promise<Job> => {
    return await safeInvoke<Job>('update_job', { id, job });
  },

  deleteJob: async (id: number): Promise<void> => {
    return await safeInvoke<void>('delete_job', { id });
  },

  toggleJob: async (id: number): Promise<Job> => {
    return await safeInvoke<Job>('toggle_job', { id });
  },

  getJob: async (id: number): Promise<Job> => {
    return await safeInvoke<Job>('get_job', { id });
  },

  getJobOccurrences: async (startTimestamp: number, endTimestamp: number): Promise<JobOccurrence[]> => {
    return await safeInvoke<JobOccurrence[]>('get_job_occurrences', {
      startTimestamp,
      endTimestamp,
    });
  },

  validateCommand: async (command: string): Promise<CommandValidation> => {
    return await safeInvoke<CommandValidation>('validate_command', { command });
  },

  validateCron: async (expression: string): Promise<boolean> => {
    return await safeInvoke<boolean>('validate_cron', { expression });
  },

  getNextRuns: async (expression: string, count: number = 5): Promise<NextRun[]> => {
    return await safeInvoke<NextRun[]>('get_next_runs', { expression, count });
  },

  runJob: async (id: number): Promise<JobLog> => {
    return await safeInvoke<JobLog>('run_job', { id });
  },

  getLastJobLog: async (id: number): Promise<JobLog | null> => {
    return await safeInvoke<JobLog | null>('get_last_job_log', { id });
  },
};

export const settingsApi = {
  getSettings: async (): Promise<Settings> => {
    return await safeInvoke<Settings>('get_settings');
  },

  updateSettings: async (settings: Settings): Promise<void> => {
    return await safeInvoke<void>('update_settings', { settings });
  },
};

export const terminalApi = {
  openTerminal: async (settingsPath: string): Promise<void> => {
    return await safeInvoke<void>('open_terminal', { settingsPath });
  },
};

export const useJobs = () => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await jobsApi.listJobs();
      setJobs(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch jobs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  return { jobs, loading, error, refetch: fetchJobs };
};

export const useJobOccurrences = (startTime: number, endTime: number) => {
  const [occurrences, setOccurrences] = useState<JobOccurrence[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOccurrences = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await jobsApi.getJobOccurrences(startTime, endTime);
      setOccurrences(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch occurrences');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOccurrences();
  }, [startTime, endTime]);

  return { occurrences, loading, error, refetch: fetchOccurrences };
};

export const useSettings = () => {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await settingsApi.getSettings();
      setSettings(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  return { settings, loading, error, refetch: fetchSettings };
};
