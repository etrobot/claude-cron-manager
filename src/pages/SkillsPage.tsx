import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Target, FolderOpen } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { invoke } from "@tauri-apps/api/core";

interface LocalSkill {
  name: string;
  path: string;
  description?: string;
  marketplace?: {
    downloads?: number;
    source_id?: string;
    source_name?: string;
    author?: string;
  };
  content?: string;
}

export function SkillsPage() {
  const { t } = useTranslation();
  const [skills, setSkills] = useState<LocalSkill[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const loadSkills = async () => {
    try {
      const result = await invoke<LocalSkill[]>("list_local_skills");
      setSkills(result);
    } catch (error) {
      console.error("Failed to load skills:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenSkillsFolder = async () => {
    try {
      await invoke("open_skills_folder");
    } catch (error) {
      console.error("Failed to open skills folder:", error);
    }
  };

  // Load skills on mount
  useEffect(() => {
    loadSkills();
  }, []);

  const filtered = skills.filter(
    (skill) =>
      skill.name.toLowerCase().includes(search.toLowerCase()) ||
      skill.description?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 justify-between">
        <Input
          placeholder={t('skills.search_placeholder')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-md"
        />
        <Button onClick={handleOpenSkillsFolder} variant="outline" className="shrink-0">
          <FolderOpen className="w-4 h-4 mr-2" />
          {t('skills.open_folder')}
        </Button>
      </div>

      {loading ? (
        <div className="text-center text-muted-foreground">{t('skills.loading')}</div>
      ) : (
        <>
          {filtered.length > 0 && (
            <div className="space-y-2">
              {filtered.map((skill) => (
                <Card key={skill.name} className="hover:border-primary transition-colors cursor-pointer">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <CardTitle className="text-lg text-foreground">{skill.name}</CardTitle>
                        {skill.description && (
                          <CardDescription className="mt-1">{skill.description}</CardDescription>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          )}

          {filtered.length === 0 && !search && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Target className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">{t('skills.no_skills')}</p>
                <p className="text-sm text-muted-foreground">{t('skills.add_hint')}</p>
              </CardContent>
            </Card>
          )}

          {filtered.length === 0 && search && (
            <p className="text-muted-foreground text-sm">
              {t('skills.no_match', { search })}
            </p>
          )}
        </>
      )}
    </div>
  );
}
