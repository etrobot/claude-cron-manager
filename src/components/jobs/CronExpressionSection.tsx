import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

interface CronExpressionSectionProps {
  cronExpression: string;
  onCronChange: (value: string) => void;
  isValidCron: boolean | null;
  cronError: string | null;
  nextRuns: Array<{ datetime: string; relative: string }>;
  onShowDayPicker: () => void;
}

export function CronExpressionSection({
  cronExpression,
  onCronChange,
  isValidCron,
  cronError,
  nextRuns,
  onShowDayPicker,
}: CronExpressionSectionProps) {
  const { t } = useTranslation();

  const presets = [
    { label: t('jobs.every_minute'), value: '* * * * *' },
    { label: t('jobs.every_15_minutes'), value: '*/15 * * * *' },
    { label: t('jobs.hourly'), value: '0 * * * *' },
    { label: t('jobs.every_6_hours'), value: '0 */6 * * *' },
  ];

  return (
    <div className="mt-6 space-y-3">
      <Label htmlFor="cron">{t('jobs.cron')}</Label>

      {/* Cron Input */}
      <div className="relative">
        <Input
          id="cron"
          value={cronExpression}
          onChange={(e) => onCronChange(e.target.value)}
          placeholder="* * * * *"
          required
          className={cn(
            'h-9 pr-8 font-mono',
            isValidCron === false ? 'border-destructive' : '',
            isValidCron === true ? 'border-emerald-500' : ''
          )}
        />
        {isValidCron !== null && (
          <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2">
            {isValidCron ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            ) : (
              <AlertCircle className="h-4 w-4 text-destructive" />
            )}
          </div>
        )}
      </div>

      {/* Validation Messages */}
      {cronError && <p className="text-xs text-destructive">{cronError}</p>}

      {/* Two columns: Presets and Next Runs */}
      <div className="grid grid-cols-2 gap-3">
        {/* Left: Presets */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">{t('jobs.quick_presets')}</p>
          <div className="flex flex-wrap gap-1.5">
            {presets.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => onCronChange(preset.value)}
                className={cn(
                  'rounded px-2 py-1.5 text-xs font-medium transition-colors',
                  cronExpression === preset.value
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-muted-foreground hover:text-foreground'
                )}
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              onClick={onShowDayPicker}
              className="rounded px-2 py-1.5 text-xs font-medium transition-colors bg-secondary text-muted-foreground hover:text-foreground"
            >
              {t('jobs.select_day_of_month')}
            </button>
          </div>
        </div>

        {/* Right: Next Runs */}
        <div className="space-y-2">
          {nextRuns.length > 0 ? (
            <>
              <p className="text-xs font-medium text-muted-foreground">{t('jobs.next_runs')}</p>
              <div className="rounded-lg bg-secondary/50 px-3 py-2 space-y-1">
                {nextRuns.map((run, i) => (
                  <p key={i} className="text-xs tabular-nums text-muted-foreground">
                    {run.datetime} <span className="opacity-50">({run.relative})</span>
                  </p>
                ))}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-full text-xs text-muted-foreground">
              {isValidCron === false ? t('jobs.invalid_cron') : t('jobs.enter_valid_cron')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
