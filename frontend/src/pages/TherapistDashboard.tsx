import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardShell } from "@/components/DashboardShell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Users,
  Clock,
  Loader2,
  UserX,
  MessageSquare,
  Inbox,
  Activity,
  TrendingUp,
  AlertCircle,
  ArrowRight,
  DatabaseBackup,
  RefreshCw,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { toast } from "sonner";
import {
  fetchAllPages,
  hasAccuracyResult,
  isPracticeEvent,
  localDayAtOffset,
  localDayKey,
  parsePracticeDate,
  practiceDayKey,
} from "@/lib/practiceData";

interface RecentMessage {
  id: string;
  patient_id: string;
  content: string;
  created_at: string;
  sender_role: string;
  read_at: string | null;
  patient_name?: string;
}

type PatientStatus = "active" | "needs-attention" | "inactive";

interface PatientRow {
  id: string;
  name: string;
  email: string;
  age: number | null;
  gender: string | null;
  phone: string | null;
  preferred_language: string | null;
  condition: string | null;
  created_at: string;
  sessionCount: number;
  lastSeen: string | null;
  status: PatientStatus;
  complianceWeek: number; // sessions this week (0..n)
}

interface MonitorAttempt {
  id: string;
  accuracy_score: number | null;
  is_correct: boolean | null;
  category: string;
  created_at: string;
}

interface MonitorAppointment {
  id: string;
  title: string;
  start_time: string;
  status: string;
  mode: string;
}

function classifyStatus(lastSeen: string | null): PatientStatus {
  if (!lastSeen) return "inactive";
  const days = (Date.now() - parsePracticeDate(lastSeen).getTime()) / (1000 * 60 * 60 * 24);
  if (days <= 3) return "active";
  if (days <= 7) return "needs-attention";
  return "inactive";
}

const statusMeta: Record<PatientStatus, { label: string; className: string; dot: string }> = {
  "active": {
    label: "Active",
    className: "bg-success/15 text-success border border-success/40",
    dot: "bg-success",
  },
  "needs-attention": {
    label: "Needs attention",
    className: "bg-warning/15 text-warning border border-warning/40",
    dot: "bg-warning",
  },
  "inactive": {
    label: "Inactive",
    className: "bg-destructive/15 text-destructive border border-destructive/40",
    dot: "bg-destructive",
  },
};

