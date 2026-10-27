import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { format, addDays, startOfWeek, isSameDay } from "date-fns";
import { NavHeader } from "@/components/NavHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Calendar as CalendarIcon,
  Plus,
  Video,
  Phone,
  MapPin,
  Loader2,
  Clock,
  ChevronLeft,
  ChevronRight,
  Trash2,
  CheckCircle2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

interface Appt {
  id: string;
  patient_id: string;
  title: string;
  notes: string | null;
  start_time: string;
  end_time: string;
  mode: string;
  status: string;
  meeting_room_id: string | null;
}
interface Patient {
  id: string;
  name: string;
  email: string;
}

const STATUS_TINT: Record<string, string> = {
  scheduled: "bg-primary/10 text-primary border-primary/30",
  in_waiting_room: "bg-warning/15 text-warning border-warning/40",
  in_progress: "bg-success/15 text-success border-success/40",
  completed: "bg-muted text-muted-foreground border-border",
  cancelled: "bg-destructive/10 text-destructive border-destructive/30",
  no_show: "bg-destructive/10 text-destructive border-destructive/30",
};

export default function Appointments() {
  const navigate = useNavigate();
  const [weekStart, setWeekStart] = useState(() =>
    startOfWeek(new Date(), { weekStartsOn: 1 })
  );
  const [appts, setAppts] = useState<Appt[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Appt | null>(null);

  // Form state
  const [patientId, setPatientId] = useState("");
  const [title, setTitle] = useState("Therapy Session");
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [startTime, setStartTime] = useState("10:00");
  const [duration, setDuration] = useState("45");
  const [mode, setMode] = useState("video");
  const [notes, setNotes] = useState("");

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const load = async () => {
    setLoading(true);
    const weekEnd = addDays(weekStart, 7);
    const [{ data: a }, { data: p }] = await Promise.all([
      supabase
        .from("appointments")
        .select("*")
        .gte("start_time", weekStart.toISOString())
        .lt("start_time", weekEnd.toISOString())
        .order("start_time"),
      supabase.from("patients").select("id, name, email").order("name"),
    ]);
    setAppts((a as Appt[]) || []);
    setPatients((p as Patient[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
    const channel = supabase
      .channel("appts-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "appointments" },
        () => load()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekStart]);

  const resetForm = () => {
    setEditing(null);
    setPatientId("");
    setTitle("Therapy Session");
    setDate(format(new Date(), "yyyy-MM-dd"));
    setStartTime("10:00");
    setDuration("45");
    setMode("video");
    setNotes("");
  };

  const openNew = () => {
    resetForm();
    setOpen(true);
  };

  const openEdit = (a: Appt) => {
    setEditing(a);
    setPatientId(a.patient_id);
    setTitle(a.title);
    const s = new Date(a.start_time);
    const e = new Date(a.end_time);
    setDate(format(s, "yyyy-MM-dd"));
    setStartTime(format(s, "HH:mm"));
    setDuration(String(Math.max(15, Math.round((+e - +s) / 60000))));
    setMode(a.mode);
    setNotes(a.notes ?? "");
    setOpen(true);
  };

  const save = async () => {
    if (!patientId || !date || !startTime) {
      toast.error("Patient, date, and time are required");
      return;
    }
    const start = new Date(`${date}T${startTime}`);
    const end = new Date(start.getTime() + parseInt(duration) * 60000);
    const room =
      editing?.meeting_room_id ?? `aiish-${crypto.randomUUID().slice(0, 8)}`;

    const payload = {
      patient_id: patientId,
      title,
      notes: notes || null,
      start_time: start.toISOString(),
      end_time: end.toISOString(),
      mode,
      meeting_room_id: room,
    };

    const { error } = editing
      ? await supabase.from("appointments").update(payload).eq("id", editing.id)
      : await supabase.from("appointments").insert(payload);

    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(editing ? "Appointment updated" : "Appointment scheduled");
    setOpen(false);
    resetForm();
    load();
  };

  const remove = async (id: string) => {
    const { error } = await supabase
      .from("appointments")
      .update({ status: "cancelled" })
      .eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Appointment cancelled");
      load();
    }
  };

  const join = (a: Appt) => {
    if (a.meeting_room_id) {
      supabase
        .from("appointments")
        .update({
          status: "in_progress",
          therapist_joined_at: new Date().toISOString(),
        })
        .eq("id", a.id);
      navigate(`/video/${a.meeting_room_id}?apt=${a.id}`);
    }
  };

  const apptsByDay = (d: Date) =>
    appts.filter((a) => isSameDay(new Date(a.start_time), d));

  const patientName = (id: string) =>
    patients.find((p) => p.id === id)?.name ?? "Unknown";

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20">
      <NavHeader title="Schedule" showBack backTo="/therapist" />
      <main className="container mx-auto px-4 py-6 max-w-5xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5"
        >
          {/* Week nav */}
          <div className="flex items-center justify-between gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setWeekStart(addDays(weekStart, -7))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="text-center">
              <p className="text-sm text-muted-foreground">Week of</p>
              <p className="font-bold font-heading">
                {format(weekStart, "MMM d")} – {format(addDays(weekStart, 6), "MMM d, yyyy")}
              </p>
            </div>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setWeekStart(addDays(weekStart, 7))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }))
              }
            >
              Today
            </Button>
            <Button onClick={openNew} size="sm" className="ml-auto gap-2">
              <Plus className="h-4 w-4" /> New Appointment
            </Button>
          </div>

          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
              {weekDays.map((d) => {
                const dayAppts = apptsByDay(d);
                const isToday = isSameDay(d, new Date());
                return (
                  <Card
                    key={d.toString()}
                    className={cn(
                      "border-2 min-h-[160px]",
                      isToday && "border-primary/60 bg-primary/5"
                    )}
                  >
                    <CardContent className="p-3 space-y-2">
                      <div className="text-center pb-2 border-b border-border">
                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                          {format(d, "EEE")}
                        </p>
                        <p
                          className={cn(
                            "text-lg font-bold font-heading",
                            isToday && "text-primary"
                          )}
                        >
                          {format(d, "d")}
                        </p>
                      </div>
                      {dayAppts.length === 0 ? (
                        <p className="text-[10px] text-muted-foreground text-center pt-2">
                          —
                        </p>
                      ) : (
                        dayAppts.map((a) => (
                          <button
                            key={a.id}
                            onClick={() => openEdit(a)}
                            className={cn(
                              "w-full text-left rounded-lg border px-2 py-1.5 hover:opacity-80 transition",
                              STATUS_TINT[a.status] ?? STATUS_TINT.scheduled
                            )}
                          >
                            <p className="text-[10px] font-bold">
                              {format(new Date(a.start_time), "HH:mm")}
                            </p>
                            <p className="text-xs font-semibold truncate">
                              {patientName(a.patient_id)}
                            </p>
                            <p className="text-[10px] truncate opacity-80">
                              {a.title}
                            </p>
                          </button>
                        ))
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Today's queue (waiting room) */}
          <Card className="border-2 bg-gradient-to-br from-warning/10 to-warning/0">
            <CardContent className="p-5">
              <h3 className="font-bold font-heading mb-3 flex items-center gap-2">
                <Clock className="h-4 w-4 text-warning" />
                Virtual Waiting Room
              </h3>
              {(() => {
                const waiting = appts.filter(
                  (a) => a.status === "in_waiting_room"
                );
                if (waiting.length === 0)
                  return (
                    <p className="text-sm text-muted-foreground">
                      No patients waiting
                    </p>
                  );
                return (
                  <div className="space-y-2">
                    {waiting.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-lg bg-background border-2 border-warning/30 animate-pulse"
                      >
                        <div>
                          <p className="font-bold">{patientName(a.patient_id)}</p>
                          <p className="text-xs text-muted-foreground">
                            Waiting since{" "}
                            {format(new Date(a.start_time), "HH:mm")}
                          </p>
                        </div>
                        <Button size="sm" onClick={() => join(a)} className="gap-2">
                          <Video className="h-4 w-4" />
                          Admit
                        </Button>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </CardContent>
          </Card>
        </motion.div>
      </main>

      {/* Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Appointment" : "New Appointment"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Patient</Label>
              <Select value={patientId} onValueChange={setPatientId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select patient" />
                </SelectTrigger>
                <SelectContent>
                  {patients.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Title</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1.5 col-span-2">
                <Label>Date</Label>
                <Input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Time</Label>
                <Input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label>Duration (min)</Label>
                <Select value={duration} onValueChange={setDuration}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[15, 30, 45, 60, 90].map((m) => (
                      <SelectItem key={m} value={String(m)}>
                        {m} min
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Mode</Label>
                <Select value={mode} onValueChange={setMode}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="video">
                      <span className="flex items-center gap-2">
                        <Video className="h-3.5 w-3.5" /> Video
                      </span>
                    </SelectItem>
                    <SelectItem value="in_person">
                      <span className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5" /> In-person
                      </span>
                    </SelectItem>
                    <SelectItem value="phone">
                      <span className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5" /> Phone
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-2">
            {editing && (
              <>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    remove(editing.id);
                    setOpen(false);
                  }}
                  className="gap-2 mr-auto"
                >
                  <Trash2 className="h-4 w-4" /> Cancel
                </Button>
                {editing.mode === "video" && editing.meeting_room_id && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setOpen(false);
                      join(editing);
                    }}
                    className="gap-2"
                  >
                    <Video className="h-4 w-4" /> Join
                  </Button>
                )}
              </>
            )}
            <Button onClick={save} className="gap-2">
              <CheckCircle2 className="h-4 w-4" />
              {editing ? "Update" : "Schedule"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
