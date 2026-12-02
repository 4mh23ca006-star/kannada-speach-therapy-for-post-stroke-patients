import React from "react";
import { Sun, Moon, BookOpen, Sparkles, Cloud } from "lucide-react";
import { useTheme, type ThemeName } from "@/contexts/ThemeContext";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

const themeMeta: Record<ThemeName, { label: string; icon: React.ReactNode }> = {
  "antigravity": { label: "Nebula", icon: <Sparkles className="h-4 w-4" /> },
  "patient-sky": { label: "Sky Blue", icon: <Cloud className="h-4 w-4" /> },
  "doctor-light": { label: "Light", icon: <Sun className="h-4 w-4" /> },
  "doctor-dark": { label: "Dark", icon: <Moon className="h-4 w-4" /> },
  "doctor-sepia": { label: "Sepia", icon: <BookOpen className="h-4 w-4" /> },
};

export function ThemeSwitcher() {
  const { theme, setTheme, availableThemes } = useTheme();
  if (availableThemes.length <= 1) return null;
  const current = themeMeta[theme];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          {current.icon}
          <span className="hidden sm:inline">{current.label}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Theme</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {availableThemes.map((t) => (
          <DropdownMenuItem
            key={t}
            onClick={() => setTheme(t)}
            className={theme === t ? "bg-accent/30 font-semibold" : ""}
          >
            <span className="mr-2">{themeMeta[t].icon}</span>
            {themeMeta[t].label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
