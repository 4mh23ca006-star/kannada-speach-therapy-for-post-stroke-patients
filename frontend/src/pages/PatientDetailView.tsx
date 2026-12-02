import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { useLanguage } from "@/contexts/LanguageContext";
import { NavHeader } from "@/components/NavHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress as ProgressBar } from "@/components/ui/progress";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Loader2,
  Mail,
  Phone,
  MapPin,
  Activity,
  Target,
  Flame,
  Trophy,
  Sparkles,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Calendar,
  FileSignature,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  fetchAllPages,
  getPracticeStreak,
  hasAccuracyResult,
  isPracticeEvent,
  localDayAtOffset,
  localDayKey,
  parsePracticeDate,
  practiceDayKey,
} from "@/lib/practiceData";
import { cn } from "@/lib/utils";
import { EhrPanel } from "@/components/EhrPanel";
import { SoapNoteEditor } from "@/components/SoapNoteEditor";
import { CustomPracticeWords } from "@/components/CustomPracticeWords";
import { TherapistAssessmentPanel } from "@/components/TherapistAssessmentPanel";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useNavigate } from "react-router-dom";
import { MessageSquare, ClipboardList } from "lucide-react";

interface Patient {
  id: string;
  name: string;
  email: string;
  age: number | null;
  gender: string | null;
  phone: string | null;
  preferred_language: string | null;
  condition: string | null;
  address: string | null;
  avatar_url: string | null;
  created_at: string;
}

interface Attempt {
  id: string;
  session_id: string | null;
  exercise_text: string;
  accuracy_score: number | null;
  is_correct: boolean | null;
  category: string;
  created_at: string;
  spoken_text: string | null;
  feedback_text: string | null;
}

const CAT_LABELS: Record<string, { en: string; emoji: string }> = {
  vowels: { en: "Vowels", emoji: "ಅ" },
  consonants: { en: "Consonants", emoji: "ಕ" },
  words: { en: "Words", emoji: "ಪ" },
  sentences: { en: "Sentences", emoji: "📝" },
  picture_naming: { en: "Picture Naming", emoji: "🖼️" },
  oral_motor: { en: "Oral-Motor", emoji: "😀" },
  breathing: { en: "Breathing", emoji: "🌬️" },
  matching: { en: "Matching", emoji: "🧩" },
};

const ALL_CATS = Object.keys(CAT_LABELS);

