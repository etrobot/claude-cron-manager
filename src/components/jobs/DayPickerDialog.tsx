import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { jobsApi } from '@/api';

interface DayPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApply: (cronExpression: string) => void;
}

export function DayPickerDialog({ open, onOpenChange, onApply }: DayPickerDialogProps) {
  const { t } = useTranslation();
  const [dayOfMonth, setDayOfMonth] = useState<number>(1);
  const [allJobs, setAllJobs] = useState<any[]>([]);

  useEffect(() => {
    if (open) {
      const fetchJobs = async () => {
        try {
          const jobs = await jobsApi.listJobs();
          setAllJobs(jobs);
        } catch (error) {
          console.error('Failed to fetch jobs:', error);
        }
      };
      fetchJobs();
    }
  }, [open]);

  const getDaysWithJobs = (): Set<number> => {
    const days = new Set<number>();
    allJobs.forEach((job) => {
      const parts = job.cron_expression.split(' ');
      if (parts.length >= 5) {
        const dayPart = parts[2];
        if (/^\d+$/.test(dayPart)) {
          const day = parseInt(dayPart);
          if (day >= 1 && day <= 31) {
            days.add(day);
          }
        }
      }
    });
    return days;
  };

  const generateCalendar = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysWithJobs = getDaysWithJobs();

    const calendar: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) {
      calendar.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      calendar.push(day);
    }

    return { calendar, daysWithJobs };
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[380px]">
        <DialogHeader>
          <DialogTitle className="text-base">{t('calendar.select_day')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-3">
          {/* Calendar Preview */}
          <div className="rounded-lg border border-border bg-secondary/30 p-3">
            <div className="mb-2 text-center text-xs font-medium text-muted-foreground">
              {t('calendar.visual_demo')}
            </div>
            <div className="grid grid-cols-7 gap-0.5">
              {(t('calendar.weekdays', { returnObjects: true }) as string[]).map((day, idx) => (
                <div
                  key={idx}
                  className="text-center text-[10px] font-medium text-muted-foreground py-0.5"
                >
                  {day.charAt(0)}
                </div>
              ))}
              {(() => {
                const { calendar, daysWithJobs } = generateCalendar();
                return calendar.map((day, index) => {
                  const isSelected = day === dayOfMonth;

                  return (
                    <div
                      key={index}
                      className={cn(
                        'relative aspect-square flex items-center justify-center text-xs rounded',
                        day === null ? '' : 'cursor-pointer',
                        day !== null && !isSelected ? 'hover:bg-secondary/50' : '',
                        isSelected ? 'bg-primary text-primary-foreground font-medium' : ''
                      )}
                      onClick={() => {
                        if (day !== null) {
                          setDayOfMonth(day);
                        }
                      }}
                    >
                      {day !== null && (
                        <>
                          <span>{day}</span>
                          {daysWithJobs.has(day) && (
                            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0.5 h-0.5 rounded-full bg-orange-500" />
                          )}
                        </>
                      )}
                    </div>
                  );
                });
              })()}
            </div>
          </div>

          {/* Manual Input */}
          <div className="space-y-1.5">
            <Label htmlFor="dayOfMonth" className="text-xs">
              {t('calendar.day_of_month')}
            </Label>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-8 w-8 shrink-0"
                onClick={() => {
                  if (dayOfMonth > 1) {
                    setDayOfMonth(dayOfMonth - 1);
                  }
                }}
                disabled={dayOfMonth <= 1}
              >
                <span className="text-lg">←</span>
              </Button>
              <Input
                id="dayOfMonth"
                type="text"
                inputMode="numeric"
                value={dayOfMonth}
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  if (!isNaN(val) && val >= 1 && val <= 31) {
                    setDayOfMonth(val);
                  }
                }}
                onBlur={(e) => {
                  const val = parseInt(e.target.value);
                  if (isNaN(val) || val < 1) {
                    setDayOfMonth(1);
                  } else if (val > 31) {
                    setDayOfMonth(31);
                  }
                }}
                className="h-8 text-sm text-center"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-8 w-8 shrink-0"
                onClick={() => {
                  if (dayOfMonth < 31) {
                    setDayOfMonth(dayOfMonth + 1);
                  }
                }}
                disabled={dayOfMonth >= 31}
              >
                <span className="text-lg">→</span>
              </Button>
            </div>
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} size="sm">
            {t('common.cancel')}
          </Button>
          <Button
            type="button"
            onClick={() => {
              onApply(`0 0 ${dayOfMonth} * *`);
              onOpenChange(false);
            }}
            size="sm"
          >
            {t('common.apply')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
