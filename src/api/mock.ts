// Mock API实现 - 用于开发环境 (pnpm dev)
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

// 模拟数据存储
const mockJobs: Job[] = [
  {
    id: 1,
    name: '每日备份',
    cron_expression: '0 2 * * *',
    command: 'backup.sh /data',
    description: '每天凌晨2点备份数据',
    is_enabled: true,
    tags: ['backup', 'daily'],
    created_at: '2024-01-15 10:00:00',
    updated_at: '2024-01-15 10:00:00',
    next_run: '01-20 02:00',
  },
  {
    id: 2,
    name: '清理日志',
    cron_expression: '0 0 * * 0',
    command: 'cleanup_logs.sh',
    description: '每周日清理旧日志文件',
    is_enabled: false,
    tags: ['maintenance', 'weekly'],
    created_at: '2024-01-10 08:30:00',
    updated_at: '2024-01-18 14:20:00',
  },
  {
    id: 3,
    name: '发送报告',
    cron_expression: '0 9 1 * *',
    command: 'send_report.sh monthly',
    description: '每月1日上午9点发送报告',
    is_enabled: true,
    tags: ['report', 'monthly'],
    created_at: '2024-01-05 16:00:00',
    updated_at: '2024-01-05 16:00:00',
    next_run: '02-01 09:00',
  },
];

const mockSettings: Settings = {
  env: {
    ANTHROPIC_MODEL: 'claude-sonnet-4-20250514',
  },
  skipDangerousModePermissionPrompt: false,
};

const mockSkills: LocalSkill[] = [
  {
    name: 'git-workflow',
    path: '/home/user/.claude/skills/git-workflow/SKILL.md',
    description: 'Git workflow best practices',
    content: '---\ndescription: Git workflow best practices\n---\n\n# Git Workflow\n\nUse conventional commits...',
  },
  {
    name: 'code-review',
    path: '/home/user/.claude/skills/code-review/SKILL.md',
    description: 'Code review guidelines',
    content: '---\ndescription: Code review guidelines\n---\n\n# Code Review\n\nCheck for...',
  },
];

const mockClaudeSettings: ClaudeSettings = {
  mcp_servers: [
    {
      name: 'filesystem',
      type: 'stdio',
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-filesystem'],
      env: {},
    },
  ],
};

// 模拟延迟
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Cron解析器简化实现
function parseCron(expression: string): boolean {
  // 简化验证：基本格式检查
  const parts = expression.trim().split(/\s+/);
  if (parts.length !== 5) return false;
  return parts.every(part => {
    if (part === '*') return true;
    if (/^\d+$/.test(part)) return true;
    if (/^\d+-\d+$/.test(part)) return true;
    if (/^\*\/\d+$/.test(part)) return true;
    if (/^\d+,\d+/.test(part)) return true;
    return false;
  });
}

function getNextRunsFromCron(_expression: string, count: number = 5): NextRun[] {
  const now = new Date();
  const runs: NextRun[] = [];

  for (let i = 1; i <= count; i++) {
    const next = new Date(now.getTime() + i * 60 * 60 * 1000); // 每小时一个
    const datetime = next.toISOString().replace('T', ' ').slice(0, 19);
    const diff = next.getTime() - now.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const relative = hours < 24 ? `${hours}h` : `${Math.floor(hours / 24)}d`;
    runs.push({ datetime, relative });
  }

  return runs;
}

export class MockJobsApi implements IJobsApi {
  private jobs = [...mockJobs];
  private nextId = 4;
  private logs: Map<number, JobLog[]> = new Map();

  async listJobs(): Promise<Job[]> {
    await delay(200);
    return [...this.jobs];
  }

  async createJob(job: CreateJobRequest): Promise<Job> {
    await delay(300);
    const newJob: Job = {
      id: this.nextId++,
      name: job.name,
      cron_expression: job.cron_expression,
      command: job.command,
      description: job.description || '',
      is_enabled: job.is_enabled ?? true,
      tags: job.tags || [],
      created_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
      updated_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
    };
    this.jobs.unshift(newJob);
    return newJob;
  }

  async updateJob(id: number, job: UpdateJobRequest): Promise<Job> {
    await delay(300);
    const index = this.jobs.findIndex(j => j.id === id);
    if (index === -1) throw new Error(`Job ${id} not found`);

    const updated = { ...this.jobs[index] };
    if (job.name !== undefined) updated.name = job.name;
    if (job.cron_expression !== undefined) updated.cron_expression = job.cron_expression;
    if (job.command !== undefined) updated.command = job.command;
    if (job.description !== undefined) updated.description = job.description;
    if (job.is_enabled !== undefined) updated.is_enabled = job.is_enabled;
    if (job.tags !== undefined) updated.tags = job.tags;
    updated.updated_at = new Date().toISOString().replace('T', ' ').slice(0, 19);

    this.jobs[index] = updated;
    return updated;
  }

  async deleteJob(id: number): Promise<void> {
    await delay(200);
    const index = this.jobs.findIndex(j => j.id === id);
    if (index === -1) throw new Error(`Job ${id} not found`);
    this.jobs.splice(index, 1);
  }

  async toggleJob(id: number): Promise<Job> {
    await delay(200);
    const index = this.jobs.findIndex(j => j.id === id);
    if (index === -1) throw new Error(`Job ${id} not found`);

    this.jobs[index].is_enabled = !this.jobs[index].is_enabled;
    this.jobs[index].updated_at = new Date().toISOString().replace('T', ' ').slice(0, 19);
    return this.jobs[index];
  }

