import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Cpu, FolderOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { invoke } from "@tauri-apps/api/core";

interface McpServer {
  name: string;
  type?: string;
  url?: string;
  command?: string;
  args?: string[];
  description?: string;
  env: Record<string, string>;
}

interface ClaudeSettings {
  mcp_servers?: McpServer[];
}

export function McpPage() {
  const { t } = useTranslation();
  const [settings, setSettings] = useState<ClaudeSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const loadSettings = async () => {
    try {
      const result = await invoke<ClaudeSettings>("get_claude_settings");
      setSettings(result);
    } catch (error) {
      console.error("Failed to load settings:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenClaudeFolder = async () => {
    try {
      await invoke("open_claude_folder");
    } catch (error) {
      console.error("Failed to open Claude folder:", error);
    }
  };

  // Load settings on mount
  useEffect(() => {
    loadSettings();
  }, []);

  const servers = settings?.mcp_servers ?? [];

  if (loading) {
    return <div className="text-center text-muted-foreground">{t('mcp.loading')}</div>;
  }

  const filtered = servers.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.description?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Input
          placeholder={t('mcp.search_placeholder')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-md"
        />
        <Button onClick={handleOpenClaudeFolder} variant="outline" className="shrink-0">
          <FolderOpen className="w-4 h-4 mr-2" />
          {t('mcp.open_config')}
        </Button>
      </div>

      {filtered.length > 0 && (
        <div className="space-y-3">
          {filtered.map((server) => (
            <Card key={server.name}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <CardTitle className="text-lg">{server.name}</CardTitle>
                    {server.description && (
                      <CardDescription className="mt-1">{server.description}</CardDescription>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="bg-muted rounded-lg p-3 font-mono text-xs">
                  {server.url ? (
                    <p className="text-muted-foreground">
                      <span className="text-primary/60">{server.type || "http"}</span>
                      <span className="ml-2">{server.url}</span>
                    </p>
                  ) : server.command ? (
                    <p className="text-muted-foreground">
                      <span>{server.command}</span>
                      {server.args && server.args.length > 0 && (
                        <span className="text-muted-foreground"> {server.args.join(" ")}</span>
                      )}
                    </p>
                  ) : (
                    <p className="text-muted-foreground italic">{t('mcp.no_config')}</p>
                  )}
                </div>
                {Object.keys(server.env).length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(server.env).map(([key, value]) => (
                      <div key={key} className="text-xs px-2 py-1 bg-muted rounded border">
                        <span className="text-muted-foreground">{key}</span>
                        <span className="text-foreground">={value ? "***" : "(empty)"}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {filtered.length === 0 && !search && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Cpu className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">{t('mcp.no_servers')}</p>
            <p className="text-sm text-muted-foreground">{t('mcp.config_hint')}</p>
          </CardContent>
        </Card>
      )}

      {filtered.length === 0 && search && (
        <p className="text-muted-foreground text-sm">
          {t('mcp.no_match', { search })}
        </p>
      )}
    </div>
  );
}