export default function TherapistDashboard() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [rosterError, setRosterError] = useState(false);
  const [rosterRetry, setRosterRetry] = useState(0);
  const [monitorRetry, setMonitorRetry] = useState(0);
  const [recentMessages, setRecentMessages] = useState<RecentMessage[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState<"all" | PatientStatus>("all");
  const [selectedPatientId, setSelectedPatientId] = useState<string>("");
  const [monitorAttempts, setMonitorAttempts] = useState<MonitorAttempt[]>([]);
  const [monitorAppointments, setMonitorAppointments] = useState<MonitorAppointment[]>([]);
  const [monitorLoading, setMonitorLoading] = useState(false);
  const [monitorError, setMonitorError] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    (async () => {
      setLoading(true);
      setRosterError(false);
      const { data: pts, error } = await supabase
        .from("patients")
        .select("id, name, email, age, gender, phone, preferred_language, condition, created_at")
        .order("created_at", { ascending: false });

      if (error || !pts) {
        console.error("Could not load therapist patient roster", error);
        setRosterError(true);
        setLoading(false);
        return;
      }

      const patientIds = pts.map((patient) => patient.id);
      const sessionResult = patientIds.length
        ? await fetchAllPages((start, end) =>
            supabase
              .from("therapy_sessions")
              .select("id, patient_id, start_time")
              .in("patient_id", patientIds)
              .order("start_time", { ascending: false })
              .order("id", { ascending: false })
              .range(start, end)
          )
        : { data: [], error: null };
      if (sessionResult.error || !sessionResult.data) {
        console.error("Could not load patient session history", sessionResult.error);
        setRosterError(true);
        setLoading(false);
        return;
      }

      const week = 7 * 24 * 60 * 60 * 1000;
      const now = Date.now();
      const sessionMap = new Map<
        string,
        { count: number; latest: string | null; weekCount: number }
      >();
      sessionResult.data.forEach((s) => {
        const cur = sessionMap.get(s.patient_id) ?? { count: 0, latest: null, weekCount: 0 };
        cur.count += 1;
        const startTime = parsePracticeDate(s.start_time);
        if (!cur.latest || startTime > parsePracticeDate(cur.latest)) cur.latest = s.start_time;
        if (now - startTime.getTime() < week) cur.weekCount += 1;
        sessionMap.set(s.patient_id, cur);
      });

      const patientList: PatientRow[] = pts.map((p) => {
        const s = sessionMap.get(p.id);
        const lastSeen = s?.latest ?? null;
        return {
          ...p,
          sessionCount: s?.count ?? 0,
          lastSeen,
          status: classifyStatus(lastSeen),
          complianceWeek: s?.weekCount ?? 0,
        };
      });
      setPatients(patientList);
      setSelectedPatientId((current) =>
        patientList.some((patient) => patient.id === current)
          ? current
          : patientList[0]?.id ?? ""
      );

      const { data: msgs } = patientIds.length
        ? await supabase
            .from("secure_messages")
            .select("id, patient_id, content, created_at, sender_role, read_at")
            .eq("sender_role", "patient")
            .in("patient_id", patientIds)
            .order("created_at", { ascending: false })
            .limit(6)
        : { data: [] as any[] };

      const nameMap = new Map(patientList.map((p) => [p.id, p.name]));
      setRecentMessages(
        (msgs ?? []).map((m) => ({ ...m, patient_name: nameMap.get(m.patient_id) }))
      );
      setUnreadCount((msgs ?? []).filter((m) => !m.read_at).length);

      setLoading(false);
    })();
  }, [user?.id, rosterRetry]);

  useEffect(() => {
    if (patients.length === 0) {
      if (selectedPatientId) setSelectedPatientId("");
      return;
    }
    if (!patients.some((patient) => patient.id === selectedPatientId)) {
      setSelectedPatientId(patients[0].id);
    }
  }, [patients, selectedPatientId]);

  useEffect(() => {
    if (!selectedPatientId) return;
    const loadMonitoring = async () => {
      setMonitorLoading(true);
      const [attemptResult, { data: appointments }] = await Promise.all([
        fetchAllPages((start, end) =>
          supabase
            .from("speech_attempts")
            .select("id, accuracy_score, is_correct, category, created_at")
            .eq("patient_id", selectedPatientId)
            .order("created_at", { ascending: false })
            .order("id", { ascending: false })
            .range(start, end)
        ),
        supabase
          .from("appointments")
          .select("id, title, start_time, status, mode")
          .eq("patient_id", selectedPatientId)
          .order("start_time", { ascending: false })
          .limit(6),
      ]);
      if (attemptResult.error || !attemptResult.data) {
        console.error("Could not load patient practice monitoring", attemptResult.error);
        setMonitorAttempts([]);
        setMonitorError(true);
      } else {
        setMonitorAttempts(
          (attemptResult.data as MonitorAttempt[]).filter(isPracticeEvent)
        );
        setMonitorError(false);
      }
      setMonitorAppointments((appointments as MonitorAppointment[]) || []);
      setMonitorLoading(false);
    };
    loadMonitoring();
    const channel = supabase
      .channel(`patient-monitor-${selectedPatientId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "speech_attempts", filter: `patient_id=eq.${selectedPatientId}` },
        loadMonitoring
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "appointments", filter: `patient_id=eq.${selectedPatientId}` },
        loadMonitoring
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedPatientId, monitorRetry]);

  const total = patients.length;
  const active = patients.filter((p) => p.status === "active").length;
  const attention = patients.filter((p) => p.status === "needs-attention").length;
  const inactive = patients.filter((p) => p.status === "inactive").length;

  const visible = filter === "all" ? patients : patients.filter((p) => p.status === filter);
  const selectedPatient = patients.find((p) => p.id === selectedPatientId) ?? patients[0];
  const scoredMonitorAttempts = monitorAttempts.filter(hasAccuracyResult);
  const monitorAverage = scoredMonitorAttempts.length
    ? Math.round(
        scoredMonitorAttempts.reduce((sum, attempt) => sum + attempt.accuracy_score, 0) /
          scoredMonitorAttempts.length
      )
    : null;
  const monitorCorrect = scoredMonitorAttempts.length
    ? Math.round(
        (scoredMonitorAttempts.filter((attempt) => attempt.is_correct === true).length /
          scoredMonitorAttempts.length) *
          100
      )
    : null;
  const weekStartKey = localDayKey(localDayAtOffset(new Date(), -6));
  const todayKey = localDayKey(new Date());
  const monitorWeekCount = monitorAttempts.filter((attempt) => {
    const key = practiceDayKey(attempt.created_at);
    return key >= weekStartKey && key <= todayKey;
  }).length;

  return (
    <DashboardShell
      title="Clinician Console"
      subtitle="Real-time view across your patient roster"
      actions={
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5"
            disabled={loading || monitorLoading}
            onClick={() => {
              setRosterRetry((retry) => retry + 1);
              setMonitorRetry((retry) => retry + 1);
            }}
          >
            <RefreshCw className={`h-4 w-4 ${loading || monitorLoading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh data</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5"
            onClick={async () => {
              const t = toast.loading("Syncing to external database…");
              const { data, error } = await supabase.functions.invoke("mirror-external-db");
              toast.dismiss(t);
              if (error) {
                return toast.error(
                  error.message.includes("non-2xx")
                    ? "Sync failed: external DB URL is not reachable. Use a public pooled Postgres connection string, not localhost."
                    : error.message
                );
              }
              const total = Object.values(data?.report ?? {}).reduce(
                (a: number, b: any) => a + (typeof b === "number" && b > 0 ? b : 0),
                0
              );
              toast.success(`Synced ${total} rows to your Postgres.`);
            }}
          >
            <DatabaseBackup className="h-4 w-4" />
            <span className="hidden sm:inline">Sync DB</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="relative gap-1.5"
            onClick={() => navigate("/messages")}
          >
            <MessageSquare className="h-4 w-4" />
            <span className="hidden sm:inline">Inbox</span>
            {unreadCount > 0 && (
              <Badge className="absolute -top-1.5 -right-1.5 h-4 min-w-4 px-1 bg-destructive text-destructive-foreground text-[10px]">
                {unreadCount}
              </Badge>
            )}
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* KPI row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Kpi label="Total patients" value={total} icon={<Users className="h-4 w-4" />} delay={0} />
          <Kpi
            label="Active"
            value={active}
            icon={<Activity className="h-4 w-4 text-success" />}
            delay={0.05}
            tint="text-success"
          />
          <Kpi
            label="Need attention"
            value={attention}
            icon={<AlertCircle className="h-4 w-4 text-warning" />}
            delay={0.1}
            tint="text-warning"
          />
          <Kpi
            label="Unread messages"
            value={unreadCount}
            icon={<Inbox className="h-4 w-4 text-accent" />}
            delay={0.15}
          />
        </div>

        <section className="glass-card p-5 space-y-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="font-heading font-bold text-lg">Patient monitoring</h2>
              <p className="text-xs text-muted-foreground">
                Select a patient to review progress, appointments, and recent practice.
              </p>
            </div>
            <Select value={selectedPatientId} onValueChange={setSelectedPatientId} disabled={patients.length === 0}>
              <SelectTrigger className="w-full md:w-[260px] bg-background/60">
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

          {!selectedPatient ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No patients available for monitoring yet.
            </div>
          ) : monitorLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : monitorError ? (
            <p role="alert" className="text-sm text-destructive text-center py-8">
              Practice history could not be loaded, so monitoring totals are hidden.
            </p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="rounded-lg border border-border/50 bg-background/40 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-heading font-bold truncate">{selectedPatient.name}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {selectedPatient.condition || "General therapy"}
                    </p>
                  </div>
                  <Badge className={statusMeta[selectedPatient.status].className}>
                    {statusMeta[selectedPatient.status].label}
                  </Badge>
                </div>
                <div className="space-y-2">
                  <div className="space-y-1 text-xs text-muted-foreground">
                    <p className="truncate">Email: {selectedPatient.email}</p>
                    {selectedPatient.phone && <p>Phone: {selectedPatient.phone}</p>}
                    <p>
                      {[selectedPatient.age ? `Age ${selectedPatient.age}` : null,
                        selectedPatient.gender,
                        selectedPatient.preferred_language === "kn"
                          ? "Kannada"
                          : selectedPatient.preferred_language === "en"
                          ? "English"
                          : null]
                        .filter(Boolean)
                        .join(" · ") || "Profile details not provided"}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Average accuracy</span>
                    <span>{monitorAverage === null ? "—" : `${monitorAverage}%`}</span>
                  </div>
                  <Progress value={monitorAverage ?? 0} className="h-2" />
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <MonitorStat label="Attempts" value={monitorAttempts.length} />
                  <MonitorStat label="This week" value={monitorWeekCount} />
                  <MonitorStat label="Correct" value={monitorCorrect === null ? "—" : `${monitorCorrect}%`} />
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={() => navigate(`/therapist/patient/${selectedPatient.id}`)}
                >
                  Open full patient record
                </Button>
              </div>

              <div className="rounded-lg border border-border/50 bg-background/40 p-4 space-y-3">
                <h3 className="font-heading font-bold text-sm flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" />
                  Appointment updates
                </h3>
                {monitorAppointments.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-6 text-center">No appointments yet.</p>
                ) : (
                  <div className="space-y-2">
                    {monitorAppointments.slice(0, 4).map((appointment) => (
                      <div key={appointment.id} className="flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{appointment.title}</p>
                          <p className="text-muted-foreground">
                            {new Date(appointment.start_time).toLocaleString([], {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>
                        <Badge variant="outline" className="capitalize shrink-0 text-[10px]">
                          {appointment.status.replace("_", " ")}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-border/50 bg-background/40 p-4 space-y-3">
                <h3 className="font-heading font-bold text-sm flex items-center gap-2">
                  <Activity className="h-4 w-4 text-success" />
                  Recent practice
                </h3>
                {monitorAttempts.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-6 text-center">No practice attempts yet.</p>
                ) : (
                  <div className="space-y-2">
                    {monitorAttempts.slice(0, 5).map((attempt) => (
                      <div key={attempt.id} className="flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-semibold capitalize truncate">
                            {attempt.category.replace("_", " ")}
                          </p>
                          <p className="text-muted-foreground">
                            {parsePracticeDate(attempt.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <span className="font-heading font-bold text-foreground shrink-0">
                          {attempt.accuracy_score === null
                            ? "Completed"
                            : `${attempt.accuracy_score}%`}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Patient roster */}
          <div className="lg:col-span-2 glass-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h2 className="font-heading font-bold text-lg">Patient roster</h2>
                <p className="text-xs text-muted-foreground">
                  Click a patient to open their deep-dive profile
                </p>
              </div>
              <div className="flex gap-1 p-1 rounded-lg bg-background/40 border border-border/50">
                {(["all", "active", "needs-attention", "inactive"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`text-[11px] px-2.5 py-1 rounded-md font-semibold transition ${
                      filter === f
                        ? "bg-primary/20 text-primary"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {f === "all" ? "All" : statusMeta[f].label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="flex justify-center py-16">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : rosterError ? (
              <div role="alert" className="text-center py-12 space-y-3">
                <p className="text-sm text-destructive">
                  The patient roster could not be loaded. Please try again.
                </p>
                <Button size="sm" variant="outline" onClick={() => setRosterRetry((retry) => retry + 1)}>
                  Try again
                </Button>
              </div>
            ) : visible.length === 0 ? (
              <div className="text-center py-12 space-y-2">
                <UserX className="h-10 w-10 mx-auto text-muted-foreground" />
                <p className="font-heading font-bold">
                  {patients.length === 0
                    ? "No patients yet"
                    : "No patients in this filter"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Patients appear here after they choose you as their therapist from their dashboard.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {visible.map((p, i) => {
                  const meta = statusMeta[p.status];
                  return (
                    <motion.button
                      key={p.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.03 }}
                      whileHover={{ x: 2 }}
                      onClick={() => navigate(`/therapist/patient/${p.id}`)}
                      className="w-full text-left rounded-xl border border-border/50 bg-background/40 hover:bg-background/70 hover:border-primary/40 transition p-3 flex items-center gap-3"
                    >
                      <Avatar className="h-10 w-10 shrink-0">
                        <AvatarFallback className="bg-gradient-to-br from-primary to-accent text-primary-foreground text-xs font-bold">
                          {p.name?.[0]?.toUpperCase() ?? "P"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-heading font-bold text-sm truncate">{p.name}</h4>
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${meta.className}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                            {meta.label}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {p.age ? `Age ${p.age} · ` : ""}
                          {p.condition || "—"}
                        </p>
                      </div>
                      <div className="hidden sm:flex items-center gap-4 text-[11px] text-muted-foreground shrink-0">
                        <div className="text-center">
                          <div className="font-heading font-bold text-base text-foreground">
                            {p.complianceWeek}
                          </div>
                          <div className="uppercase tracking-wider">wk</div>
                        </div>
                        {p.lastSeen ? (
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {parsePracticeDate(p.lastSeen).toLocaleDateString()}
                          </div>
                        ) : (
                          <span className="italic">Never</span>
                        )}
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    </motion.button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right column: recent messages */}
          <div className="space-y-4">
            <Card className="glass-card border-0">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading font-bold flex items-center gap-2">
                    <Inbox className="h-4 w-4 text-accent" />
                    Recent messages
                  </h3>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-xs h-7"
                    onClick={() => navigate("/messages")}
                  >
                    View all →
                  </Button>
                </div>
                {recentMessages.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-6">
                    No patient messages yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {recentMessages.map((m) => (
                      <button
                        key={m.id}
                        onClick={async () => {
                          if (!m.read_at) {
                            await supabase
                              .from("secure_messages")
                              .update({ read_at: new Date().toISOString() })
                              .eq("id", m.id);
                          }
                          navigate(`/messages/${m.patient_id}`);
                        }}
                        className="w-full text-left rounded-lg border border-border/50 bg-background/40 hover:bg-background/70 hover:border-primary/40 transition p-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-semibold text-xs truncate">
                            {m.patient_name || "Patient"}
                          </span>
                          {!m.read_at && (
                            <span className="h-1.5 w-1.5 rounded-full bg-accent shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground line-clamp-2">
                          {m.content}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="glass-card border-0 glass-accent">
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  <h3 className="font-heading font-bold text-sm">Cohort pulse</h3>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <PulseStat label="Active" value={active} tone="bg-success" />
                  <PulseStat label="Attn." value={attention} tone="bg-warning" />
                  <PulseStat label="Idle" value={inactive} tone="bg-destructive" />
                </div>
                <p className="text-[11px] text-muted-foreground pt-1">
                  Status is computed from each patient's most recent session.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

function Kpi({
  label,
  value,
  icon,
  delay = 0,
  tint,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  delay?: number;
  tint?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: "easeOut" }}
      className="glass-card p-5"
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] uppercase tracking-widest text-muted-foreground font-semibold">
          {label}
        </span>
        <div className="h-7 w-7 rounded-lg glass-accent flex items-center justify-center">
          {icon}
        </div>
      </div>
      <span className={`metric-number ${tint ?? ""}`}>{value}</span>
    </motion.div>
  );
}

function PulseStat({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-lg bg-background/40 border border-border/50 p-2 text-center">
      <div className={`h-1.5 w-6 rounded-full mx-auto mb-1 ${tone}`} />
      <div className="font-heading font-extrabold text-xl">{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
    </div>
  );
}

function MonitorStat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-lg bg-card/60 border border-border/50 p-2 text-center">
      <div className="font-heading font-extrabold text-lg text-foreground">{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
    </div>
  );
}
