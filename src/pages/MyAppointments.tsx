import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { format, isFuture, isPast, isToday } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { NavHeader } from "@/components/NavHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CalendarDays,
  Loader2,
  Video,
  Phone,
  MapPin,
  Clock,
  DoorOpen,
  CheckCircle2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Appt {
  id: string;
  title: string;
  notes: string | null;
  start_time: string;
  end_time: string;
  mode: string;
  status: string;
  meeting_room_id: string | null;
}

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  video: Video,
  in_person: MapPin,
  phone: Phone,
};

const STATUS_TINT: Record<string, string> = {
  scheduled: "bg-primary/10 text-primary border-primary/30",
  in_waiting_room: "bg-warning/15 text-warning border-warning/40",
  in_progress: "bg-success/15 text-success border-success/40",
  completed: "bg-muted text-muted-foreground border-border",
  cancelled: "bg-destructive/10 text-destructive border-destructive/30",
  no_show: "bg-destructive/10 text-destructive border-destructive/30",
};

export default function MyAppointments() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const [appts, setAppts] = useState<Appt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data } = await supabase
        .from("appointments")
        .select("*")
        .eq("patient_id", user.id)
        .order("start_time");
      setAppts((data as Appt[]) || []);
      setLoading(false);
    };
    load();
    const ch = supabase
      .channel(`my-appts-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "appointments",
          filter: `patient_id=eq.${user.id}`,
        },
        load
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [user]);

  const checkIn = async (a: Appt) => {
    const { error } = await supabase
      .from("appointments")
      .update({
        status: "in_waiting_room",
        patient_joined_at: new Date().toISOString(),
      })
      .eq("id", a.id);
    if (error) toast.error(error.message);
    else {
      setAppts((prev) =>
        prev.map((item) =>
          item.id === a.id ? { ...item, status: "in_waiting_room" } : item
        )
      );
      toast.success(language === "kn" ? "ಚಿಕಿತ್ಸಕರಿಗೆ ಸೂಚಿಸಲಾಗಿದೆ" : "Therapist notified");
    }
  };

  const join = (a: Appt) => {
    if (a.meeting_room_id)
      navigate(`/video/${a.meeting_room_id}?apt=${a.id}`);
  };

  const upcoming = appts.filter(
    (a) => !["completed", "cancelled", "no_show"].includes(a.status) && !isPast(new Date(a.end_time))
  );
  const past = appts
    .filter((a) => ["completed", "cancelled", "no_show"].includes(a.status) || isPast(new Date(a.end_time)))
    .reverse();

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20">
      <NavHeader
        title={language === "kn" ? "ನನ್ನ ಭೇಟಿಗಳು" : "My Appointments"}
        showBack
        backTo="/patient"
      />
      <main className="container mx-auto px-4 py-6 max-w-2xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <>
              <section className="space-y-3">
                <h3 className="text-xs uppercase tracking-widest text-muted-foreground font-semibold px-1 flex items-center gap-2">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {language === "kn" ? "ಮುಂಬರುವ" : "Upcoming"} ({upcoming.length})
                </h3>
                {upcoming.length === 0 ? (
                  <Card className="border-dashed border-2">
                    <CardContent className="py-10 text-center text-sm text-muted-foreground">
                      {language === "kn"
                        ? "ಯಾವುದೇ ಮುಂಬರುವ ಭೇಟಿಗಳಿಲ್ಲ"
                        : "No upcoming appointments"}
                    </CardContent>
                  </Card>
                ) : (
                  upcoming.map((a) => {
                    const Icon = ICONS[a.mode] ?? Video;
                    const start = new Date(a.start_time);
                    const startsSoon =
                      +start - Date.now() < 15 * 60000 && +start - Date.now() > -30 * 60000;
                    return (
                      <Card key={a.id} className="border-2 card-hover">
                        <CardContent className="p-4 space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <p className="font-bold font-heading">{a.title}</p>
                              <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-1">
                                <Clock className="h-3.5 w-3.5" />
                                {format(start, "EEE, MMM d · HH:mm")}
                              </p>
                              {a.notes && (
                                <p className="text-xs text-muted-foreground mt-1.5 italic">
                                  {a.notes}
                                </p>
                              )}
                            </div>
                            <div className="flex flex-col items-end gap-1 shrink-0">
                              <Badge
                                variant="outline"
                                className="capitalize gap-1"
                              >
                                <Icon className="h-3 w-3" />
                                {a.mode.replace("_", "-")}
                              </Badge>
                              <Badge
                                variant="outline"
                                className={cn(
                                  "capitalize text-[10px]",
                                  STATUS_TINT[a.status] ?? STATUS_TINT.scheduled
                                )}
                              >
                                {a.status.replace("_", " ")}
                              </Badge>
                            </div>
                          </div>
                          {a.mode === "video" && (
                            <div className="flex gap-2">
                              {a.status === "in_waiting_room" || a.status === "in_progress" ? (
                                <Button
                                  size="sm"
                                  onClick={() => join(a)}
                                  className="flex-1 gap-2"
                                >
                                  <Video className="h-4 w-4" />
                                  {language === "kn" ? "ಸೇರಿ" : "Join Now"}
                                </Button>
                              ) : startsSoon ? (
                                <Button
                                  size="sm"
                                  onClick={() => checkIn(a)}
                                  className="flex-1 gap-2"
                                >
                                  <DoorOpen className="h-4 w-4" />
                                  {language === "kn" ? "ಚೆಕ್-ಇನ್" : "Check-in to Waiting Room"}
                                </Button>
                              ) : (
                                <p className="text-xs text-muted-foreground italic">
                                  {language === "kn"
                                    ? "15 ನಿಮಿಷ ಮುಂಚೆ ಚೆಕ್-ಇನ್ ತೆರೆಯುತ್ತದೆ"
                                    : "Check-in opens 15 min before"}
                                </p>
                              )}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })
                )}
              </section>

              {past.length > 0 && (
                <section className="space-y-3">
                  <h3 className="text-xs uppercase tracking-widest text-muted-foreground font-semibold px-1">
                    {language === "kn" ? "ಹಿಂದಿನವು" : "Past"}
                  </h3>
                  {past.slice(0, 10).map((a) => (
                    <Card key={a.id} className="border opacity-80">
                      <CardContent className="p-3 flex items-center gap-3">
                        <CheckCircle2
                          className={cn(
                            "h-4 w-4 shrink-0",
                            a.status === "completed"
                              ? "text-success"
                              : "text-muted-foreground"
                          )}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{a.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(a.start_time), "MMM d, yyyy")}
                          </p>
                        </div>
                        <Badge variant="outline" className="text-[10px] capitalize">
                          {a.status.replace("_", " ")}
                        </Badge>
                      </CardContent>
                    </Card>
                  ))}
                </section>
              )}
            </>
          )}
        </motion.div>
      </main>
    </div>
  );
}
