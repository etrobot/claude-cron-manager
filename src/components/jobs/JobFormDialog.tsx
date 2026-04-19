import { useState, useEffect } from 'react';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerFooter } from '@/components/ui/drawer';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { jobsApi, settingsApi } from '@/api';
import { CheckCircle2, AlertCircle, FolderOpen, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { open as openDialog } from '@tauri-apps/plugin-dialog';

interface JobFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  initialCron?: string;
  jobId?: number;
}

const PRESETS = [
  { label: 'Every minute', value: '* * * * *' },
  { label: 'Every 15 minutes', value: '*/15 * * * *' },
  { label: 'Hourly', value: '0 * * * *' },
  { label: 'Every 6 hours', value: '0 */6 * * *' },
  // { label: 'Daily at 10 AM', value: '0 10 * * *' },
  // { label: 'Daily at midnight', value: '0 0 * * *' },
  // { label: 'Weekly (Monday)', value: '0 0 * * 1' },
];

export function JobFormDialog({ open, onOpenChange, onSuccess, initialCron, jobId }: JobFormDialogProps) {
  const [name, setName] = useState('');
  const [cronExpression, setCronExpression] = useState('* * * * *');
  const [command, setCommand] = useState('');
  const [description, setDescription] = useState('');
  const [isEnabled, setIsEnabled] = useState(true);
  const [isValidCron, setIsValidCron] = useState<boolean | null>(null);
  const [cronError, setCronError] = useState<string | null>(null);
  const [nextRuns, setNextRuns] = useState<Array<{ datetime: string; relative: string }>>([]);
  const [isValidCommand, setIsValidCommand] = useState<boolean | null>(null);
  const [commandWarnings, setCommandWarnings] = useState<string[]>([]);
  const [commandPath, setCommandPath] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [dayOfMonth, setDayOfMonth] = useState<number>(1);
  const [showDayPicker, setShowDayPicker] = useState(false);
  const [allJobs, setAllJobs] = useState<any[]>([]);
  const [useClaude, setUseClaude] = useState(false);
  const [selectedModel, setSelectedModel] = useState('');
  const [availableModels, setAvailableModels] = useState<string[]>([]);

  useEffect(() => {
    if (open) {
      // Fetch all jobs when dialog opens
      const fetchJobs = async () => {
        try {
          const jobs = await jobsApi.listJobs();
          setAllJobs(jobs);
        } catch (error) {
          console.error('Failed to fetch jobs:', error);
        }
      };
      fetchJobs();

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

            // Check if it's a Claude command
            if (job.command.includes('claude --dangerously-skip-permissions')) {
              setUseClaude(true);
              // Extract model from ANTHROPIC_MODEL=xxx
              const modelMatch = job.command.match(/ANTHROPIC_MODEL=([^\s]+)/);
              if (modelMatch) {
                setSelectedModel(modelMatch[1]);
              }
              // Extract prompt after the claude command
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
        setIsValidCron(null);
        setCronError(null);
        setNextRuns([]);
        setIsValidCommand(null);
        setCommandWarnings([]);
        setCommandPath(null);
        setUseClaude(false);
        setSelectedModel('');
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
        const errorMessage = error instanceof Error ? error.message : 'Invalid cron expression';
        setCronError(errorMessage);
        setNextRuns([]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [cronExpression]);

  useEffect(() => {
    const cmdToValidate = useClaude ? 'claude' : command;
    if (!cmdToValidate.trim()) {
      setIsValidCommand(null);
      setCommandWarnings([]);
      setCommandPath(null);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const validation = await jobsApi.validateCommand(cmdToValidate);
        setIsValidCommand(validation.executable_found);
        setCommandWarnings(validation.warnings);
        setCommandPath(validation.executable_path || null);
      } catch (error) {
        console.error('Failed to validate command:', error);
        setIsValidCommand(false);
        setCommandWarnings([]);
        setCommandPath(null);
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
        title: 'Select Working Directory',
      });
      
      if (selected && typeof selected === 'string') {
        // Prepend cd command to existing command
        const currentCmd = command.trim();
        if (currentCmd) {
          // If command already has cd, replace it
          if (currentCmd.startsWith('cd ')) {
            const parts = currentCmd.split('&&');
            if (parts.length > 1) {
              // Replace the cd part
              setCommand(`cd ${selected} && ${parts.slice(1).join('&&').trim()}`);
            } else {
              // Just cd command, replace it
              setCommand(`cd ${selected}`);
            }
          } else {
            // Prepend cd to existing command
            setCommand(`cd ${selected} && ${currentCmd}`);
          }
        } else {
          // No command yet, just set cd
          setCommand(`cd ${selected}`);
        }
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
      if (useClaude) {
        // Build Claude command: export ANTHROPIC_MODEL=xxx && claude --dangerously-skip-permissions "prompt"
        finalCommand = `export ANTHROPIC_MODEL=${selectedModel} && claude --dangerously-skip-permissions "${command.replace(/"/g, '\\"')}"`;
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
    if (confirm('Are you sure you want to delete this job?')) {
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

  // Extract days from cron expressions
  const getDaysWithJobs = (): Set<number> => {
    const days = new Set<number>();
    allJobs.forEach(job => {
      const parts = job.cron_expression.split(' ');
      if (parts.length >= 5) {
        const dayPart = parts[2]; // Day of month is the 3rd field
        // Handle specific day numbers
        if (/^\d+$/.test(dayPart)) {
          const day = parseInt(dayPart);
          if (day >= 1 && day <= 31) {
            days.add(day);
          }
        }
        // Handle negative days (countdown from end)
        if (/^-\d+$/.test(dayPart)) {
          const day = parseInt(dayPart);
          // For display purposes, we'll show these as special markers
          // but we can't accurately map them without knowing the month length
        }
      }
    });
    return days;
  };

  // Generate calendar for current month
  const generateCalendar = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysWithJobs = getDaysWithJobs();

    const calendar: (number | null)[] = [];
    // Add empty cells for days before the first day of month
    for (let i = 0; i < firstDay; i++) {
      calendar.push(null);
    }
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      calendar.push(day);
    }

    return { calendar, daysWithJobs };
  };

  return (
    <>
      <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent side="right" className="h-full w-[500px]">
        <div className="flex h-full flex-col">
          <DrawerHeader className="border-b border-border px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <DrawerTitle>{jobId ? 'Edit Job' : 'Create New Job'}</DrawerTitle>
                <div className="flex items-center gap-2">
                  <Switch
                    id="enabled"
                    checked={isEnabled}
                    onCheckedChange={setIsEnabled}
                  />
                  <Label htmlFor="enabled" className="cursor-pointer text-sm text-muted-foreground">
                    Enabled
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
                  title="Delete job"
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
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Job name"
                    required
                    className="h-9"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Input
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Job description"
                    className="h-9"
                  />
                </div>
              </div>

              {/* Cron Expression */}
              <div className="mt-6 space-y-3">
                <Label htmlFor="cron">Cron Expression</Label>

                {/* Cron Input */}
                <div className="relative">
                  <Input
                    id="cron"
                    value={cronExpression}
                    onChange={(e) => handleCronChange(e.target.value)}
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
                {cronError && (
                  <p className="text-xs text-destructive">{cronError}</p>
                )}

                {/* Two columns: Presets and Next Runs */}
                <div className="grid grid-cols-2 gap-3">
                  {/* Left: Presets */}
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">Quick presets:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {PRESETS.map((preset) => (
                        <button
                          key={preset.value}
                          type="button"
                          onClick={() => handleCronChange(preset.value)}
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
                        onClick={() => setShowDayPicker(true)}
                        className="rounded px-2 py-1.5 text-xs font-medium transition-colors bg-secondary text-muted-foreground hover:text-foreground"
                      >
                        Select Day of Month
                      </button>
                    </div>
                  </div>

                  {/* Right: Next Runs */}
                  <div className="space-y-2">
                    {nextRuns.length > 0 ? (
                      <>
                        <p className="text-xs font-medium text-muted-foreground">Next 5 runs:</p>
                        <div className="rounded-lg bg-secondary/50 px-3 py-2 space-y-1">
                          {nextRuns.map((run, i) => (
                            <p
                              key={i}
                              className="text-xs tabular-nums text-muted-foreground"
                            >
                              {run.datetime} <span className="opacity-50">({run.relative})</span>
                            </p>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center justify-center h-full text-xs text-muted-foreground">
                        {isValidCron === false ? 'Invalid expression' : 'Enter a valid cron expression'}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Command */}
              <div className="mt-6 space-y-3">
                <Label>Command</Label>
                
                {/* Claude Mode */}
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <Switch
                      id="useClaude"
                      checked={useClaude}
                      onCheckedChange={setUseClaude}
                    />
                    <Label htmlFor="useClaude" className="cursor-pointer text-sm">
                      Claude --dangerously-skip-permissions
                    </Label>
                  </div>

                  {useClaude && availableModels.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {availableModels.map((model) => (
                        <button
                          key={model}
                          type="button"
                          onClick={() => setSelectedModel(model)}
                          className={cn(
                            'rounded px-3 py-2 text-xs font-medium transition-colors font-mono',
                            selectedModel === model
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-secondary text-muted-foreground hover:text-foreground'
                          )}
                        >
                          {model}
                        </button>
                      ))}
                    </div>
                  )}
                  
                  {useClaude && availableModels.length === 0 && (
                    <p className="text-xs text-amber-600 dark:text-amber-400">
                      No models configured in settings
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Input
                    value={command}
                    onChange={(e) => handleCommandChange(e.target.value)}
                    placeholder={useClaude ? "Enter your prompt" : "Command to execute"}
                    required
                    className="h-9 flex-1 font-mono"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={handleBrowseFile}
                    className="h-9 w-9 shrink-0"
                    title="Select working directory"
                  >
                    <FolderOpen className="h-4 w-4" />
                  </Button>
                </div>

                {/* Command Validation */}
                {isValidCommand !== null && (
                  <div className="space-y-1">
                    {!isValidCommand || commandWarnings.length > 0 ? (
                      <>
                        {!isValidCommand && (
                          <p className="flex items-center gap-1.5 text-xs text-destructive">
                            <AlertCircle className="h-3 w-3 shrink-0" />
                            Command not found
                          </p>
                        )}
                        {commandWarnings.length > 0 && (
                          <p className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
                            <AlertCircle className="h-3 w-3 shrink-0" />
                            {commandWarnings[0]}
                          </p>
                        )}
                      </>
                    ) : null}
                  </div>
                )}
              </div>
            </div>

            <DrawerFooter className="border-t border-border px-6 py-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading || isValidCron === false || !hasCommand}
                className="flex-1"
              >
                {loading ? 'Saving...' : jobId ? 'Update Job' : 'Create Job'}
              </Button>
            </DrawerFooter>
          </form>
        </div>
      </DrawerContent>
    </Drawer>

    {/* Day of Month Picker Dialog */}
    <Dialog open={showDayPicker} onOpenChange={setShowDayPicker}>
      <DialogContent className="sm:max-w-[380px]">
        <DialogHeader>
          <DialogTitle className="text-base">Select Day of Month</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-3">
          {/* Calendar Preview */}
          <div className="rounded-lg border border-border bg-secondary/30 p-3">
            <div className="mb-2 text-center text-xs font-medium text-muted-foreground">
              Visual Demo
            </div>
            <div className="grid grid-cols-7 gap-0.5">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, idx) => (
                <div key={idx} className="text-center text-[10px] font-medium text-muted-foreground py-0.5">
                  {day}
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
            <Label htmlFor="dayOfMonth" className="text-xs">Day of Month (1-31)</Label>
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
                  } else if (e.target.value === '') {
                    // Allow empty for editing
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
          <Button
            type="button"
            variant="outline"
            onClick={() => setShowDayPicker(false)}
            size="sm"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => {
              handleCronChange(`0 0 ${dayOfMonth} * *`);
              setShowDayPicker(false);
            }}
            size="sm"
          >
            Apply
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </>
  );
}
