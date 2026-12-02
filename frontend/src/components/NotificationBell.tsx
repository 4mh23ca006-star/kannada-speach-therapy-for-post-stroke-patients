import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Check, X, MessageSquare, ClipboardList, BellRing, TrendingUp, CalendarDays } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useNotifications } from "@/contexts/NotificationsContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";
import { NotificationSettings } from "@/components/NotificationSettings";

type Filter = "all" | "message" | "assessment" | "appointment" | "reminder";

export function NotificationBell() {
  const { notifications, unreadCount, unreadMessages, markRead, markAllRead, remove } =
    useNotifications();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const isKn = language === "kn";
  const [filter, setFilter] = useState<Filter>("all");

  const FILTERS: { key: Filter; label: string; icon: typeof Bell }[] = [
    { key: "all", label: isKn ? "ಎಲ್ಲಾ" : "All", icon: Bell },
    { key: "message", label: isKn ? "ಸಂದೇಶ" : "Messages", icon: MessageSquare },
    { key: "assessment", label: isKn ? "ಮೌಲ್ಯಮಾಪನ" : "Assessments", icon: ClipboardList },
    { key: "appointment", label: isKn ? "ಭೇಟಿಗಳು" : "Appointments", icon: CalendarDays },
    { key: "reminder", label: isKn ? "ಜ್ಞಾಪನೆ" : "Reminders", icon: BellRing },
  ];

  const shown = useMemo(
    () =>
      notifications.filter((n) => {
        if (filter === "all") return true;
        if (filter === "reminder") return n.kind === "reminder" || n.kind === "progress";
        return n.kind === filter;
      }),
    [notifications, filter]
  );

  const kindIcon = (kind: string) => {
    if (kind === "message") return MessageSquare;
    if (kind === "assessment") return ClipboardList;
    if (kind === "progress") return TrendingUp;
    if (kind === "appointment") return CalendarDays;
    return BellRing;
  };

  const badge = unreadCount;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button size="icon" variant="outline" className="relative rounded-lg">
          <Bell className="h-4 w-4" />
          {badge > 0 && (
            <Badge className="absolute -top-1.5 -right-1.5 h-4 min-w-4 px-1 bg-primary text-primary-foreground text-[10px]">
              {badge}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-88 max-w-[92vw] p-0">
        <div className="p-3 border-b border-border/60 flex items-center justify-between gap-2">
          <h4 className="font-heading font-bold text-sm">
            {isKn ? "ಅಧಿಸೂಚನೆಗಳು" : "Notifications"}
          </h4>
          <div className="flex items-center gap-1.5">
            {unreadMessages > 0 && (
              <Badge variant="outline" className="text-[10px]">
                {unreadMessages} {isKn ? "ಓದದ ಸಂದೇಶ" : "unread chats"}
              </Badge>
            )}
            {unreadCount > 0 && (
              <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px] gap-1" onClick={markAllRead}>
                <Check className="h-3 w-3" />
                {isKn ? "ಎಲ್ಲಾ ಓದಿದೆ" : "Mark all read"}
              </Button>
            )}
            <NotificationSettings />
          </div>
        </div>

        <div className="flex gap-1 px-2 py-2 border-b border-border/50 overflow-x-auto">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                "flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] whitespace-nowrap transition",
                filter === f.key
                  ? "border-primary bg-primary/10 text-primary font-semibold"
                  : "border-border text-muted-foreground hover:border-primary/40"
              )}
            >
              <f.icon className="h-3 w-3" />
              {f.label}
            </button>
          ))}
        </div>

        <div className="max-h-80 overflow-auto">
          {shown.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-8">
              {isKn ? "ಹೊಸ ಅಧಿಸೂಚನೆ ಇಲ್ಲ" : "Nothing new right now"}
            </p>
          ) : (
            shown.map((n) => {
              const Icon = kindIcon(n.kind);
              return (
                <div
                  key={n.id}
                  className={cn(
                    "group flex gap-2 px-3 py-2.5 border-b border-border/40 last:border-0 hover:bg-muted/50 transition",
                    !n.readAt && "bg-primary/5"
                  )}
                >
                  <Icon className="h-3.5 w-3.5 mt-1 shrink-0 text-primary" />
                  <button
                    onClick={() => {
                      markRead(n.id);
                      if (n.link) navigate(n.link);
                    }}
                    className="flex-1 min-w-0 text-left"
                  >
                    <p className={cn("text-sm", n.readAt ? "font-medium" : "font-bold")}>
                      {n.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground whitespace-pre-line line-clamp-3">
                      {n.body}
                    </p>
                    <p className="text-[10px] text-muted-foreground/70 mt-1">
                      {formatDistanceToNow(new Date(n.at), { addSuffix: true })}
                    </p>
                  </button>
                  <div className="flex flex-col gap-1">
                    {!n.readAt && (
                      <button
                        onClick={() => markRead(n.id)}
                        aria-label="Mark as read"
                        className="text-muted-foreground hover:text-primary"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => remove(n.id)}
                      aria-label="Dismiss notification"
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
