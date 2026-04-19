import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { AlertCircle, FolderOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

interface CommandSectionProps {
  command: string;
  onCommandChange: (value: string) => void;
  useClaude: boolean;
  onUseClaude: (value: boolean) => void;
  selectedModel: string;
  onSelectModel: (model: string) => void;
  availableModels: string[];
  onBrowseDirectory: () => void;
  isValidCommand: boolean | null;
  commandWarnings: string[];
}

export function CommandSection({
  command,
  onCommandChange,
  useClaude,
  onUseClaude,
  selectedModel,
  onSelectModel,
  availableModels,
  onBrowseDirectory,
  isValidCommand,
  commandWarnings,
}: CommandSectionProps) {
  const { t } = useTranslation();

  return (
    <div className="mt-6 space-y-3">
      <Label>{t('jobs.command')}</Label>

      {/* Claude Mode */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <Switch id="useClaude" checked={useClaude} onCheckedChange={onUseClaude} />
          <Label htmlFor="useClaude" className="cursor-pointer text-sm">
            {t('jobs.use_claude')}
          </Label>
        </div>

        {useClaude && availableModels.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {availableModels.map((model) => (
              <button
                key={model}
                type="button"
                onClick={() => onSelectModel(model)}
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
          onChange={(e) => onCommandChange(e.target.value)}
          placeholder={useClaude ? t('jobs.prompt_placeholder') : t('jobs.command_placeholder')}
          required
          className="h-9 flex-1 font-mono"
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={onBrowseDirectory}
          className="h-9 w-9 shrink-0"
          title={t('jobs.browse_directory') || 'Select working directory'}
        >
          <FolderOpen className="h-4 w-4" />
        </Button>
      </div>

      {/* Final Command Preview */}
      {useClaude && command.trim() && selectedModel ? (
        <div className="rounded-lg bg-secondary/50 px-3 py-2">
          <p className="text-[10px] text-muted-foreground mb-1 font-medium">Command Preview:</p>
          <p className="text-xs font-mono text-foreground break-all">
            export ANTHROPIC_MODEL={selectedModel} && claude --dangerously-skip-permissions "
            {command.replace(/"/g, '\\"')}"
          </p>
        </div>
      ) : (
        command.trim() && (
          <div className="rounded-lg bg-secondary/50 px-3 py-2">
            <p className="text-[10px] text-muted-foreground mb-1 font-medium">Command Preview:</p>
            <p className="text-xs font-mono text-foreground break-all">{command}</p>
          </div>
        )
      )}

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
  );
}
