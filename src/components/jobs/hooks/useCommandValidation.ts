import { useState, useEffect } from 'react';
import { jobsApi } from '@/api';

export function useCommandValidation(command: string, useClaude: boolean) {
  const [isValidCommand, setIsValidCommand] = useState<boolean | null>(null);
  const [commandWarnings, setCommandWarnings] = useState<string[]>([]);

  useEffect(() => {
    const cmdToValidate = useClaude ? 'claude' : command;
    if (!cmdToValidate.trim()) {
      setIsValidCommand(null);
      setCommandWarnings([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const validation = await jobsApi.validateCommand(cmdToValidate);
        setIsValidCommand(validation.executable_found);
        setCommandWarnings(validation.warnings);
      } catch (error) {
        console.error('Failed to validate command:', error);
        setIsValidCommand(false);
        setCommandWarnings([]);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [command, useClaude]);

  return { isValidCommand, commandWarnings };
}