export default function PatientDetailView() {
  const { id } = useParams<{ id: string }>();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [sessionCount, setSessionCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [activeCat, setActiveCat] = useState<string>("all");

  const load = async () => {
    if (!id) return;
    setLoading(true);
    setLoadError(false);
    const [patientResult, attemptResult] = await Promise.all([
      supabase
        .from("patients")
        .select(
          "id, name, email, age, gender, phone, preferred_language, condition, address, avatar_url, created_at"
        )
        .eq("id", id)
        .maybeSingle(),
      fetchAllPages((start, end) =>
        supabase
          .from("speech_attempts")
          .select(
            "id, session_id, exercise_text, accuracy_score, is_correct, category, created_at, spoken_text, feedback_text"
          )
          .eq("patient_id", id)
          .order("created_at", { ascending: true })
          .order("id", { ascending: true })
          .range(start, end)
      ),
    ]);
    if (patientResult.error || attemptResult.error || !attemptResult.data) {
      console.error(
        "Could not load patient practice history",
        patientResult.error || attemptResult.error
      );
      setLoadError(true);
      setLoading(false);
      return;
    }
    const practiceAttempts = (attemptResult.data as Attempt[]).filter(isPracticeEvent);
    setPatient(patientResult.data as Patient | null);
    setAttempts(practiceAttempts);
    setSessionCount(
      new Set(practiceAttempts.map((attempt) => attempt.session_id).filter(Boolean)).size
    );
    setLoading(false);
  };

  useEffect(() => {
    load();
    if (!id) return;
    const channel = supabase
      .channel(`patient-detail-${id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "speech_attempts",
          filter: `patient_id=eq.${id}`,
        },
        () => load()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // ---- Derived stats ----
  const total = attempts.length;
  const scoredAttempts = attempts.filter(hasAccuracyResult);
  const correct = scoredAttempts.filter((attempt) => attempt.is_correct === true).length;
  const successRate = scoredAttempts.length
    ? Math.round((correct / scoredAttempts.length) * 100)
    : 0;
  const avgScore = scoredAttempts.length
    ? Math.round(
        scoredAttempts.reduce((sum, attempt) => sum + attempt.accuracy_score, 0) /
          scoredAttempts.length
      )
    : null;
  const bestScore = scoredAttempts.length
    ? Math.max(...scoredAttempts.map((attempt) => attempt.accuracy_score))
    : null;

  const streak = getPracticeStreak(attempts.map((attempt) => attempt.created_at));

  // Weekly trend
  const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const today = new Date();
  const weeklyData = Array.from({ length: 7 }, (_, i) => {
    const d = localDayAtOffset(today, i - 6);
    const dayKey = localDayKey(d);
    const dayAttempts = attempts.filter(
      (a) => practiceDayKey(a.created_at) === dayKey
    );
    const dayScored = dayAttempts.filter(hasAccuracyResult);
    const score = dayScored.length
      ? Math.round(
          dayScored.reduce((sum, attempt) => sum + attempt.accuracy_score, 0) /
            dayScored.length
        )
      : 0;
    return { day: dayLabels[d.getDay()], score: dayScored.length ? score : null, attempts: dayAttempts.length };
  });

  const categoryData = ALL_CATS.map((c) => {
    const list = attempts.filter((a) => a.category === c);
    const scored = list.filter(hasAccuracyResult);
    return {
      key: c,
      label: CAT_LABELS[c].en,
      emoji: CAT_LABELS[c].emoji,
      count: list.length,
      avg: scored.length
        ? Math.round(
            scored.reduce((sum, attempt) => sum + attempt.accuracy_score, 0) / scored.length
          )
        : null,
    };
  });

  const filtered =
    activeCat === "all"
      ? attempts
      : attempts.filter((a) => a.category === activeCat);

  const recent = useMemo(() => [...filtered].reverse().slice(0, 30), [filtered]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <NavHeader showBack backTo="/therapist" />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen flex flex-col">
        <NavHeader showBack backTo="/therapist" />
        <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6">
          <p role="alert" className="text-sm text-destructive">
            Patient progress could not be loaded completely, so totals are hidden.
          </p>
          <Button variant="link" onClick={() => void load()}>
            Try again
          </Button>
        </div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="min-h-screen flex flex-col">
        <NavHeader title="Patient not found" showBack backTo="/therapist" />
      </div>
    );
  }

  const initials =
    patient.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "P";

  const stats = [
    { icon: Activity, label: "Sessions", value: sessionCount, tint: "from-primary/15 to-primary/5", color: "text-primary" },
    { icon: Target, label: "Attempts", value: total, tint: "from-accent/15 to-accent/5", color: "text-accent" },
    { icon: Flame, label: "Day Streak", value: streak, tint: "from-orange-500/15 to-orange-500/5", color: "text-orange-500" },
    { icon: Trophy, label: "Best", value: bestScore === null ? "—" : `${bestScore}%`, tint: "from-yellow-500/15 to-yellow-500/5", color: "text-yellow-500" },
    { icon: TrendingUp, label: "Avg", value: avgScore === null ? "—" : `${avgScore}%`, tint: "from-success/15 to-success/5", color: "text-success" },
    { icon: Sparkles, label: "Success", value: scoredAttempts.length ? `${successRate}%` : "—", tint: "from-purple-500/15 to-purple-500/5", color: "text-purple-500" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-background to-secondary/20">
      <NavHeader title={patient.name} showBack backTo="/therapist" />
      <main className="flex-1 container mx-auto px-4 py-6 max-w-3xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Profile header */}
          <Card className="border-2 bg-gradient-to-br from-card via-card to-primary/5 overflow-hidden">
            <CardContent className="p-5">
              <div className="flex items-start gap-4">
                <Avatar className="h-20 w-20 ring-4 ring-primary/20 shadow-md shrink-0">
                  {patient.avatar_url ? (
                    <AvatarImage src={patient.avatar_url} alt={patient.name} />
                  ) : null}
                  <AvatarFallback className="text-xl bg-gradient-to-br from-primary to-accent text-primary-foreground font-bold">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <h2 className="text-xl font-extrabold font-heading truncate">{patient.name}</h2>
                  <div className="flex flex-wrap gap-1.5">
                    {patient.condition && <Badge variant="secondary">{patient.condition}</Badge>}
                    {patient.age && <Badge variant="outline">Age {patient.age}</Badge>}
                    {patient.gender && <Badge variant="outline" className="capitalize">{patient.gender}</Badge>}
                    {patient.preferred_language && (
                      <Badge variant="outline">
                        {patient.preferred_language === "kn" ? "Kannada" : "English"}
                      </Badge>
                    )}
                  </div>
                  <div className="space-y-0.5 pt-1 text-xs text-muted-foreground">
                    <p className="flex items-center gap-1.5"><Mail className="h-3 w-3" /> {patient.email}</p>
                    {patient.phone && <p className="flex items-center gap-1.5"><Phone className="h-3 w-3" /> {patient.phone}</p>}
                    {patient.address && <p className="flex items-start gap-1.5"><MapPin className="h-3 w-3 mt-0.5" /> {patient.address}</p>}
                    <p className="flex items-center gap-1.5"><Calendar className="h-3 w-3" /> Joined {new Date(patient.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Stat tiles */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
            {stats.map((s, i) => (
              <Card key={i} className={cn("border-2 bg-gradient-to-br", s.tint)}>
                <CardContent className="p-3 text-center space-y-1">
                  <div className="mx-auto w-8 h-8 rounded-xl bg-background/80 flex items-center justify-center">
                    <s.icon className={cn("h-4 w-4", s.color)} />
                  </div>
                  <p className="text-base sm:text-lg font-bold font-heading">{s.value}</p>
                  <p className="text-[10px] text-muted-foreground leading-tight">{s.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Weekly trend */}
          <Card className="border-2">
            <CardContent className="p-5">
              <h3 className="font-bold font-heading mb-4">7-Day Trend</h3>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={weeklyData}>
                  <defs>
                    <linearGradient id="patientScoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                  <Area type="monotone" dataKey="score" stroke="hsl(var(--primary))" strokeWidth={2.5} fill="url(#patientScoreGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Category performance */}
          {/* Clinical workspace */}
          <Card className="border-2 overflow-hidden">
            <CardContent className="p-4">
              <Tabs defaultValue="ehr" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="ehr" className="gap-1.5 text-xs">
                    <ClipboardList className="h-3.5 w-3.5" /> EHR
                  </TabsTrigger>
                  <TabsTrigger value="soap" className="gap-1.5 text-xs">
                    <FileSignature className="h-3.5 w-3.5" /> SOAP
                  </TabsTrigger>
                  <TabsTrigger value="assess" className="gap-1.5 text-xs">
                    <Activity className="h-3.5 w-3.5" /> Assess
                  </TabsTrigger>
                  <TabsTrigger value="contact" className="gap-1.5 text-xs">
                    <MessageSquare className="h-3.5 w-3.5" /> Contact
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="ehr" className="mt-4">
                  {patient && <EhrPanel patientId={patient.id} />}
                </TabsContent>
                <TabsContent value="soap" className="mt-4">
                  {patient && <SoapNoteEditor patientId={patient.id} />}
                </TabsContent>
                <TabsContent value="assess" className="mt-4 space-y-5">
                  {patient && (
                    <TherapistAssessmentPanel
                      patientId={patient.id}
                      patientName={patient.name}
                      patientEmail={patient.email}
                      patientCondition={patient.condition}
                    />
                  )}

                  {patient && <PatientAssessmentsList patientId={patient.id} />}
                </TabsContent>
                <TabsContent value="contact" className="mt-4 space-y-2">
                  <Button
                    onClick={() => navigate(`/messages/${patient!.id}`)}
                    className="w-full gap-2"
                  >
                    <MessageSquare className="h-4 w-4" />
                    Open secure chat
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => navigate("/appointments")}
                    className="w-full gap-2"
                  >
                    <Calendar className="h-4 w-4" />
                    Schedule appointment
                  </Button>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <Card className="border-2">
            <CardContent className="p-5">
              <h3 className="font-bold font-heading mb-4">Performance by Category</h3>
              <div className="space-y-3">
                {categoryData.map((c) => (
                  <div key={c.key} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium flex items-center gap-1.5">
                        <span className="text-base">{c.emoji}</span>
                        {c.label}
                      </span>
                      <span className="text-muted-foreground">
                        {c.avg === null ? "—" : `${c.avg}%`}{" "}
                        <span className="text-xs">({c.count})</span>
                      </span>
                    </div>
                    <ProgressBar value={c.avg ?? 0} className="h-2" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Attempt history with filter */}
          <Card className="border-2">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold font-heading">Attempt History</h3>
                <Badge variant="outline">{filtered.length} attempts</Badge>
              </div>
              <div className="flex flex-wrap gap-1.5 mb-4">
                <Button
                  size="sm"
                  variant={activeCat === "all" ? "default" : "outline"}
                  onClick={() => setActiveCat("all")}
                  className="h-7 text-xs rounded-full"
                >
                  All
                </Button>
                {ALL_CATS.map((c) => (
                  <Button
                    key={c}
                    size="sm"
                    variant={activeCat === c ? "default" : "outline"}
                    onClick={() => setActiveCat(c)}
                    className="h-7 text-xs rounded-full"
                  >
                    <span className="mr-1">{CAT_LABELS[c].emoji}</span>
                    {CAT_LABELS[c].en}
                  </Button>
                ))}
              </div>
              {recent.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">
                  No attempts in this category yet
                </p>
              ) : (
                <ul className="divide-y divide-border max-h-[28rem] overflow-y-auto pr-1">
                  {recent.map((a) => (
                    <li key={a.id} className="flex items-start gap-3 py-2.5">
                      {a.is_correct === true ? (
                        <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" />
                      ) : a.is_correct === false ? (
                        <XCircle className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
                      ) : (
                        <Activity className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{a.exercise_text}</p>
                        <p className="text-xs text-muted-foreground">
                          <span className="mr-1">{CAT_LABELS[a.category]?.emoji ?? ""}</span>
                          {CAT_LABELS[a.category]?.en ?? a.category} ·{" "}
                          {parsePracticeDate(a.created_at).toLocaleString()}
                        </p>
                        {a.spoken_text && (
                          <p className="text-xs text-muted-foreground italic truncate">
                            heard: "{a.spoken_text}"
                          </p>
                        )}
                      </div>
                      <span
                        className={cn(
                          "font-bold whitespace-nowrap text-sm",
                          a.accuracy_score === null
                            ? "text-muted-foreground"
                            : a.accuracy_score >= 80
                            ? "text-success"
                            : a.accuracy_score >= 50
                            ? "text-warning"
                            : "text-destructive"
                        )}
                      >
                        {a.accuracy_score === null ? "Completed" : `${a.accuracy_score}%`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {patient && <CustomPracticeWords patientId={patient.id} mode="therapist" />}
        </motion.div>
      </main>
    </div>
  );
}

interface AssessmentRow {
  id: string;
  assessment_type: string;
  score: number | null;
  severity: string | null;
  created_at: string;
}

function PatientAssessmentsList({ patientId }: { patientId: string }) {
  const [rows, setRows] = useState<AssessmentRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("intake_assessments")
        .select("id, assessment_type, score, severity, created_at")
        .eq("patient_id", patientId)
        .order("created_at", { ascending: false })
        .limit(20);
      setRows((data as AssessmentRow[]) ?? []);
      setLoading(false);
    })();
  }, [patientId]);

  if (loading) {
    return (
      <div className="py-6 flex justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (rows.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-6">
        No assessments completed yet.
      </p>
    );
  }
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li
          key={r.id}
          className="flex items-center justify-between p-3 rounded-lg border-2 bg-card"
        >
          <div className="min-w-0">
            <p className="font-semibold text-sm uppercase">{r.assessment_type}</p>
            <p className="text-xs text-muted-foreground">
              {new Date(r.created_at).toLocaleDateString()} · {r.severity ?? "—"}
            </p>
          </div>
          <Badge
            variant="secondary"
            className={cn(
              "text-base font-bold",
              (r.score ?? 0) >= 15
                ? "bg-destructive/15 text-destructive"
                : (r.score ?? 0) >= 10
                ? "bg-warning/15 text-warning"
                : "bg-success/15 text-success"
            )}
          >
            {r.score ?? "—"}
          </Badge>
        </li>
      ))}
    </ul>
  );
}
