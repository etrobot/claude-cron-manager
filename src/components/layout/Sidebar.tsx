import { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  Clock,
  Settings,
  Timer,
  Target,
  Cpu,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const navItems = [
  { key: "dashboard", path: "/", icon: LayoutDashboard },
  { key: "jobs", path: "/jobs", icon: Clock },
  { key: "skills", path: "/skills", icon: Target },
  { key: "mcp", path: "/mcp", icon: Cpu },
  { key: "settings", path: "/settings", icon: Settings },
];

export function Sidebar() {
  const { t } = useTranslation();
  const [collapsed, setCollapsed] = useState(() => {
    const saved = localStorage.getItem("sidebar-collapsed");
    return saved === "true";
  });

  useEffect(() => {
    localStorage.setItem("sidebar-collapsed", String(collapsed));
  }, [collapsed]);

  return (
    <aside
      className={cn(
        "flex h-full shrink-0 flex-col border-r border-[hsl(var(--sidebar-border))] bg-[hsl(var(--sidebar-bg))] transition-all duration-200",
        collapsed ? "w-[52px]" : "w-[180px]"
      )}
    >
      {/* Brand */}
      <div className="flex h-[46px] items-center justify-between px-2">
        {!collapsed && (
          <div className="flex items-center gap-2 px-2">
            <Timer className="h-[18px] w-[18px] text-[hsl(var(--sidebar-accent))]" />
            <span className="text-[15px] font-semibold text-[hsl(var(--sidebar-fg-active))]">
              CODEPLAN
            </span>
          </div>
        )}
        {collapsed && (
          <div className="flex items-center justify-center w-full">
            <Timer className="h-[18px] w-[18px] text-[hsl(var(--sidebar-accent))]" />
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 pt-1">
        <div className="space-y-0.5">
          {navItems.map((item) => (
            <NavLink
              key={item.key}
              to={item.path}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-2.5 rounded px-2.5 py-[7px] text-[14px] font-medium transition-colors",
                  isActive
                    ? "bg-[hsl(var(--sidebar-hover))] text-[hsl(var(--sidebar-fg-active))]"
                    : "text-[hsl(var(--sidebar-fg))] hover:bg-[hsl(var(--sidebar-hover))] hover:text-[hsl(var(--sidebar-fg-active))]",
                  collapsed && "justify-center"
                )
              }
              end={item.path === "/"}
              title={collapsed ? t(`nav.${item.key}`) : undefined}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {!collapsed && (
                <span>{t(`nav.${item.key}`)}</span>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Toggle Button */}
      <div className="p-2">
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "h-8 w-full text-[hsl(var(--sidebar-fg))] hover:bg-[hsl(var(--sidebar-hover))] hover:text-[hsl(var(--sidebar-fg-active))]",
            collapsed && "w-8"
          )}
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </div>
    </aside>
  );
}
