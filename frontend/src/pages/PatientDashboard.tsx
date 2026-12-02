import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardShell } from "@/components/DashboardShell";
import { Button } from "@/components/ui/button";

import {
  BarChart3,
  Images,
  Smile,
  Wind,
  Puzzle,
  Map as MapIcon,
  Flame,
  Target,
  TrendingUp,
  CheckCircle2,
  ArrowRight,
  Loader2,
  Stethoscope,
  Activity,
  ShieldCheck,
  Building2,
  FileText,
  UserCheck,
} from "lucide-react";
import type { Category } from "@/data/exercises";

import { CustomPracticeWords } from "@/components/CustomPracticeWords";
import { TherapistContact } from "@/components/TherapistContact";
import { ReminderBell } from "@/components/ReminderBell";
import { ResumePracticeCard } from "@/components/ResumePracticeCard";
import { SentenceBuilder } from "@/components/SentenceBuilder";
import { VowelPracticePanel } from "@/components/VowelPracticePanel";
import { supabase } from "@/integrations/supabase/client";
import {
  fetchAllPages,
  getPracticeStreak,
  hasAccuracyResult,
  isPracticeEvent,
  localDayAtOffset,
  localDayKey,
  practiceDayKey,
} from "@/lib/practiceData";

const categories: {
  key: Category;
  icon: string;
  tint: string;
  iconColor: string;
}[] = [
  { key: "vowels", icon: "ಅ", tint: "from-primary/20 to-primary/5", iconColor: "text-primary" },
  { key: "consonants", icon: "ಕ", tint: "from-accent/25 to-accent/5", iconColor: "text-accent-foreground" },
  { key: "words", icon: "ಪದ", tint: "from-success/25 to-success/5", iconColor: "text-success" },
  { key: "sentences", icon: "ವಾಕ್ಯ", tint: "from-warning/25 to-warning/5", iconColor: "text-warning" },
];

const tools = [
  { to: "/picture-naming", icon: Images, titleEn: "Picture Naming", titleKn: "ಚಿತ್ರ ನೋಡಿ ಹೇಳಿ" },
  { to: "/oral-motor", icon: Smile, titleEn: "Oral-Motor", titleKn: "ಮುಖದ ವ್ಯಾಯಾಮ" },
  { to: "/breathing", icon: Wind, titleEn: "Breathing", titleKn: "ಉಸಿರಾಟ ತಾಲೀಮು" },
  { to: "/matching", icon: Puzzle, titleEn: "Matching", titleKn: "ಜೋಡಿ ಆಟ" },
];

