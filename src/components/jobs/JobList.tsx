import { useTranslation } from 'react-i18next';
import { Job } from '@/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Trash2, Play, Clock } from 'lucide-react';

interface JobListProps {
  jobs: Job[];
  onRefresh: () => void;
}

export function JobList({ jobs, onRefresh }: JobListProps) {
  const { t } = useTranslation();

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
                {job.next_run && (
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {t('common.next_run_prefix', { defaultValue: 'Next: ' })}{job.next_run}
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
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleDelete(job.id)}
                title={t('common.delete')}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
