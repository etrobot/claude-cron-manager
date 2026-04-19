import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Settings as SettingsType, settingsApi } from '@/api';
import { Save, Eye, EyeOff } from 'lucide-react';

export function SettingsPage() {
  const [settings, setSettings] = useState<SettingsType>({
    env: {},
    skipDangerousModePermissionPrompt: false,
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showToken, setShowToken] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const data = await settingsApi.getSettings();
      setSettings(data);
    } catch (error) {
      console.error('Failed to load settings:', error);
      toast.error('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await settingsApi.updateSettings(settings);
      toast.success('Settings saved successfully');
    } catch (error) {
      console.error('Failed to save settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const updateEnv = (key: string, value: string) => {
    setSettings({
      ...settings,
      env: { ...settings.env, [key]: value },
    });
  };

  if (loading) {
    return <div className="text-sm text-muted-foreground">Loading settings...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <Button onClick={handleSave} disabled={saving} size="sm">
          <Save className="h-3.5 w-3.5 mr-1.5" />
          {saving ? 'Saving...' : 'Save'}
        </Button>
      </div>

      <div className="space-y-4">
        {/* API Settings */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium">API Configuration</h3>
          
          <div className="space-y-2">
            <Label htmlFor="base-url" className="text-xs">Base URL</Label>
            <Input
              id="base-url"
              value={settings.env.ANTHROPIC_BASE_URL || ''}
              onChange={(e) => updateEnv('ANTHROPIC_BASE_URL', e.target.value)}
              placeholder="https://api.anthropic.com"
              className="h-8 text-xs"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="auth-token" className="text-xs">Auth Token</Label>
            <div className="relative">
              <Input
                id="auth-token"
                type={showToken ? 'text' : 'password'}
                value={settings.env.ANTHROPIC_AUTH_TOKEN || ''}
                onChange={(e) => updateEnv('ANTHROPIC_AUTH_TOKEN', e.target.value)}
                placeholder="sk-ant-..."
                className="h-8 text-xs pr-8"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-0 top-0 h-8 w-8"
                onClick={() => setShowToken(!showToken)}
              >
                {showToken ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </Button>
            </div>
          </div>
        </div>

        {/* Model Settings */}
        <div className="space-y-3 pt-2 border-t">
          <h3 className="text-sm font-medium">Models</h3>
          
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="default-model" className="text-xs">Default</Label>
              <Input
                id="default-model"
                value={settings.env.ANTHROPIC_MODEL || ''}
                onChange={(e) => updateEnv('ANTHROPIC_MODEL', e.target.value)}
                placeholder="claude-3-5-sonnet-20241022"
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="haiku-model" className="text-xs">Haiku</Label>
              <Input
                id="haiku-model"
                value={settings.env.ANTHROPIC_DEFAULT_HAIKU_MODEL || ''}
                onChange={(e) => updateEnv('ANTHROPIC_DEFAULT_HAIKU_MODEL', e.target.value)}
                placeholder="claude-3-5-haiku-20241022"
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sonnet-model" className="text-xs">Sonnet</Label>
              <Input
                id="sonnet-model"
                value={settings.env.ANTHROPIC_DEFAULT_SONNET_MODEL || ''}
                onChange={(e) => updateEnv('ANTHROPIC_DEFAULT_SONNET_MODEL', e.target.value)}
                placeholder="claude-3-5-sonnet-20241022"
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="opus-model" className="text-xs">Opus</Label>
              <Input
                id="opus-model"
                value={settings.env.ANTHROPIC_DEFAULT_OPUS_MODEL || ''}
                onChange={(e) => updateEnv('ANTHROPIC_DEFAULT_OPUS_MODEL', e.target.value)}
                placeholder="claude-opus-4-20250514"
                className="h-8 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Advanced Settings */}
        <div className="space-y-2 pt-2 border-t">
          <h3 className="text-sm font-medium">Advanced</h3>
          
          <div className="flex items-center justify-between py-1.5">
            <Label htmlFor="skip-dangerous" className="text-xs font-normal">
              Skip Dangerous Mode Prompt
            </Label>
            <Switch
              id="skip-dangerous"
              checked={settings.skipDangerousModePermissionPrompt || false}
              onCheckedChange={(checked) =>
                setSettings({ ...settings, skipDangerousModePermissionPrompt: checked })
              }
            />
          </div>

          <div className="flex items-center justify-between py-1.5">
            <Label htmlFor="tool-search" className="text-xs font-normal">
              Enable Tool Search
            </Label>
            <Switch
              id="tool-search"
              checked={settings.env.ENABLE_TOOL_SEARCH === 'true'}
              onCheckedChange={(checked) =>
                updateEnv('ENABLE_TOOL_SEARCH', checked ? 'true' : 'false')
              }
            />
          </div>

          <div className="flex items-center justify-between py-1.5">
            <Label htmlFor="attribution" className="text-xs font-normal">
              Disable Attribution Header
            </Label>
            <Switch
              id="attribution"
              checked={settings.env.CLAUDE_CODE_ATTRIBUTION_HEADER === '0'}
              onCheckedChange={(checked) =>
                updateEnv('CLAUDE_CODE_ATTRIBUTION_HEADER', checked ? '0' : '1')
              }
            />
          </div>

          <div className="flex items-center justify-between py-1.5">
            <Label htmlFor="nonessential" className="text-xs font-normal">
              Disable Non-essential Traffic
            </Label>
            <Switch
              id="nonessential"
              checked={settings.env.CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC === '1'}
              onCheckedChange={(checked) =>
                updateEnv('CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC', checked ? '1' : '0')
              }
            />
          </div>

          <div className="flex items-center justify-between py-1.5">
            <Label htmlFor="terminal-title" className="text-xs font-normal">
              Disable Terminal Title
            </Label>
            <Switch
              id="terminal-title"
              checked={settings.env.CLAUDE_CODE_DISABLE_TERMINAL_TITLE === '1'}
              onCheckedChange={(checked) =>
                updateEnv('CLAUDE_CODE_DISABLE_TERMINAL_TITLE', checked ? '1' : '0')
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}