export default function PatientDashboard() {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [checkingIntake, setCheckingIntake] = useState(true);
  const [metricsError, setMetricsError] = useState(false);
  const [metricsRetry, setMetricsRetry] = useState(0);
  const [metrics, setMetrics] = useState({
    weekSessions: 0,
    streak: 0,
    weekScored: 0,
    weekCorrect: 0,
    itemsMastered: 0,
  });

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const fetchData = async () => {
      const { data: attempts, error } = await fetchAllPages((start, end) =>
        supabase
          .from("speech_attempts")
          .select("created_at, is_correct, accuracy_score, category, exercise_text")
          .eq("patient_id", user.id)
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(start, end)
      );
      if (error || !attempts) {
        console.error("Could not load patient practice history", error);
        setMetricsError(true);
        return;
      }
      setMetricsError(false);

      const practiceAttempts = attempts.filter(isPracticeEvent);
      const today = new Date();
      const todayKey = localDayKey(today);
      const weekStartKey = localDayKey(localDayAtOffset(today, -6));
      const thisWeek = practiceAttempts.filter((attempt) => {
        const key = practiceDayKey(attempt.created_at);
        return key >= weekStartKey && key <= todayKey;
      });
      const scoredThisWeek = thisWeek.filter(hasAccuracyResult);
      const practiceDays = new Set(thisWeek.map((attempt) => practiceDayKey(attempt.created_at)));

      const correctPerItem: Record<string, number> = {};
      practiceAttempts.forEach((attempt) => {
        if (!hasAccuracyResult(attempt) || !attempt.is_correct || !attempt.exercise_text) return;
        const key = `${attempt.category}::${attempt.exercise_text}`;
        correctPerItem[key] = (correctPerItem[key] ?? 0) + 1;
      });
      const itemsMastered = Object.values(correctPerItem).filter((count) => count >= 3).length;

      setMetrics({
        weekSessions: practiceDays.size,
        streak: getPracticeStreak(practiceAttempts.map((attempt) => attempt.created_at)),
        weekScored: scoredThisWeek.length,
        weekCorrect: scoredThisWeek.filter((attempt) => attempt.is_correct === true).length,
        itemsMastered,
      });
    };


    const initDashboard = async () => {
      setCheckingIntake(true);
      if (cancelled) return;
      // An incomplete optional profile must never lock a registered patient
      // out of the dashboard. Onboarding is offered only at initial signup.
      setCheckingIntake(false);
      await fetchData();
    };

    initDashboard();

    return () => {
      cancelled = true;
    };
  }, [user, navigate, metricsRetry]);

  const greeting =
    language === "kn"
      ? user?.name
        ? `ಸ್ವಾಗತ, ${user.name}`
        : "ಸ್ವಾಗತ"
      : user?.name
      ? `Welcome back, ${user.name}`
      : "Welcome back";

  if (checkingIntake) {
    return (
      <div className="min-h-screen ambient-bg flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <DashboardShell
      title={greeting}
      subtitle={language === "kn" ? "ಇಂದು ಅಭ್ಯಾಸ ಮಾಡೋಣ" : "Let's practice today"}
      actions={
        <div className="flex items-center gap-2">
          <ReminderBell />
        </div>
      }
    >
      <div className="space-y-6">
        {/* Hero metrics */}
        {metricsError ? (
          <div role="alert" className="glass-card p-5 text-center space-y-3">
            <p className="text-sm text-destructive">
              Practice progress could not be loaded, so totals are hidden rather than shown as zero.
            </p>
            <Button variant="link" onClick={() => setMetricsRetry((retry) => retry + 1)}>
              Try again
            </Button>
          </div>
        ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard
            label={language === "kn" ? "ಈ ವಾರ ಅಭ್ಯಾಸ ದಿನಗಳು" : "Practice days this week"}
            value={metrics.weekSessions}
            icon={<Target className="h-4 w-4" />}
            delay={0}
          />
          <MetricCard
            label={language === "kn" ? "ಸತತ ದಿನಗಳು" : "Day streak"}
            value={metrics.streak}
            icon={<Flame className="h-4 w-4 text-warning" />}
            suffix={metrics.streak === 1 ? "day" : "days"}
            delay={0.05}
          />
          <MetricCard
            label={language === "kn" ? "ಈ ವಾರ ಸರಿಯಾದ / ಅಂಕಿಸಿದ" : "Correct / scored (7d)"}
            value={metrics.weekCorrect}
            icon={<CheckCircle2 className="h-4 w-4 text-success" />}
            suffix={`/ ${metrics.weekScored}`}
            delay={0.1}
          />
          <MetricCard
            label={language === "kn" ? "ಕರಗತವಾದ ಪದಗಳು" : "Items mastered"}
            value={metrics.itemsMastered}
            icon={<TrendingUp className="h-4 w-4 text-primary" />}
            delay={0.15}
          />
        </div>
        )}

        {/* Sentence builder (AAC) */}
        <SentenceBuilder />

        {/* Resume last practice */}
        <ResumePracticeCard />

        {/* Practice categories */}
        <section className="space-y-3">
          <SectionHeader
            title={language === "kn" ? "ಅಭ್ಯಾಸ ವರ್ಗಗಳು" : "Practice categories"}
            hint={language === "kn" ? "ಒಂದು ಆಯ್ಕೆಮಾಡಿ" : "Pick one to start"}
          />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {categories.map((cat, i) => (
              <motion.button
                key={cat.key}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate(`/exercises/${cat.key}`)}
                className="glass-card p-5 text-left group"
              >
                <div
                  className={`mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br ${cat.tint} flex items-center justify-center mb-3 border border-border/40`}
                >
                  <span
                    className={`font-bold ${cat.iconColor}`}
                    style={{ fontSize: "1.75rem", fontFamily: "var(--font-heading)" }}
                  >
                    {cat.icon}
                  </span>
                </div>
                <h3 className="font-heading font-bold text-sm text-center">
                  {t(`cat.${cat.key}`)}
                </h3>
                <p className="text-[11px] text-muted-foreground text-center mt-1 leading-snug">
                  {t(`cat.${cat.key}.desc`)}
                </p>
              </motion.button>
            ))}
          </div>
        </section>

        {/* Therapy tools */}
        <section className="space-y-3">
          <SectionHeader
            title={language === "kn" ? "ಚಿಕಿತ್ಸಾ ಸಾಧನಗಳು" : "Therapy tools"}
          />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {tools.map((tool, i) => (
              <motion.button
                key={tool.to}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + i * 0.04 }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate(tool.to)}
                className="glass-card p-4 text-left flex items-center gap-3"
              >
                <div className="h-10 w-10 rounded-xl glass-accent flex items-center justify-center shrink-0">
                  <tool.icon className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-heading font-bold text-sm truncate">
                    {language === "kn" ? tool.titleKn : tool.titleEn}
                  </h4>
                </div>
              </motion.button>
            ))}
          </div>
        </section>

        {/* Roadmap + progress */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ActionCard
            icon={<MapIcon className="h-5 w-5 text-primary" />}
            title={language === "kn" ? "ಮಾರ್ಗಸೂಚಿ" : "Fluency Roadmap"}
            desc={language === "kn" ? "6 ಹಂತಗಳ ಸರಳ ಪಯಣ" : "Your 6-stage journey"}
            onClick={() => navigate("/roadmap")}
            accent
          />
          <ActionCard
            icon={<BarChart3 className="h-5 w-5 text-accent" />}
            title={t("nav.progress")}
            desc={language === "kn" ? "ನಿಮ್ಮ ಪ್ರಗತಿ ವರದಿ" : "See your growth"}
            onClick={() => navigate("/progress")}
          />
        </section>

        <CustomPracticeWords mode="patient" />
        <TherapistContact />
      </div>

    </DashboardShell>
  );
}

function MetricCard({
  label,
  value,
  icon,
  suffix,
  delay = 0,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  suffix?: string;
  delay?: number;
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
      <div className="flex items-baseline gap-1.5">
        <motion.span
          key={value}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="metric-number"
        >
          {value}
        </motion.span>
        {suffix && (
          <span className="text-sm font-semibold text-muted-foreground">{suffix}</span>
        )}
      </div>
    </motion.div>
  );
}

function SectionHeader({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex items-end justify-between px-1">
      <h3 className="font-heading font-bold text-base">{title}</h3>
      {hint && <span className="text-[11px] text-muted-foreground">{hint}</span>}
    </div>
  );
}

function ActionCard({
  icon,
  title,
  desc,
  onClick,
  accent = false,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
  onClick: () => void;
  accent?: boolean;
}) {
  return (
    <motion.button
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`glass-card p-4 text-left flex items-center gap-3 ${accent ? "glass-accent" : ""}`}
    >
      <div className="h-10 w-10 rounded-xl bg-background/50 flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <h4 className="font-heading font-bold text-sm truncate">{title}</h4>
        <p className="text-[11px] text-muted-foreground truncate">{desc}</p>
      </div>
      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
    </motion.button>
  );
}
