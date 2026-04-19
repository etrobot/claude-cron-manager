import { useState, useEffect } from 'react';
import { jobsApi, settingsApi } from '@/api';

export function useJobForm(open: boolean, jobId?: number, initialCron?: string) {
  const [name, setName] = useState('');
  const [cronExpression, setCronExpression] = useState('* * * * *');
  const [command, setCommand] = useState('');
  const [description, setDescription] = useState('');
  const [isEnabled, setIsEnabled] = useState(true);
  const [loading, setLoading] = useState(false);
  const [useClaude, setUseClaude] = useState(false);
  const [selectedModel, setSelectedModel] = useState('');
  const [availableModels, setAvailableModels] = useState<string[]>([]);

  useEffect(() => {
    if (open) {
      // Fetch settings to get available models
      const fetchSettings = async () => {
        try {
          const settings = await settingsApi.getSettings();
          const models: string[] = [];
          
          if (settings.env.ANTHROPIC_DEFAULT_HAIKU_MODEL) {
            models.push(settings.env.ANTHROPIC_DEFAULT_HAIKU_MODEL);
          }
          if (settings.env.ANTHROPIC_DEFAULT_SONNET_MODEL) {
            models.push(settings.env.ANTHROPIC_DEFAULT_SONNET_MODEL);
          }
          if (settings.env.ANTHROPIC_DEFAULT_OPUS_MODEL) {
            models.push(settings.env.ANTHROPIC_DEFAULT_OPUS_MODEL);
          }
          if (settings.env.ANTHROPIC_MODEL) {
            models.push(settings.env.ANTHROPIC_MODEL);
          }
          
          const uniqueModels = Array.from(new Set(models));
          setAvailableModels(uniqueModels);
          
          if (uniqueModels.length > 0 && !selectedModel) {
            setSelectedModel(settings.env.ANTHROPIC_MODEL || uniqueModels[0]);
          }
        } catch (error) {
          console.error('Failed to fetch settings:', error);
        }
      };
      fetchSettings();

      if (jobId) {
        const fetchJob = async () => {
          try {
            const job = await jobsApi.getJob(jobId);
            setName(job.name);
            setCronExpression(job.cron_expression);

            if (job.command.includes('claude --dangerously-skip-permissions')) {
              setUseClaude(true);
              const modelMatch = job.command.match(/ANTHROPIC_MODEL=([^\s]+)/);
              if (modelMatch) {
                setSelectedModel(modelMatch[1]);
              }
              const promptMatch = job.command.match(/claude --dangerously-skip-permissions\s+"([^"]+)"/);
              if (promptMatch) {
                setCommand(promptMatch[1]);
              }
            } else {
              setUseClaude(false);
              setCommand(job.command);
            }

            setDescription(job.description);
            setIsEnabled(job.is_enabled);
          } catch (error) {
            console.error('Failed to fetch job:', error);
          }
        };
        fetchJob();
      } else {
        setName('');
        setCronExpression(initialCron || '* * * * *');
        setCommand('');
        setDescription('');
        setIsEnabled(true);
        setUseClaude(false);
        setSelectedModel('');
      }
    }
  }, [open, jobId, initialCron]);

  return {
    name,
    setName,
    cronExpression,
    setCronExpression,
    command,
    setCommand,
    description,
    setDescription,
    isEnabled,
    setIsEnabled,
    loading,
    setLoading,
    useClaude,
    setUseClaude,
    selectedModel,
    setSelectedModel,
    availableModels,
  };
}