  async getJob(id: number): Promise<Job> {
    await delay(150);
    const job = this.jobs.find(j => j.id === id);
    if (!job) throw new Error(`Job ${id} not found`);
    return job;
  }

  async getJobOccurrences(startTimestamp: number, endTimestamp: number): Promise<JobOccurrence[]> {
    await delay(300);
    const occurrences: JobOccurrence[] = [];
    const start = new Date(startTimestamp * 1000);
    const end = new Date(endTimestamp * 1000);

    for (const job of this.jobs.filter(j => j.is_enabled)) {
      // 简化：每6小时生成一个事件
      let current = new Date(start);
      while (current <= end) {
        if (current.getTime() % (6 * 60 * 60 * 1000) < 60 * 1000) {
          occurrences.push({
            job_id: job.id,
            job_name: job.name,
            occurrence_timestamp: Math.floor(current.getTime() / 1000),
            is_enabled: job.is_enabled,
          });
        }
        current = new Date(current.getTime() + 60 * 60 * 1000);
      }
    }

    return occurrences.sort((a, b) => a.occurrence_timestamp - b.occurrence_timestamp);
  }

  async validateCommand(command: string): Promise<CommandValidation> {
    await delay(100);
    const warnings: string[] = [];
    const trimmed = command.trim();
    const executable = trimmed.split(/\s+/)[0] || '';

    let executable_found = false;
    let executable_path: string | undefined;

    if (!executable) {
      warnings.push('Empty command');
    } else if (executable.startsWith('/') || executable.startsWith('./')) {
      executable_found = true;
      executable_path = executable;
    } else {
      // 模拟PATH查找
      const commonCommands = ['sh', 'bash', 'python', 'python3', 'node', 'npm', 'npx', 'git', 'curl', 'wget', 'echo', 'cat', 'ls'];
      if (commonCommands.includes(executable)) {
        executable_found = true;
        executable_path = `/usr/bin/${executable}`;
      } else {
        warnings.push(`Command not found in PATH: ${executable}`);
      }
    }

    return { executable_found, executable_path, warnings };
  }

  async validateCron(expression: string): Promise<boolean> {
    await delay(50);
    return parseCron(expression);
  }

  async getNextRuns(expression: string, count: number = 5): Promise<NextRun[]> {
    await delay(100);
    if (!parseCron(expression)) return [];
    return getNextRunsFromCron(expression, count);
  }

  async runJob(id: number): Promise<JobLog> {
    await delay(1000);
    const job = this.jobs.find(j => j.id === id);
    if (!job) throw new Error(`Job ${id} not found`);

    const log: JobLog = {
      id: Date.now(),
      job_id: id,
      status: Math.random() > 0.3 ? 'success' : 'failed',
      exit_code: Math.random() > 0.3 ? 0 : 1,
      output: `Executing: ${job.command}\n[Mock] Command executed successfully\nExit code: ${Math.random() > 0.3 ? 0 : 1}`,
      started_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
      finished_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
    };

    const existing = this.logs.get(id) || [];
    existing.push(log);
    this.logs.set(id, existing);

    return log;
  }

  async getLastJobLog(id: number): Promise<JobLog | null> {
    await delay(150);
    const logs = this.logs.get(id) || [];
    return logs.length > 0 ? logs[logs.length - 1] : null;
  }
}

export class MockSettingsApi implements ISettingsApi {
  private settings = { ...mockSettings };

  async getSettings(): Promise<Settings> {
    await delay(150);
    return { ...this.settings };
  }

  async updateSettings(settings: Settings): Promise<void> {
    await delay(200);
    this.settings = { ...settings };
  }
}

export class MockTerminalApi implements ITerminalApi {
  async openTerminal(settingsPath: string): Promise<void> {
    await delay(300);
    console.log(`[Mock] Opening terminal at: ${settingsPath}`);
    // 在浏览器环境中，我们可以打开一个新的标签页
    if (typeof window !== 'undefined') {
      alert(`[Mock] Would open terminal at: ${settingsPath}`);
    }
  }
}

export class MockSkillsApi implements ISkillsApi {
  private skills = [...mockSkills];
  private claudeSettings = { ...mockClaudeSettings };

  async listLocalSkills(): Promise<LocalSkill[]> {
    await delay(200);
    return [...this.skills];
  }

  async getClaudeSettings(): Promise<ClaudeSettings> {
    await delay(150);
    return { ...this.claudeSettings };
  }

  async getMcpConfigPath(): Promise<string> {
    await delay(50);
    return '/home/user/.claude/settings.json';
  }

  async uninstallMcpTemplate(name: string): Promise<void> {
    await delay(200);
    if (this.claudeSettings.mcp_servers) {
      this.claudeSettings.mcp_servers = this.claudeSettings.mcp_servers.filter(s => s.name !== name);
    }
  }

  async updateMcpEnv(serverName: string, envKey: string, envValue: string): Promise<void> {
    await delay(150);
    const server = this.claudeSettings.mcp_servers?.find(s => s.name === serverName);
    if (server) {
      server.env[envKey] = envValue;
    }
  }

  async openSkillsFolder(): Promise<void> {
    await delay(200);
    console.log('[Mock] Opening skills folder');
    if (typeof window !== 'undefined') {
      alert('[Mock] Would open skills folder in file manager');
    }
  }

  async openClaudeFolder(): Promise<void> {
    await delay(200);
    console.log('[Mock] Opening Claude folder');
    if (typeof window !== 'undefined') {
      alert('[Mock] Would open Claude folder in file manager');
    }
  }
}
