import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Settings as SettingsType, settingsApi } from '@/api';
import { Save, Eye, EyeOff, Globe, Cpu, Settings as SettingsIcon, ShieldCheck } from 'lucide-react';

export function SettingsPage() {
  const { t, i18n } = useTranslation();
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
      toast.error(t('settings.load_error'));
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await settingsApi.updateSettings(settings);
      toast.success(t('settings.save_success'));
    } catch (error) {
      console.error('Failed to save settings:', error);
      toast.error(t('settings.save_error'));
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

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-sm text-muted-foreground animate-pulse">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b pb-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">{t('settings.title')}</h2>
          <p className="text-xs text-muted-foreground mt-0.5">{t('settings.subtitle') || 'Configure your application preferences'}</p>
        </div>
        <Button onClick={handleSave} disabled={saving} size="sm" className="shadow-sm">
          <Save className="h-3.5 w-3.5 mr-1.5" />
          {saving ? t('common.saving') : t('common.save')}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          {/* API Settings */}
          <Card className="shadow-none border-border/50 bg-card/50">
            <CardHeader className="pb-3 border-b bg-muted/30 py-3 px-4">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <SettingsIcon className="h-4 w-4 text-primary" />
                {t('settings.api_config')}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4 px-4">
              <div className="space-y-2">
                <Label htmlFor="base-url" className="text-xs font-medium">{t('settings.base_url')}</Label>
                <Input
                  id="base-url"
                  value={settings.env.ANTHROPIC_BASE_URL || ''}
                  onChange={(e) => updateEnv('ANTHROPIC_BASE_URL', e.target.value)}
                  placeholder="https://api.anthropic.com"
                  className="h-8 text-xs bg-background"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="auth-token" className="text-xs font-medium">{t('settings.auth_token')}</Label>
                <div className="relative">
                  <Input
                    id="auth-token"
                    type={showToken ? 'text' : 'password'}
                    value={settings.env.ANTHROPIC_AUTH_TOKEN || ''}
                    onChange={(e) => updateEnv('ANTHROPIC_AUTH_TOKEN', e.target.value)}
                    placeholder="sk-ant-..."
                    className="h-8 text-xs pr-8 bg-background"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-8 w-8 hover:bg-transparent"
                    onClick={() => setShowToken(!showToken)}
                  >
                    {showToken ? <EyeOff className="h-3.5 w-3.5 text-muted-foreground" /> : <Eye className="h-3.5 w-3.5 text-muted-foreground" />}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Model Settings */}
          <Card className="shadow-none border-border/50 bg-card/50">
            <CardHeader className="pb-3 border-b bg-muted/30 py-3 px-4">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Cpu className="h-4 w-4 text-primary" />
                {t('settings.models')}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4 px-4">
              <div className="space-y-2">
                <Label htmlFor="default-model" className="text-xs font-medium">{t('settings.default_model')}</Label>
                <Input
                  id="default-model"
                  value={settings.env.ANTHROPIC_MODEL || ''}
                  onChange={(e) => updateEnv('ANTHROPIC_MODEL', e.target.value)}
                  placeholder="claude-3-5-sonnet-20241022"
                  className="h-8 text-xs bg-background"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="haiku-model" className="text-xs font-medium">{t('settings.haiku')}</Label>
                <Input
                  id="haiku-model"
                  value={settings.env.ANTHROPIC_DEFAULT_HAIKU_MODEL || ''}
                  onChange={(e) => updateEnv('ANTHROPIC_DEFAULT_HAIKU_MODEL', e.target.value)}
                  placeholder="claude-3-5-haiku-20241022"
                  className="h-8 text-xs bg-background"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="sonnet-model" className="text-xs font-medium">{t('settings.sonnet')}</Label>
                <Input
                  id="sonnet-model"
                  value={settings.env.ANTHROPIC_DEFAULT_SONNET_MODEL || ''}
                  onChange={(e) => updateEnv('ANTHROPIC_DEFAULT_SONNET_MODEL', e.target.value)}
                  placeholder="claude-3-5-sonnet-20241022"
                  className="h-8 text-xs bg-background"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="opus-model" className="text-xs font-medium">{t('settings.opus')}</Label>
                <Input
                  id="opus-model"
                  value={settings.env.ANTHROPIC_DEFAULT_OPUS_MODEL || ''}
                  onChange={(e) => updateEnv('ANTHROPIC_DEFAULT_OPUS_MODEL', e.target.value)}
                  placeholder="claude-opus-4-20250514"
                  className="h-8 text-xs bg-background"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          {/* Language Settings */}
          <Card className="shadow-none border-border/50 bg-card/50">
            <CardHeader className="pb-3 border-b bg-muted/30 py-3 px-4">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Globe className="h-4 w-4 text-primary" />
                {t('settings.language')}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 px-4">
              <div className="flex items-center gap-2">
                <Button
                  variant={i18n.language.startsWith('en') ? 'default' : 'outline'}
                  size="sm"
                  className="h-8 text-xs px-6 transition-all"
                  onClick={() => changeLanguage('en')}
                >
                  English
                </Button>
                <Button
                  variant={i18n.language.startsWith('zh') ? 'default' : 'outline'}
                  size="sm"
                  className="h-8 text-xs px-6 transition-all"
                  onClick={() => changeLanguage('zh')}
                >
                  中文
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Advanced Settings */}
          <Card className="shadow-none border-border/50 bg-card/50">
            <CardHeader className="pb-3 border-b bg-muted/30 py-3 px-4">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" />
                {t('settings.advanced')}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-2 px-4 divide-y divide-border/50">
              <div className="flex items-center justify-between py-3">
                <div className="space-y-0.5">
                  <Label htmlFor="skip-dangerous" className="text-xs font-medium">
                    {t('settings.skip_dangerous')}
                  </Label>
                  <p className="text-[10px] text-muted-foreground">{t('settings.skip_dangerous_desc') || 'Skip confirmation for potentially destructive commands'}</p>
                </div>
                <Switch
                  id="skip-dangerous"
                  checked={settings.skipDangerousModePermissionPrompt || false}
                  onCheckedChange={(checked) =>
                    setSettings({ ...settings, skipDangerousModePermissionPrompt: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between py-3">
                <div className="space-y-0.5">
                  <Label htmlFor="tool-search" className="text-xs font-medium">
                    {t('settings.tool_search')}
                  </Label>
                  <p className="text-[10px] text-muted-foreground">{t('settings.tool_search_desc') || 'Enable model to search for tools'}</p>
                </div>
                <Switch
                  id="tool-search"
                  checked={settings.env.ENABLE_TOOL_SEARCH === 'true'}
                  onCheckedChange={(checked) =>
                    updateEnv('ENABLE_TOOL_SEARCH', checked ? 'true' : 'false')
                  }
                />
              </div>

              <div className="flex items-center justify-between py-3">
                <div className="space-y-0.5">
                  <Label htmlFor="attribution" className="text-xs font-medium">
                    {t('settings.attribution')}
                  </Label>
                  <p className="text-[10px] text-muted-foreground">{t('settings.attribution_desc') || 'Enable Claude Code attribution header'}</p>
                </div>
                <Switch
                  id="attribution"
                  checked={settings.env.CLAUDE_CODE_ATTRIBUTION_HEADER === '0'}
                  onCheckedChange={(checked) =>
                    updateEnv('CLAUDE_CODE_ATTRIBUTION_HEADER', checked ? '0' : '1')
                  }
                />
              </div>

              <div className="flex items-center justify-between py-3">
                <div className="space-y-0.5">
                  <Label htmlFor="nonessential" className="text-xs font-medium">
                    {t('settings.nonessential')}
                  </Label>
                  <p className="text-[10px] text-muted-foreground">{t('settings.nonessential_desc') || 'Disable non-essential traffic'}</p>
                </div>
                <Switch
                  id="nonessential"
                  checked={settings.env.CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC === '1'}
                  onCheckedChange={(checked) =>
                    updateEnv('CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC', checked ? '1' : '0')
                  }
                />
              </div>

              <div className="flex items-center justify-between py-3">
                <div className="space-y-0.5">
                  <Label htmlFor="terminal-title" className="text-xs font-medium">
                    {t('settings.terminal_title')}
                  </Label>
                  <p className="text-[10px] text-muted-foreground">{t('settings.terminal_title_desc') || 'Disable terminal title updates'}</p>
                </div>
                <Switch
                  id="terminal-title"
                  checked={settings.env.CLAUDE_CODE_DISABLE_TERMINAL_TITLE === '1'}
                  onCheckedChange={(checked) =>
                    updateEnv('CLAUDE_CODE_DISABLE_TERMINAL_TITLE', checked ? '1' : '0')
                  }
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
