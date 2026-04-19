import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerFooter } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { jobsApi, settingsApi } from '@/api';
import { Trash2 } from 'lucide-react';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { CommandSection } from './CommandSection';
import { CronExpressionSection } from './CronExpressionSection';
import { DayPickerDialog } from './DayPickerDialog';

interface JobFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  initialCron?: string;
  jobId?: number;
}

export function JobFormDialog({ open, onOpenChange, onSuccess, initialCron, jobId }: JobFormDialogProps) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [cronExpression, setCronExpression] = useState('* * * * *');
  const [command, setCommand] = useState('');
  const [workDir, setWorkDir] = useState('');
  const [description, setDescription] = useState('');
  const [isEnabled, setIsEnabled] = useState(true);
  const [isValidCron, setIsValidCron] = useState<boolean | null>(null);
  const [cronError, setCronError] = useState<string | null>(null);
  const [nextRuns, setNextRuns] = useState<Array<{ datetime: string; relative: string }>>([]);
  const [isValidCommand, setIsValidCommand] = useState<boolean | null>(null);
  const [commandWarnings, setCommandWarnings] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDayPicker, setShowDayPicker] = useState(false);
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
          
          // Collect all available models from settings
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
          
          // Remove duplicates
          const uniqueModels = Array.from(new Set(models));
          setAvailableModels(uniqueModels);
          
          // Set default model
          if (uniqueModels.length > 0 && !selectedModel) {
            setSelectedModel(settings.env.ANTHROPIC_MODEL || uniqueModels[0]);
          }
        } catch (error) {
          console.error('Failed to fetch settings:', error);
        }
      };
      fetchSettings();

      if (jobId) {
        // Fetch job details for editing
        const fetchJob = async () => {
          try {
            const job = await jobsApi.getJob(jobId);
            setName(job.name);
            setCronExpression(job.cron_expression);

            // Extract cd part if exists
            const cdMatch = job.command.match(/^cd\s+(.*?)(\s+&&|$)/);
            let actualCommand = job.command;
            
            if (cdMatch) {
              setWorkDir(cdMatch[1]);
              // Remove the cd part from what goes into the command input
              actualCommand = job.command.replace(/^cd\s+.*?\s+&&\s+/, '').replace(/^cd\s+.*?$/, '');
            } else {
              setWorkDir('');
            }

            // Check if it's a Claude command
            if (job.command.includes('claude --dangerously-skip-permissions')) {
              setUseClaude(true);
              // Extract model from ANTHROPIC_MODEL=xxx
              const modelMatch = job.command.match(/ANTHROPIC_MODEL=([^\s&]+)/);
              if (modelMatch) {
                setSelectedModel(modelMatch[1]);
              }

              // Extract prompt after the claude command
              const promptMatch = job.command.match(/claude --dangerously-skip-permissions(?:\s+"([^"]+)")?/);
              if (promptMatch) {
                const prompt = promptMatch[1] ? promptMatch[1].replace(/\\"/g, '"') : '';
                setCommand(prompt);
              }
            } else {
              setUseClaude(false);
              setCommand(actualCommand);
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
        setIsValidCron(null);
        setCronError(null);
        setNextRuns([]);
        setIsValidCommand(null);
        setCommandWarnings([]);
        setUseClaude(false);
        setSelectedModel('');
        setWorkDir('');
      }
    }
  }, [open, jobId, initialCron]);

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
        const errorMessage = error instanceof Error ? error.message : t('jobs.invalid_cron');
        setCronError(errorMessage);
        setNextRuns([]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [cronExpression, t]);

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

  const handleCronChange = (value: string) => {
    setCronExpression(value);
  };

  const handleCommandChange = (value: string) => {
    setCommand(value);
  };

  const handleBrowseFile = async () => {
    try {
      const selected = await openDialog({
        directory: true,
        multiple: false,
        title: t('jobs.browse_directory'),
      });
      
      if (selected && typeof selected === 'string') {
        setWorkDir(selected);
      }
    } catch (error) {
      console.error('Failed to browse directory:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const hasCommand = command.trim().length > 0;
    if (!name || !cronExpression || !hasCommand) {
      return;
    }

    setLoading(true);
    try {
      let finalCommand = command;
      const cdPrefix = workDir ? `cd ${workDir} && ` : '';

      if (useClaude) {
        // Build Claude command: cd ... && export ... && claude ... "prompt"
        const modelExport = `export ANTHROPIC_MODEL=${selectedModel}`;
        const claudeCmd = `claude --dangerously-skip-permissions "${command.replace(/"/g, '\\"')}"`;
        finalCommand = `${cdPrefix}${modelExport} && ${claudeCmd}`;
      } else if (workDir) {
        finalCommand = `${cdPrefix}${command}`;
      }

      const jobData = {
        name,
        cron_expression: cronExpression,
        command: finalCommand,
        description,
        is_enabled: isEnabled,
        tags: [],
      };

      if (jobId) {
        await jobsApi.updateJob(jobId, jobData);
      } else {
        await jobsApi.createJob(jobData);
      }
      onOpenChange(false);
      onSuccess();
    } catch (error) {
      console.error('Failed to save job:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!jobId) return;
    if (confirm(t('jobs.confirm_delete'))) {
      try {
        setLoading(true);
        await jobsApi.deleteJob(jobId);
        onOpenChange(false);
        onSuccess();
      } catch (error) {
        console.error('Failed to delete job:', error);
      } finally {
        setLoading(false);
      }
    }
  };

  const hasCommand = command.trim().length > 0;

  return (
    <>
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent side="right" className="h-full w-[500px]">
          <div className="flex h-full flex-col">
            <DrawerHeader className="border-b border-border px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <DrawerTitle>{jobId ? t('jobs.edit_job') : t('jobs.create_job')}</DrawerTitle>
                  <div className="flex items-center gap-2">
                    <Switch
                      id="enabled"
                      checked={isEnabled}
                      onCheckedChange={setIsEnabled}
                    />
                    <Label htmlFor="enabled" className="cursor-pointer text-sm text-muted-foreground">
                      {t('common.enabled')}
                    </Label>
                  </div>
                </div>
                {jobId && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={handleDelete}
                    className="text-destructive hover:bg-destructive/10"
                    title={t('common.delete')}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </DrawerHeader>

            <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto px-6 py-4">
                {/* Name and Description */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">{t('jobs.name')}</Label>
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t('jobs.job_name_placeholder')}
                      required
                      className="h-9"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">{t('jobs.description')}</Label>
                    <Input
                      id="description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder={t('jobs.job_desc_placeholder')}
                      className="h-9"
                    />
                  </div>
                </div>

                {/* Cron Expression Section */}
                <CronExpressionSection
                  cronExpression={cronExpression}
                  onCronChange={handleCronChange}
                  isValidCron={isValidCron}
                  cronError={cronError}
                  nextRuns={nextRuns}
                  onShowDayPicker={() => setShowDayPicker(true)}
                />

                {/* Command Section */}
                <CommandSection
                  command={command}
                  onCommandChange={handleCommandChange}
                  workDir={workDir}
                  onWorkDirChange={setWorkDir}
                  useClaude={useClaude}
                  onUseClaude={setUseClaude}
                  selectedModel={selectedModel}
                  onSelectModel={setSelectedModel}
                  availableModels={availableModels}
                  onBrowseDirectory={handleBrowseFile}
                  isValidCommand={isValidCommand}
                  commandWarnings={commandWarnings}
                />
              </div>

              <DrawerFooter className="border-t border-border px-6 py-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="flex-1"
                >
                  {t('common.cancel')}
                </Button>
                <Button
                  type="submit"
                  disabled={loading || isValidCron === false || !hasCommand}
                  className="flex-1"
                >
                  {loading ? t('common.saving') : jobId ? t('jobs.update_job') : t('jobs.create_job')}
                </Button>
              </DrawerFooter>
            </form>
          </div>
        </DrawerContent>
      </Drawer>

      <DayPickerDialog
        open={showDayPicker}
        onOpenChange={setShowDayPicker}
        onApply={handleCronChange}
      />
    </>
  );
}
