import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { JobOccurrence } from '@/api';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface GanttChartProps {
  occurrences: JobOccurrence[];
  startTime: number;
  endTime: number;
  loading?: boolean;
  onTimeClick?: (timestamp: number) => void;
  onJobClick?: (jobId: number) => void;
}

export function GanttChart({ occurrences, startTime, endTime, loading, onTimeClick, onJobClick }: GanttChartProps) {
  const { t } = useTranslation();
  const duration = endTime - startTime;

  const jobs = useMemo(() => {
    const jobMap = new Map<number, { name: string; occurrences: number[] }>();
    occurrences.forEach((occ) => {
      if (!jobMap.has(occ.job_id)) {
        jobMap.set(occ.job_id, { name: occ.job_name, occurrences: [] });
      }
      jobMap.get(occ.job_id)!.occurrences.push(occ.occurrence_timestamp);
    });
    return Array.from(jobMap.entries()).sort((a, b) => a[1].name.localeCompare(b[1].name));
  }, [occurrences]);

  const hours = Array.from({ length: 25 }, (_, i) => i);

  if (loading) {
    return <div className="flex h-full items-center justify-center text-muted-foreground">{t('chart.loading')}</div>;
  }

  return (
    <Card className="flex flex-col h-full overflow-hidden">
      <div className="flex flex-1 flex-col overflow-auto min-h-0">
        <div className="min-w-[800px] flex-1 flex flex-col">
          {/* Header row with hours */}
          <div className="flex border-b sticky top-0 bg-card z-10">
            <div className="flex-1 flex">
              {hours.map((hour) => (
                <div key={hour} className="flex-1 text-[10px] text-muted-foreground p-1 border-r last:border-r-0 text-center">
                  {hour.toString().padStart(2, '0')}:00
                </div>
              ))}
            </div>
          </div>

          {/* Job rows */}
          <div className="flex-1 flex flex-col">
            {jobs.map(([id, job]) => (
              <div key={id} className="flex border-b last:border-b-0 hover:bg-muted/50 transition-colors">
                <div className="flex-1 relative h-10 flex">
                  {/* Hour grid cells */}
                  {hours.map((hour) => (
                    <div
                      key={hour}
                      className="flex-1 border-r last:border-r-0 h-full hover:bg-primary/10 transition-colors cursor-crosshair relative group/cell"
                      onClick={(e) => {
                        if (!onTimeClick || hour > 23) return;
                        const rect = e.currentTarget.getBoundingClientRect();
                        const x = e.clientX - rect.left;
                        const minute = Math.floor((x / rect.width) * 60);
                        const timestamp = startTime + (hour * 3600) + (minute * 60);
                        onTimeClick(timestamp);
                      }}
                    >
                      <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-popover text-popover-foreground text-[9px] px-1.5 py-0.5 rounded shadow-sm opacity-0 group-hover/cell:opacity-100 pointer-events-none whitespace-nowrap z-20 border">
                        {hour.toString().padStart(2, '0')}:XX
                      </div>
                    </div>
                  ))}

                  {/* Occurrence markers - floating over the grid */}
                  <div className="absolute inset-0 pointer-events-none">
                    {job.occurrences.map((timestamp, idx) => {
                      const position = ((timestamp - startTime) / duration) * 100;
                      const date = new Date(timestamp * 1000);
                      const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

                      return (
                        <div
                          key={idx}
                          className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-primary shadow-sm pointer-events-auto cursor-pointer hover:scale-150 hover:ring-2 hover:ring-primary/20 transition-all z-10"
                          style={{ left: `${position}%` }}
                          title={`${job.name} at ${timeStr}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onJobClick) onJobClick(id);
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}

            {/* Always visible creation row */}
            <div className="flex border-b last:border-b-0 hover:bg-muted/50 transition-colors group">
              <div
                className="flex-1 relative h-12 flex"
              >
                {hours.map((hour) => (
                  <div
                    key={hour}
                    className="flex-1 border-r last:border-r-0 h-full hover:bg-primary/10 transition-colors cursor-crosshair relative group/cell"
                    onClick={(e) => {
                      if (!onTimeClick || hour > 23) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const x = e.clientX - rect.left;
                      const minute = Math.floor((x / rect.width) * 60);
                      const timestamp = startTime + (hour * 3600) + (minute * 60);
                      onTimeClick(timestamp);
                    }}
                  >
                    <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-popover text-popover-foreground text-[9px] px-1.5 py-0.5 rounded shadow-sm opacity-0 group-hover/cell:opacity-100 pointer-events-none whitespace-nowrap z-20 border">
                      {t('chart.new_at', { time: `${hour.toString().padStart(2, '0')}:XX` })}
                    </div>
                  </div>
                ))}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-40 group-hover:opacity-0 transition-opacity">
                  <span className="text-[10px] text-primary font-medium bg-primary/5 px-2 py-0.5 rounded border border-primary/10">
                    {t('chart.click_to_schedule')}
                  </span>
                </div>
              </div>
            </div>

            {jobs.length === 0 && (
              <div className="flex-1 flex flex-col items-center justify-center p-12 text-muted-foreground bg-muted/5 border-dashed border-2 m-4 rounded-lg">
                <p className="text-sm">{t('chart.no_occurrences')}</p>
                <p className="text-xs opacity-60 mt-1">{t('chart.click_hint')}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
