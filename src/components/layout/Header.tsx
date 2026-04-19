import { Moon, Sun, Calendar } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useView } from "@/App";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { jobsApi } from "@/api";

export function Header() {
  const { t } = useTranslation();
  const location = useLocation();
  const { selection, setSelection } = useView();
  const [showSelector, setShowSelector] = useState(false);
  const [dayOfMonth, setDayOfMonth] = useState<number>(1);
  const [allJobs, setAllJobs] = useState<any[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    const isDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.classList.toggle("dark", isDark);
  }, []);

  useEffect(() => {
    // Fetch all jobs when component mounts
    const fetchJobs = async () => {
      try {
        const jobs = await jobsApi.listJobs();
        setAllJobs(jobs);
      } catch (error) {
        console.error('Failed to fetch jobs:', error);
      }
    };
    fetchJobs();
  }, []);

  const toggleTheme = () => {
    const root = document.documentElement;
    root.classList.toggle("dark");
  };

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === "/") return t("nav.dashboard");
    if (path === "/jobs") return t("nav.jobs");
    if (path === "/skills") return t("nav.skills");
    if (path === "/mcp") return t("nav.mcp");
    if (path === "/settings") return t("nav.settings");
    return t("nav.dashboard");
  };

  const weekdays = t("calendar.weekdays", { returnObjects: true }) as string[];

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
    <header className="flex h-[46px] shrink-0 items-center justify-between border-b border-[hsl(var(--border))] bg-background px-4 relative">
      <div className="flex items-center gap-6">
        <h1 className="text-[15px] font-semibold shrink-0">{getPageTitle()}</h1>

        {location.pathname === "/" && (
          <div className="flex items-center gap-4">
            {/* Weekdays row */}
            <div className="flex items-center gap-1 border rounded-md p-0.5 bg-muted/20">
              {weekdays.map((day, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setSelection({ type: "weekday", value: idx });
                    setShowSelector(false);
                  }}
                  className={cn(
                    "px-2 py-1 text-[11px] font-medium rounded-full transition-colors",
                    selection.type === "weekday" && selection.value === idx
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  {day}
                </button>
              ))}
            </div>

            {/* Monthly selector trigger */}
            <div className="relative">
              <button
                onClick={() => setShowSelector(!showSelector)}
                className={cn(
                  "flex items-center gap-2 px-2.5 py-1.5 text-[11px] font-medium border rounded-md transition-colors",
                  selection.type === "monthday"
                    ? "bg-primary/10 border-primary/50 text-primary"
                    : "hover:bg-muted text-muted-foreground"
                )}
              >
                <Calendar className="h-3 w-3" />
                {selection.type === "monthday"
                  ? selection.value > 0
                    ? t("calendar.day", { value: selection.value })
                    : t("calendar.last", { value: Math.abs(selection.value) })
                  : t("calendar.monthly")}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-0.5">
        <button
          onClick={toggleTheme}
          className="focus-ring inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-[hsl(var(--muted-foreground))] transition-colors hover:bg-[hsl(var(--secondary))] hover:text-[hsl(var(--foreground))]"
          title={t("common.toggle_theme")}
        >
          <Moon className="h-[14px] w-[14px] dark:hidden" />
          <Sun className="h-[14px] w-[14px] hidden dark:block" />
        </button>
      </div>

      {/* Day of Month Picker Dialog */}
      <Dialog open={showSelector} onOpenChange={setShowSelector}>
        <DialogContent className="sm:max-w-[380px]">
          <DialogHeader>
            <DialogTitle className="text-base">{t("calendar.select_day")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-3">
            {/* Calendar Preview */}
            <div className="rounded-lg border border-border bg-secondary/30 p-3">
              <div className="mb-2 text-center text-xs font-medium text-muted-foreground">
                Visual Demo
              </div>
              <div className="grid grid-cols-7 gap-0.5">
                {(t("calendar.weekdays", { returnObjects: true }) as string[]).map((day, idx) => (
                  <div key={idx} className="text-center text-[10px] font-medium text-muted-foreground py-0.5">
                    {day.charAt(0)}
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
              <Label htmlFor="dayOfMonth" className="text-xs">{t("calendar.day_of_month")}</Label>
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
              onClick={() => setShowSelector(false)}
              size="sm"
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              onClick={() => {
                setSelection({ type: "monthday", value: dayOfMonth });
                setShowSelector(false);
              }}
              size="sm"
            >
              {t("common.apply")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </header>
  );
}
