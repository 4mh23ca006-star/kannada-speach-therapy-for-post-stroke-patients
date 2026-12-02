import React, { useEffect, useState } from "react";
import { Bell, Check } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from "date-fns";

interface Reminder {
  id: string;
  title: string;
  body: string | null;
  scheduled_at: string;
  dismissed_at: string | null;
  kind: string;
}

export function ReminderBell() {
  const { user } = useAuth();
  const [items, setItems] = useState<Reminder[]>([]);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("reminders")
      .select("id, title, body, scheduled_at, dismissed_at, kind")
      .eq("patient_id", user.id)
      .is("dismissed_at", null)
      .lte("scheduled_at", new Date(Date.now() + 24 * 3600 * 1000).toISOString())
      .order("scheduled_at", { ascending: true });
    setItems((data as Reminder[]) ?? []);
  };

  useEffect(() => {
    load();
    if (!user) return;
    const ch = supabase
      .channel("reminders-bell")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "reminders", filter: `patient_id=eq.${user.id}` },
        load
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const dismiss = async (id: string) => {
    await supabase
      .from("reminders")
      .update({ dismissed_at: new Date().toISOString() })
      .eq("id", id);
    setItems((arr) => arr.filter((x) => x.id !== id));
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button size="sm" variant="outline" className="relative gap-1.5">
          <Bell className="h-4 w-4" />
          <span className="hidden sm:inline">Reminders</span>
          {items.length > 0 && (
            <Badge className="absolute -top-1.5 -right-1.5 h-4 min-w-4 px-1 bg-primary text-primary-foreground text-[10px]">
              {items.length}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="p-3 border-b border-border/60">
          <h4 className="font-heading font-bold text-sm">Your reminders</h4>
        </div>
        <div className="max-h-80 overflow-auto">
          {items.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-8">
              You're all caught up.
            </p>
          ) : (
            items.map((r) => (
              <div
                key={r.id}
                className="px-3 py-2.5 border-b border-border/40 last:border-0 flex gap-2 items-start"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold">{r.title}</p>
                  {r.body && (
                    <p className="text-[11px] text-muted-foreground line-clamp-2">{r.body}</p>
                  )}
                  <p className="text-[10px] text-muted-foreground/70 mt-1">
                    {formatDistanceToNow(new Date(r.scheduled_at), { addSuffix: true })}
                  </p>
                </div>
                <button
                  onClick={() => dismiss(r.id)}
                  className="h-6 w-6 rounded-md hover:bg-background/70 flex items-center justify-center text-muted-foreground hover:text-foreground"
                  aria-label="Dismiss"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
