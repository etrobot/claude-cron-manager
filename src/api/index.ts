import { useState, useEffect } from 'react';
import {
  TauriJobsApi,
  TauriSettingsApi,
  TauriTerminalApi,
  TauriSkillsApi,
} from './tauri';
import {
  NodeJobsApi,
  NodeSettingsApi,
  NodeTerminalApi,
  NodeSkillsApi,
} from './node';
import type { IJobsApi, ISettingsApi, ITerminalApi, ISkillsApi } from './interface';
import type { Job, JobOccurrence, Settings } from './types';

// Re-export all types
export * from './types';
export * from './interface';

// Check if we're running in Tauri environment
// Tauri v2 uses window.__TAURI_INTERNALS__
export const isTauri = typeof window !== 'undefined' && (
  '__TAURI__' in window ||
  '__TAURI_INTERNALS__' in window ||
  '__TAURI_INVOKE__' in window
);

console.log('[API] Environment:', isTauri ? 'Tauri' : 'Node Server');

// Create API instances based on environment
const jobsApiInstance: IJobsApi = isTauri ? new TauriJobsApi() : new NodeJobsApi();
const settingsApiInstance: ISettingsApi = isTauri ? new TauriSettingsApi() : new NodeSettingsApi();
const terminalApiInstance: ITerminalApi = isTauri ? new TauriTerminalApi() : new NodeTerminalApi();
const skillsApiInstance: ISkillsApi = isTauri ? new TauriSkillsApi() : new NodeSkillsApi();

// Export API objects with the same interface as before (for backward compatibility)
export const jobsApi = {
  listJobs: (...args: Parameters<IJobsApi['listJobs']>) => jobsApiInstance.listJobs(...args),
  createJob: (...args: Parameters<IJobsApi['createJob']>) => jobsApiInstance.createJob(...args),
  updateJob: (...args: Parameters<IJobsApi['updateJob']>) => jobsApiInstance.updateJob(...args),
  deleteJob: (...args: Parameters<IJobsApi['deleteJob']>) => jobsApiInstance.deleteJob(...args),
  toggleJob: (...args: Parameters<IJobsApi['toggleJob']>) => jobsApiInstance.toggleJob(...args),
  getJob: (...args: Parameters<IJobsApi['getJob']>) => jobsApiInstance.getJob(...args),
  getJobOccurrences: (...args: Parameters<IJobsApi['getJobOccurrences']>) => jobsApiInstance.getJobOccurrences(...args),
  validateCommand: (...args: Parameters<IJobsApi['validateCommand']>) => jobsApiInstance.validateCommand(...args),
  validateCron: (...args: Parameters<IJobsApi['validateCron']>) => jobsApiInstance.validateCron(...args),
  getNextRuns: (...args: Parameters<IJobsApi['getNextRuns']>) => jobsApiInstance.getNextRuns(...args),
  runJob: (...args: Parameters<IJobsApi['runJob']>) => jobsApiInstance.runJob(...args),
  getLastJobLog: (...args: Parameters<IJobsApi['getLastJobLog']>) => jobsApiInstance.getLastJobLog(...args),
};

export const settingsApi = {
  getSettings: (...args: Parameters<ISettingsApi['getSettings']>) => settingsApiInstance.getSettings(...args),
  updateSettings: (...args: Parameters<ISettingsApi['updateSettings']>) => settingsApiInstance.updateSettings(...args),
};

export const terminalApi = {
  openTerminal: (...args: Parameters<ITerminalApi['openTerminal']>) => terminalApiInstance.openTerminal(...args),
};

export const skillsApi = {
  listLocalSkills: (...args: Parameters<ISkillsApi['listLocalSkills']>) => skillsApiInstance.listLocalSkills(...args),
  getClaudeSettings: (...args: Parameters<ISkillsApi['getClaudeSettings']>) => skillsApiInstance.getClaudeSettings(...args),
  getMcpConfigPath: (...args: Parameters<ISkillsApi['getMcpConfigPath']>) => skillsApiInstance.getMcpConfigPath(...args),
  uninstallMcpTemplate: (...args: Parameters<ISkillsApi['uninstallMcpTemplate']>) => skillsApiInstance.uninstallMcpTemplate(...args),
  updateMcpEnv: (...args: Parameters<ISkillsApi['updateMcpEnv']>) => skillsApiInstance.updateMcpEnv(...args),
  openSkillsFolder: (...args: Parameters<ISkillsApi['openSkillsFolder']>) => skillsApiInstance.openSkillsFolder(...args),
  openClaudeFolder: (...args: Parameters<ISkillsApi['openClaudeFolder']>) => skillsApiInstance.openClaudeFolder(...args),
};

// Also export raw instances for advanced use
export { jobsApiInstance, settingsApiInstance, terminalApiInstance, skillsApiInstance };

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
