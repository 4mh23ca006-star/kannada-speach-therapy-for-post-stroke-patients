import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { NavHeader } from "@/components/NavHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress as ProgressBar } from "@/components/ui/progress";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";
import {
  Activity,
  Target,
  TrendingUp,
  Loader2,
  Flame,
  Trophy,
  CheckCircle2,
  XCircle,
  Sparkles,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import {
  fetchAllPages,
  getPracticeStreak,
  hasAccuracyResult,
  localDayAtOffset,
  localDayKey,
  parsePracticeDate,
  practiceDayKey,
  isPracticeEvent,
} from "@/lib/practiceData";
import { localizedSeverity } from "@/data/assessmentBank";
import { buildAssessmentMessage, categoryLabel } from "@/lib/assessmentTemplates";

interface Attempt {
  id?: string;
  session_id: string | null;
  accuracy_score: number | null;
  is_correct: boolean | null;
  category: string;
  exercise_text: string;
  created_at: string;
}

interface ClinicalRow {
  id: string;
  title: string;
  category: string;
  score: number | null;
  max_score: number | null;
  severity: string | null;
  notes: string | null;
  created_at: string;
}

/** Which practice categories each clinical assessment category informs. */
const CLINICAL_TO_PRACTICE: Record<string, string[]> = {
  articulation: ["vowels", "consonants", "words"],
  fluency: ["sentences", "breathing"],
  comprehension: ["matching", "picture_naming"],
  naming: ["picture_naming", "words"],
  oral_motor: ["oral_motor"],
  general: [],
};


const CAT_LABELS: Record<string, { en: string; kn: string; emoji: string }> = {
  vowels: { en: "Vowels", kn: "ಸ್ವರ", emoji: "ಅ" },
  consonants: { en: "Consonants", kn: "ವ್ಯಂಜನ", emoji: "ಕ" },
  words: { en: "Words", kn: "ಪದ", emoji: "ಪ" },
  sentences: { en: "Sentences", kn: "ವಾಕ್ಯ", emoji: "📝" },
  picture_naming: { en: "Picture Naming", kn: "ಚಿತ್ರ ಸಂವಹನ", emoji: "🖼️" },
  oral_motor: { en: "Oral-Motor", kn: "ಮುಖ ವ್ಯಾಯಾಮ", emoji: "😀" },
  breathing: { en: "Breathing", kn: "ಉಸಿರಾಟ", emoji: "🌬️" },
  matching: { en: "Matching", kn: "ಜೋಡಿ", emoji: "🧩" },
};

export default function Progress() {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [sessionCount, setSessionCount] = useState(0);
  const [clinical, setClinical] = useState<ClinicalRow[]>([]);
  const [loadError, setLoadError] = useState(false);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(false);
    const [attemptResult, clinicalResult] = await Promise.all([
      fetchAllPages((start, end) =>
        supabase
        .from("speech_attempts")
        .select("id, session_id, accuracy_score, is_correct, category, exercise_text, created_at")
        .eq("patient_id", user.id)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(start, end)
      ),
      supabase
        .from("therapist_assessments")
        .select("id, title, category, score, max_score, severity, notes, created_at")
        .eq("patient_id", user.id)
        .order("created_at", { ascending: false }),
    ]);
    if (attemptResult.error) console.error("Could not load practice attempts", attemptResult.error);
    if (clinicalResult.error) console.error("Could not load therapist assessments", clinicalResult.error);
    if (attemptResult.error || clinicalResult.error || !attemptResult.data) {
      setLoadError(true);
      setLoading(false);
      return;
    }
    const loadedAttempts = (attemptResult.data as Attempt[]).filter(isPracticeEvent);
    setAttempts(loadedAttempts);
    setSessionCount(
      new Set(loadedAttempts.map((attempt) => attempt.session_id).filter(Boolean)).size
    );
    setClinical((clinicalResult.data as ClinicalRow[]) || []);
    setLoading(false);
  };


  useEffect(() => {
    load();
    if (!user) return;
    // Realtime: refresh on new attempts
    const channel = supabase
      .channel("progress-attempts")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "speech_attempts",
          filter: `patient_id=eq.${user.id}`,
        },
        () => load()
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "therapist_assessments",
          filter: `patient_id=eq.${user.id}`,
        },
        () => load()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // ---------- Derived stats (real practice tracking, not a single score) ----------
  const totalAttempts = attempts.length;
  const scoredAttempts = attempts.filter(hasAccuracyResult);
  const correctCount = scoredAttempts.filter((a) => a.is_correct === true).length;
  // Per-item tracking: how many times practiced and how many were correct
  const itemStats = useMemo(() => {
    const map: Record<
      string,
      { text: string; category: string; total: number; scored: number; correct: number; last: string }
    > = {};
    attempts.forEach((a) => {
      const key = `${a.category}::${a.exercise_text}`;
      if (!map[key]) {
        map[key] = {
          text: a.exercise_text,
          category: a.category,
          total: 0,
          scored: 0,
          correct: 0,
          last: a.created_at,
        };
      }
      map[key].total += 1;
      if (hasAccuracyResult(a)) {
        map[key].scored += 1;
        if (a.is_correct) map[key].correct += 1;
      }
      if (parsePracticeDate(a.created_at) > parsePracticeDate(map[key].last)) map[key].last = a.created_at;
    });
    return Object.values(map).sort((x, y) => y.total - x.total);
  }, [attempts]);

  const masteredItems = itemStats.filter((i) => i.correct >= 3).length;
  const practisingItems = itemStats.filter((i) => i.correct > 0 && i.correct < 3).length;
  const needsWork = itemStats.filter((i) => i.scored >= 2 && i.correct === 0);

  const daysPractised = useMemo(
    () => new Set(attempts.map((a) => practiceDayKey(a.created_at)).filter(Boolean)).size,
    [attempts]
  );

  const streak = useMemo(() => {
    return getPracticeStreak(attempts.map((attempt) => attempt.created_at));
  }, [attempts]);

  const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const today = new Date();
  const weeklyData = Array.from({ length: 7 }, (_, i) => {
    const d = localDayAtOffset(today, i - 6);
    const dayKey = localDayKey(d);
    const dayAttempts = attempts.filter(
      (a) => practiceDayKey(a.created_at) === dayKey
    );
    const dayScored = dayAttempts.filter(hasAccuracyResult);
    return {
      day: dayLabels[d.getDay()],
      attempts: dayAttempts.length,
      scored: dayScored.length,
      correct: dayScored.filter((a) => a.is_correct === true).length,
    };
  });

  const cats = [
    "vowels",
    "consonants",
    "words",
    "sentences",
    "picture_naming",
    "oral_motor",
    "breathing",
    "matching",
  ] as const;
  // ---------- Therapist assessment linkage ----------
  // Latest clinical result per category, and the practice areas it flags.
  const latestByCategory = useMemo(() => {
    const map: Record<string, ClinicalRow> = {};
    clinical.forEach((r) => {
      if (!map[r.category]) map[r.category] = r; // clinical is newest-first
    });
    return map;
  }, [clinical]);

  const focusCategories = useMemo(() => {
    const set = new Set<string>();
    Object.values(latestByCategory).forEach((r) => {
      const hard =
        r.severity === "Moderate" || r.severity === "Moderately Severe" || r.severity === "Severe";
      if (hard) (CLINICAL_TO_PRACTICE[r.category] ?? []).forEach((c) => set.add(c));
    });
    return set;
  }, [latestByCategory]);

  const clinicalGuidance = useMemo(
    () =>
      Object.values(latestByCategory).map((r) => ({
        row: r,
        message: buildAssessmentMessage({
          title: r.title,
          category: r.category,
          severity: r.severity,
          score: r.score,
          maxScore: r.max_score,
        }),
        practice: CLINICAL_TO_PRACTICE[r.category] ?? [],
      })),
    [latestByCategory]
  );

  const categoryData = cats.map((c) => {
    const list = attempts.filter((a) => a.category === c);
    const scored = list.filter(hasAccuracyResult);
    const correct = scored.filter((a) => a.is_correct === true).length;
    return {
      key: c,
      category: language === "kn" ? CAT_LABELS[c].kn : CAT_LABELS[c].en,
      emoji: CAT_LABELS[c].emoji,
      attempts: list.length,
      scored: scored.length,
      correct,
      items: new Set(list.map((a) => a.exercise_text)).size,
      rate: list.length ? Math.round((correct / list.length) * 100) : 0,
      focus: focusCategories.has(c),
    };
  });

  const recent = useMemo(() => [...attempts].slice(-8).reverse(), [attempts]);


  // Today summary
  const todayAttempts = attempts.filter(
    (a) => practiceDayKey(a.created_at) === localDayKey(today)
  );
  const todayScored = todayAttempts.filter(hasAccuracyResult);
  const todayCorrect = todayScored.filter((a) => a.is_correct === true).length;
  const weekScored = weeklyData.reduce((sum, day) => sum + day.scored, 0);
  const weekCorrect = weeklyData.reduce((sum, day) => sum + day.correct, 0);

  const stats = [
    {
      icon: Activity,
      label: t("progress.totalSessions"),
      value: String(sessionCount),
      tint: "from-primary/15 to-primary/5",
      iconColor: "text-primary",
    },
    {
      icon: Target,
      label: t("progress.totalAttempts"),
      value: String(totalAttempts),
      tint: "from-accent/15 to-accent/5",
      iconColor: "text-accent",
    },
    {
      icon: CheckCircle2,
      label: language === "kn" ? "ಸರಿಯಾದ ಪ್ರಯತ್ನಗಳು" : "Correct attempts",
      value: String(correctCount),
      tint: "from-success/15 to-success/5",
      iconColor: "text-success",
    },
    {
      icon: Flame,
      label: language === "kn" ? "ದಿನಗಳ ಸರಣಿ" : "Day Streak",
      value: `${streak}🔥`,
      tint: "from-orange-500/15 to-orange-500/5",
      iconColor: "text-orange-500",
    },
    {
      icon: Trophy,
      label: language === "kn" ? "ಕರಗತವಾದ ಪದಗಳು" : "Items mastered",
      value: String(masteredItems),
      tint: "from-yellow-500/15 to-yellow-500/5",
      iconColor: "text-yellow-500",
    },
    {
      icon: TrendingUp,
      label: language === "kn" ? "ಅಭ್ಯಾಸ ಮಾಡಿದ ದಿನಗಳು" : "Days practised",
      value: String(daysPractised),
      tint: "from-purple-500/15 to-purple-500/5",
      iconColor: "text-purple-500",
    },
  ];


  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-background via-background to-secondary/20">
      <NavHeader title={t("progress.title")} showBack backTo="/patient" />
      <main className="flex-1 container mx-auto px-4 py-6 max-w-3xl">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : loadError ? (
          <Card role="alert" className="border-destructive/40">
            <CardContent className="p-5 text-center space-y-3">
              <p className="text-sm text-destructive">
                Progress could not be loaded completely, so totals are hidden rather than shown as zero.
              </p>
              <button
                type="button"
                className="text-sm font-semibold text-primary underline"
                onClick={() => void load()}
              >
                Try again
              </button>
            </CardContent>
          </Card>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Hero — today's progress */}
            <Card className="border-2 border-primary/30 bg-gradient-to-br from-primary/10 via-card to-accent/10 overflow-hidden relative">
              <div className="absolute -right-8 -top-8 w-40 h-40 rounded-full bg-primary/10 blur-3xl" />
              <CardContent className="p-5 relative">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-muted-foreground">
                      {language === "kn" ? "ಇಂದು" : "Today"}
                    </p>
                    <h2 className="text-2xl font-extrabold font-heading mt-1">
                      {todayAttempts.length}{" "}
                      <span className="text-base font-medium text-muted-foreground">
                        {language === "kn" ? "ಪ್ರಯತ್ನಗಳು" : "attempts"}
                      </span>
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      {todayAttempts.length === 0
                        ? language === "kn"
                          ? "ಇಂದಿನ ಅಭ್ಯಾಸ ಪ್ರಾರಂಭಿಸಿ!"
                          : "Start today's practice!"
                        : language === "kn"
                        ? `${todayAttempts.length} ಅಭ್ಯಾಸ ಚಟುವಟಿಕೆಗಳು · ${
                            todayScored.length
                              ? `${todayCorrect}/${todayScored.length} ಅಂಕಿಸಿದ ಪ್ರಯತ್ನಗಳು ಸರಿಯಾಗಿವೆ`
                              : "ಈ ಚಟುವಟಿಕೆಗಳಿಗೆ ನಿಖರತೆ ಅಂಕವಿಲ್ಲ"
                          }`
                        : `${todayAttempts.length} practice activities · ${
                            todayScored.length
                              ? `${todayCorrect}/${todayScored.length} scored correctly`
                              : "accuracy not scored for these activities"
                          }`}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-5xl font-extrabold font-heading bg-gradient-to-br from-primary to-accent bg-clip-text text-transparent">
                      {todayScored.length ? todayCorrect : "—"}
                      {todayScored.length > 0 && (
                        <span className="text-2xl text-muted-foreground">/{todayScored.length}</span>
                      )}
                    </div>
                  </div>
                </div>
                <ProgressBar
                  value={
                    todayScored.length
                      ? Math.round((todayCorrect / todayScored.length) * 100)
                      : 0
                  }
                  className="mt-4 h-2"
                />

              </CardContent>
            </Card>

            {/* Stats grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {stats.map((s, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                >
                  <Card className={cn("border-2 card-hover bg-gradient-to-br", s.tint)}>
                    <CardContent className="p-3 sm:p-4 text-center space-y-1.5">
                      <div className="mx-auto w-9 h-9 rounded-xl bg-background/80 flex items-center justify-center backdrop-blur">
                        <s.icon className={cn("h-5 w-5", s.iconColor)} />
                      </div>
                      <p className="text-xl sm:text-2xl font-bold font-heading">{s.value}</p>
                      <p className="text-[11px] sm:text-xs text-muted-foreground leading-tight">
                        {s.label}
                      </p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            {/* Weekly activity — real counts */}
            <Card className="border-2">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold font-heading">
                    {language === "kn" ? "ಈ ವಾರದ ಅಭ್ಯಾಸ" : "This week's practice"}
                  </h3>
                  <Badge variant="outline" className="text-xs">
                    {weekCorrect}/{weekScored}{" "}
                    {language === "kn" ? "ಸರಿಯಾಗಿ" : "correct"}
                  </Badge>
                </div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={weeklyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis
                      dataKey="day"
                      tick={{ fontSize: 12 }}
                      stroke="hsl(var(--muted-foreground))"
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 12 }}
                      stroke="hsl(var(--muted-foreground))"
                    />
                    <Tooltip
                      contentStyle={{
                        background: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 8,
                      }}
                    />
                    <Bar
                      dataKey="attempts"
                      name={language === "kn" ? "ಪ್ರಯತ್ನಗಳು" : "Attempts"}
                      fill="hsl(var(--muted-foreground))"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="correct"
                      name={language === "kn" ? "ಸರಿಯಾದವು" : "Correct"}
                      fill="hsl(var(--primary))"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Therapist assessment outcomes → practice guidance */}
            {clinicalGuidance.length > 0 && (
              <Card className="border-2">
                <CardContent className="p-5 space-y-4">
                  <h3 className="font-bold font-heading flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    {language === "kn"
                      ? "ಚಿಕಿತ್ಸಕರ ಮೌಲ್ಯಮಾಪನದ ಆಧಾರದ ಮಾರ್ಗದರ್ಶನ"
                      : "Guidance from therapist assessments"}
                  </h3>

                  {clinical.length >= 2 && (
                    <ResponsiveContainer width="100%" height={140}>
                      <AreaChart
                        data={[...clinical]
                          .reverse()
                          .filter((r) => r.score !== null)
                          .map((r) => ({
                            date: parsePracticeDate(r.created_at).toLocaleDateString(),
                            score: r.max_score
                              ? Math.round(((r.score as number) / r.max_score) * 100)
                              : (r.score as number),
                          }))}
                      >
                        <defs>
                          <linearGradient id="clinScore" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                            <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} domain={[0, 100]} />
                        <Tooltip />
                        <Area
                          type="monotone"
                          dataKey="score"
                          stroke="hsl(var(--primary))"
                          fill="url(#clinScore)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}

                  <div className="space-y-3">
                    {clinicalGuidance.map((g) => (
                      <div key={g.row.id} className="rounded-xl border border-border p-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-sm">{g.row.title}</p>
                          <Badge variant="outline" className="text-[10px]">
                            {categoryLabel(g.row.category, language)}
                          </Badge>
                          {g.row.severity && (
                            <Badge variant="outline" className="text-[10px]">
                              {localizedSeverity(g.row.severity, language)}
                            </Badge>
                          )}
                          {g.row.score !== null && (
                            <span className="text-xs text-muted-foreground">
                              {g.row.score}
                              {g.row.max_score ? ` / ${g.row.max_score}` : ""}
                            </span>
                          )}
                        </div>
                        <ul className="mt-2 space-y-1">
                          {g.message.nextSteps.map((s, i) => (
                            <li key={i} className="text-xs text-muted-foreground flex gap-1.5">
                              <span className="text-primary">•</span>
                              {s[language]}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Category breakdown — attempts vs correct */}
            <Card className="border-2">
              <CardContent className="p-5">
                <h3 className="font-bold font-heading mb-4">{t("progress.byCategory")}</h3>
                <div className="space-y-3">
                  {categoryData.map((c) => (
                    <div key={c.key} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium flex items-center gap-1.5">
                          <span className="text-base">{c.emoji}</span>
                          {c.category}
                          {c.focus && (
                            <Badge
                              variant="outline"
                              className="text-[9px] border-warning/50 text-warning"
                            >
                              {language === "kn" ? "ಚಿಕಿತ್ಸಕರ ಗಮನ" : "Therapist focus"}
                            </Badge>
                          )}
                        </span>
                        <span className="text-muted-foreground text-xs">
                          {c.attempts > 0
                                ? c.scored
                                  ? `${c.correct}/${c.scored} ${
                                      language === "kn" ? "ಸರಿಯಾಗಿ" : "correct"
                                    } · ${c.attempts} ${
                                      language === "kn" ? "ಒಟ್ಟು ಚಟುವಟಿಕೆಗಳು" : "activities"
                                    } · ${c.items} ${language === "kn" ? "ಪದಗಳು" : "items"}`
                                  : `${c.attempts} ${
                                      language === "kn" ? "ಪೂರ್ಣಗೊಂಡ ಚಟುವಟಿಕೆಗಳು (ಅಂಕವಿಲ್ಲ)" : "completed activities (not scored)"
                                    }`
                            : "—"}
                        </span>
                      </div>
                      <ProgressBar
                        value={c.rate}
                        className={cn("h-2", c.focus && "ring-1 ring-warning/40")}
                      />
                    </div>
                  ))}
                </div>
                {focusCategories.size > 0 && (
                  <p className="text-xs text-muted-foreground mt-3">
                    {language === "kn"
                      ? "ನಿಮ್ಮ ಚಿಕಿತ್ಸಕರ ಮೌಲ್ಯಮಾಪನದ ಪ್ರಕಾರ ಗುರುತಿಸಲಾದ ವಿಭಾಗಗಳಿಗೆ ಆದ್ಯತೆ ನೀಡಿ."
                      : "Highlighted areas are prioritised from your therapist's latest assessment."}
                  </p>
                )}
              </CardContent>
            </Card>


            {/* Item-level tracking */}
            <Card className="border-2">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold font-heading">
                    {language === "kn" ? "ಪದವಾರು ಅಭ್ಯಾಸ" : "Word-by-word tracking"}
                  </h3>
                  <Badge variant="outline" className="text-xs">
                    {masteredItems} {language === "kn" ? "ಕರಗತ" : "mastered"} ·{" "}
                    {practisingItems} {language === "kn" ? "ಅಭ್ಯಾಸದಲ್ಲಿ" : "in progress"}
                  </Badge>
                </div>
                {itemStats.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-6">
                    {t("common.noData")}
                  </p>
                ) : (
                  <ul className="divide-y divide-border max-h-80 overflow-y-auto">
                    {itemStats.slice(0, 40).map((it) => {
                      const mastered = it.correct >= 3;
                      const priority = focusCategories.has(it.category) && !mastered;
                      return (
                        <li
                          key={`${it.category}-${it.text}`}
                          className="flex items-center gap-3 py-2.5"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{it.text}</p>
                            <p className="text-xs text-muted-foreground">
                              {language === "kn"
                                ? CAT_LABELS[it.category]?.kn ?? it.category
                                : CAT_LABELS[it.category]?.en ?? it.category}{" "}
                              ·{" "}
                              {language === "kn"
                                ? `${it.total} ಬಾರಿ ಅಭ್ಯಾಸ`
                                : `practised ${it.total}×`}
                              {priority &&
                                (language === "kn"
                                  ? " · ಚಿಕಿತ್ಸಕರ ಆದ್ಯತೆ"
                                  : " · therapist priority")}
                            </p>
                          </div>
                          <span className="text-sm font-semibold tabular-nums">
                            {it.scored ? `${it.correct}/${it.scored}` : "—"}
                          </span>

                          <Badge
                            variant={mastered ? "default" : "outline"}
                            className="text-[10px] shrink-0"
                          >
                            {mastered
                              ? language === "kn"
                                ? "ಕರಗತ"
                                : "Mastered"
                              : it.scored === 0
                              ? language === "kn"
                                ? "ಪೂರ್ಣಗೊಂಡಿದೆ"
                                : "Completed"
                              : it.correct > 0
                              ? language === "kn"
                                ? "ಅಭ್ಯಾಸದಲ್ಲಿ"
                                : "In progress"
                              : language === "kn"
                              ? "ಇನ್ನೂ ಬೇಕು"
                              : "Needs work"}
                          </Badge>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {needsWork.length > 0 && (
                  <p className="text-xs text-muted-foreground mt-3">
                    {language === "kn"
                      ? `${needsWork.length} ಪದಗಳಿಗೆ ಹೆಚ್ಚಿನ ಅಭ್ಯಾಸ ಬೇಕು`
                      : `${needsWork.length} items still need more practice`}
                  </p>
                )}
              </CardContent>
            </Card>


            {/* Recent activity */}
            <Card className="border-2">
              <CardContent className="p-5">
                <h3 className="font-bold font-heading mb-3">
                  {language === "kn" ? "ಇತ್ತೀಚಿನ ಚಟುವಟಿಕೆ" : "Recent Activity"}
                </h3>
                {recent.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-6">
                    {t("common.noData")}
                  </p>
                ) : (
                  <ul className="divide-y divide-border">
                    {recent.map((a, i) => (
                      <li key={i} className="flex items-center gap-3 py-2.5">
                        {a.is_correct === true ? (
                          <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
                        ) : a.is_correct === false ? (
                          <XCircle className="h-5 w-5 text-muted-foreground shrink-0" />
                        ) : (
                          <Activity className="h-5 w-5 text-muted-foreground shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{a.exercise_text}</p>
                          <p className="text-xs text-muted-foreground">
                            {language === "kn"
                              ? CAT_LABELS[a.category]?.kn ?? a.category
                              : CAT_LABELS[a.category]?.en ?? a.category}{" "}
                            · {parsePracticeDate(a.created_at).toLocaleString()}
                          </p>
                        </div>
                        <Badge
                          variant={a.is_correct === true ? "default" : "outline"}
                          className="font-mono"
                        >
                          {a.accuracy_score === null ? "Done" : `${a.accuracy_score}%`}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </main>
    </div>
  );
}
