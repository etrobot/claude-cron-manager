import { useState, useEffect } from 'react';
import { jobsApi } from '@/api';

export function useCronValidation(cronExpression: string) {
  const [isValidCron, setIsValidCron] = useState<boolean | null>(null);
  const [cronError, setCronError] = useState<string | null>(null);
  const [nextRuns, setNextRuns] = useState<Array<{ datetime: string; relative: string }>>([]);

  useEffect(() => {
    if (!cronExpression) {
      setIsValidCron(null);
      setCronError(null);
      setNextRuns([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const valid = await jobsApi.validateCron(cronExpression);
        setIsValidCron(valid);
        setCronError(null);

        if (valid) {
          try {
            const runs = await jobsApi.getNextRuns(cronExpression, 5);
            setNextRuns(runs);
          } catch (err) {
            console.error('Failed to get next runs:', err);
            setNextRuns([]);
          }
        } else {
          setNextRuns([]);
        }
      } catch (error) {
        setIsValidCron(false);
        const errorMessage = error instanceof Error ? error.message : 'Invalid cron expression';
        setCronError(errorMessage);
        setNextRuns([]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [cronExpression]);

  return { isValidCron, cronError, nextRuns };
}
