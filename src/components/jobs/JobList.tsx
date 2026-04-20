import { useTranslation } from 'react-i18next';
import { Job } from '@/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Trash2, Play, Clock, CheckCircle2, XCircle, Loader2, ChevronDown, ChevronUp } from 'lucide-react';
import { useState, useEffect } from 'react';
import { jobsApi, JobLog } from '@/api';
import { cn, formatRelativeTime, describeCronExpression } from '@/lib/utils';
import { Badge } from '../ui/badge';
import { toast } from 'sonner';

interface JobListProps {
  jobs: Job[];
  onRefresh: () => void;
}

export function JobList({ jobs, onRefresh }: JobListProps) {
  const { t, i18n } = useTranslation();
  const [lastLogs, setLastLogs] = useState<Record<number, JobLog | null>>({});
  const [expandedLogs, setExpandedLogs] = useState<Record<number, boolean>>({});
  const [runningJobs, setRunningJobs] = useState<Record<number, boolean>>({});

  useEffect(() => {
    const fetchLogs = async () => {
      const logs: Record<number, JobLog | null> = {};
      for (const job of jobs) {
        try {
          const log = await jobsApi.getLastJobLog(job.id);
          logs[job.id] = log;
        } catch (error) {
          console.error(`Failed to fetch log for job ${job.id}:`, error);
        }
      }
      setLastLogs(logs);
    };

    if (jobs.length > 0) {
      fetchLogs();
    }
  }, [jobs]);

  const handleToggle = async (id: number) => {
    try {
      const { jobsApi } = await import('@/api');
      await jobsApi.toggleJob(id);
      onRefresh();
    } catch (error) {
      console.error('Failed to toggle job:', error);
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm(t('jobs.confirm_delete'))) {
      try {
        const { jobsApi } = await import('@/api');
        await jobsApi.deleteJob(id);
        onRefresh();
      } catch (error) {
        console.error('Failed to delete job:', error);
      }
    }
  };
  const handleRunNow = async (id: number) => {
    try {
      setRunningJobs(prev => ({ ...prev, [id]: true }));
      toast.info(t('jobs.starting_job', { defaultValue: 'Starting job...' }));
      const result = await jobsApi.runJob(id);
      setLastLogs(prev => ({ ...prev, [id]: result }));
      
      if (result.status === 'success') {
        toast.success(t('jobs.run_success', { defaultValue: 'Job completed successfully' }));
      } else {
        toast.error(t('jobs.run_failed', { defaultValue: 'Job failed' }));
      }
    } catch (error) {
      console.error('Failed to run job:', error);
      toast.error(t('jobs.run_error', { defaultValue: 'An error occurred while running the job' }));
    } finally {
      setRunningJobs(prev => ({ ...prev, [id]: false }));
    }
  };

  const toggleExpand = (id: number) => {
    setExpandedLogs(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const getStatusIcon = (status?: string) => {
    switch (status) {
      case 'success': return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'failed': return <XCircle className="h-4 w-4 text-red-500" />;
      case 'running': return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />;
      default: return null;
    }
  };

  if (jobs.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">{t('jobs.no_jobs')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {jobs.map((job) => (
        <Card key={job.id} className="p-4">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <Switch
                  checked={job.is_enabled}
                  onCheckedChange={() => handleToggle(job.id)}
                />
                <h3 className="font-semibold text-foreground">{job.name}</h3>

              </div>
              <p className="text-sm text-muted-foreground mt-1">{job.description}</p>
              <div className="flex items-center gap-4 mt-2 text-sm">
                <span className="font-mono bg-muted px-2 py-1 rounded">
                  {job.cron_expression}
                </span>
                <span className="text-xs text-muted-foreground">
                  {describeCronExpression(job.cron_expression, i18n.language === 'zh' ? 'zh' : 'en')}
                </span>
                {job.next_run && (
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {t('common.next_run_prefix', { defaultValue: 'Next: ' })}
                    {job.next_run}
                    <span className="text-xs text-muted-foreground/70">
                      ({formatRelativeTime(job.next_run, i18n.language === 'zh' ? 'zh' : 'en')})
                    </span>
                  </span>
                )}
              </div>
              <code className="block mt-2 text-sm bg-muted p-2 rounded overflow-x-auto">
                {job.command}
              </code>
              {job.tags.length > 0 && (
                <div className="flex gap-2 mt-2">
                  {job.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-xs bg-secondary px-2 py-1 rounded"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => handleRunNow(job.id)}
                  disabled={runningJobs[job.id]}
                  title={t('common.run_now', { defaultValue: 'Run Now' })}
                >
                  {runningJobs[job.id] ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Play className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDelete(job.id)}
                  title={t('common.delete')}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              {lastLogs[job.id] && (
                <div className="flex items-center gap-2">
                  <Badge 
                    variant="outline" 
                    className={cn(
                      "cursor-pointer hover:bg-muted font-normal text-xs py-0 h-6",
                      lastLogs[job.id]?.status === 'success' ? "border-green-500/50 text-green-600" : 
                      lastLogs[job.id]?.status === 'failed' ? "border-red-500/50 text-red-600" : 
                      "border-blue-500/50 text-blue-600"
                    )}
                    onClick={() => toggleExpand(job.id)}
                  >
                    {getStatusIcon(lastLogs[job.id]?.status)}
                    <span className="ml-1 uppercase">{lastLogs[job.id]?.status}</span>
                    {expandedLogs[job.id] ? <ChevronUp className="h-3 w-3 ml-1" /> : <ChevronDown className="h-3 w-3 ml-1" />}
                  </Badge>
                </div>
              )}
            </div>
          </div>

          {expandedLogs[job.id] && lastLogs[job.id] && (
            <div className="mt-4 pt-4 border-t border-border animate-in slide-in-from-top-2 duration-200">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-medium text-muted-foreground">
                  Last Execution: {lastLogs[job.id]?.started_at}
                  <span className="text-muted-foreground/70 ml-1">
                    ({formatRelativeTime(lastLogs[job.id]!.started_at, i18n.language === 'zh' ? 'zh' : 'en')})
                  </span>
                </span>
                {lastLogs[job.id]?.exit_code !== undefined && (
                  <span className="text-xs text-muted-foreground">
                    Exit Code: {lastLogs[job.id]?.exit_code}
                  </span>
                )}
              </div>
              <pre className="text-[10px] md:text-xs bg-zinc-950 text-zinc-300 p-3 rounded-md overflow-x-auto max-h-48 font-mono leading-relaxed">
                {lastLogs[job.id]?.output || 'No output recorded.'}
              </pre>
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}
