// API抽象接口层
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

// Jobs API接口
export interface IJobsApi {
  listJobs(): Promise<Job[]>;
  createJob(job: CreateJobRequest): Promise<Job>;
  updateJob(id: number, job: UpdateJobRequest): Promise<Job>;
  deleteJob(id: number): Promise<void>;
  toggleJob(id: number): Promise<Job>;
  getJob(id: number): Promise<Job>;
  getJobOccurrences(startTimestamp: number, endTimestamp: number): Promise<JobOccurrence[]>;
  validateCommand(command: string): Promise<CommandValidation>;
  validateCron(expression: string): Promise<boolean>;
  getNextRuns(expression: string, count?: number): Promise<NextRun[]>;
  runJob(id: number): Promise<JobLog>;
  getLastJobLog(id: number): Promise<JobLog | null>;
}

// Settings API接口
export interface ISettingsApi {
  getSettings(): Promise<Settings>;
  updateSettings(settings: Settings): Promise<void>;
}

// Terminal API接口
export interface ITerminalApi {
  openTerminal(settingsPath: string): Promise<void>;
}

// Skills API接口
export interface ISkillsApi {
  listLocalSkills(): Promise<LocalSkill[]>;
  getClaudeSettings(): Promise<ClaudeSettings>;
  getMcpConfigPath(): Promise<string>;
  uninstallMcpTemplate(name: string): Promise<void>;
  updateMcpEnv(serverName: string, envKey: string, envValue: string): Promise<void>;
  openSkillsFolder(): Promise<void>;
  openClaudeFolder(): Promise<void>;
}

// 完整的API接口
export interface IApi {
  jobs: IJobsApi;
  settings: ISettingsApi;
  terminal: ITerminalApi;
  skills: ISkillsApi;
}
