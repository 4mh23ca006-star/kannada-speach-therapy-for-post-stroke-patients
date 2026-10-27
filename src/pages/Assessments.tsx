import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { NavHeader } from "@/components/NavHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import {
  ClipboardList,
  ArrowRight,
  CheckCircle2,
  Loader2,
  TrendingUp,
  Stethoscope,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  ASSESSMENTS,
  AssessmentDef,
  localizedSeverity,
  severityFor,
  THERAPIST_CATEGORIES,
} from "@/data/assessmentBank";

function severityTint(s: string | null): string {
  if (s === "Minimal") return "bg-success/15 text-success border-success/40";
  if (s === "Mild") return "bg-primary/15 text-primary border-primary/40";
  if (s === "Moderate") return "bg-warning/15 text-warning border-warning/40";
  return "bg-destructive/15 text-destructive border-destructive/40";
}

interface Past {
  id: string;
  assessment_type: string;
  score: number;
  severity: string;
  created_at: string;
}

interface ClinicianRow {
  id: string;
  title: string;
  category: string;
  score: number | null;
  max_score: number | null;
  severity: string | null;
  notes: string | null;
  created_at: string;
}

export default function Assessments() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const isKn = language === "kn";
  const [active, setActive] = useState<AssessmentDef | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [past, setPast] = useState<Past[]>([]);
  const [clinician, setClinician] = useState<ClinicianRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    if (!user) return;
    const [{ data }, { data: ca }] = await Promise.all([
      supabase
        .from("intake_assessments")
        .select("id, assessment_type, score, severity, created_at")
        .eq("patient_id", user.id)
        .order("created_at", { ascending: true }),
      supabase
        .from("therapist_assessments")
        .select("id, title, category, score, max_score, severity, notes, created_at")
        .eq("patient_id", user.id)
        .order("created_at", { ascending: false }),
    ]);
    setPast((data as Past[]) || []);
    setClinician((ca as ClinicianRow[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const start = (a: AssessmentDef) => {
    setActive(a);
    setAnswers({});
  };

  const submit = async () => {
    if (!active || !user) return;
    if (Object.keys(answers).length !== active.questions.length) {
      toast.error(isKn ? "ಎಲ್ಲಾ ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಿ" : "Please answer every question");
      return;
    }
    setSubmitting(true);
    const score = Object.values(answers).reduce((s, v) => s + v, 0);
    const sev = severityFor(active.type, score);
    const responses = active.questions.map((q, i) => ({
      q: q.en,
      q_kn: q.kn,
      a: answers[i],
    }));
    const { error } = await supabase.from("intake_assessments").insert({
      patient_id: user.id,
      assessment_type: active.type,
      responses,
      score,
      severity: sev,
    });

    // Notify the assigned therapist through the secure thread
    if (!error) {
      await supabase.from("secure_messages").insert({
        patient_id: user.id,
        sender_id: user.id,
        sender_role: "patient",
        content: isKn
          ? `${active.title.kn} ಪೂರ್ಣಗೊಂಡಿದೆ — ಅಂಕ ${score} (${localizedSeverity(sev, "kn")}).`
          : `${active.title.en} completed — score ${score} (${sev}).`,
      });
    }

    setSubmitting(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`${active.title[language]}: ${score} (${localizedSeverity(sev, language)})`, {
      description: isKn
        ? "ನಿಮ್ಮ ಚಿಕಿತ್ಸಕರಿಗೆ ಫಲಿತಾಂಶ ಕಳುಹಿಸಲಾಗಿದೆ."
        : "The result has been shared with your therapist.",
    });
    setActive(null);
    setAnswers({});
    load();
  };

  // ----- Active questionnaire view -----
  if (active) {
    const allAnswered = Object.keys(answers).length === active.questions.length;
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20">
        <NavHeader title={active.title[language]} showBack backTo="/assessments" />
        <main className="container mx-auto px-4 py-6 max-w-2xl">
          <Card className="border-2">
            <CardContent className="p-5 space-y-5">
              <p className="text-sm text-muted-foreground">{active.intro[language]}</p>
              {active.questions.map((q, i) => (
                <div key={i} className="space-y-2 pb-3 border-b border-border last:border-0">
                  <p className="text-sm font-medium">
                    {i + 1}. {q[language]}
                  </p>
                  <RadioGroup
                    value={answers[i]?.toString()}
                    onValueChange={(v) => setAnswers((a) => ({ ...a, [i]: parseInt(v) }))}
                    className="grid grid-cols-2 sm:grid-cols-4 gap-1.5"
                  >
                    {active.options.map((o) => (
                      <div
                        key={o.value}
                        className={cn(
                          "flex items-center gap-2 rounded-lg border-2 px-2.5 py-2 cursor-pointer transition",
                          answers[i] === o.value
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-primary/40"
                        )}
                        onClick={() => setAnswers((a) => ({ ...a, [i]: o.value }))}
                      >
                        <RadioGroupItem value={o.value.toString()} id={`q${i}-${o.value}`} />
                        <Label htmlFor={`q${i}-${o.value}`} className="text-xs cursor-pointer">
                          {o.label[language]}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>
              ))}
              <Button
                onClick={submit}
                disabled={!allAnswered || submitting}
                size="lg"
                className="w-full gap-2"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                {isKn ? "ಸಲ್ಲಿಸಿ" : "Submit"}
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  // ----- List + history view -----
  const series = (type: string) =>
    past
      .filter((p) => p.assessment_type === type)
      .map((p) => ({
        date: format(new Date(p.created_at), "MMM d"),
        score: p.score,
      }));

  const catLabel = (v: string) =>
    THERAPIST_CATEGORIES.find((c) => c.value === v)?.label[language] ?? v;

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20">
      <NavHeader
        title={isKn ? "ಮೌಲ್ಯಮಾಪನಗಳು" : "Assessments"}
        showBack
        backTo="/patient"
      />
      <main className="container mx-auto px-4 py-6 max-w-2xl space-y-5">
        {/* Clinician-added assessments */}
        {clinician.length > 0 && (
          <Card className="border-2">
            <CardContent className="p-5 space-y-3">
              <h3 className="font-bold font-heading flex items-center gap-2 text-sm">
                <Stethoscope className="h-4 w-4 text-primary" />
                {isKn ? "ನಿಮ್ಮ ಚಿಕಿತ್ಸಕರ ಮೌಲ್ಯಮಾಪನಗಳು" : "Assessments from your therapist"}
              </h3>
              {clinician.map((c) => (
                <div key={c.id} className="rounded-xl border border-border p-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-sm">{c.title}</p>
                    <Badge variant="outline" className="text-[10px]">{catLabel(c.category)}</Badge>
                    {c.severity && (
                      <Badge variant="outline" className={cn("text-[10px]", severityTint(c.severity))}>
                        {localizedSeverity(c.severity, language)}
                      </Badge>
                    )}
                  </div>
                  {c.score !== null && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {isKn ? "ಅಂಕ" : "Score"}:{" "}
                      <span className="font-bold text-foreground">{c.score}</span>
                      {c.max_score ? ` / ${c.max_score}` : ""}
                    </p>
                  )}
                  {c.notes && (
                    <p className="text-xs text-muted-foreground mt-1 whitespace-pre-wrap">{c.notes}</p>
                  )}
                  <p className="text-[10px] text-muted-foreground/70 mt-1">
                    {format(new Date(c.created_at), "MMM d, yyyy")}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {ASSESSMENTS.map((a) => {
          const last = [...past].reverse().find((p) => p.assessment_type === a.type);
          const data = series(a.type);
          return (
            <motion.div key={a.type} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="border-2 card-hover">
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold font-heading flex items-center gap-2">
                        <ClipboardList className="h-4 w-4 text-primary" />
                        {a.title[language]}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        {a.questions.length} {isKn ? "ಪ್ರಶ್ನೆಗಳು" : "questions"} ·{" "}
                        {isKn ? "~3 ನಿಮಿಷ" : "~3 min"}
                      </p>
                    </div>
                    {last && (
                      <Badge variant="outline" className={cn("shrink-0", severityTint(last.severity))}>
                        {localizedSeverity(last.severity, language)}
                      </Badge>
                    )}
                  </div>

                  {data.length >= 2 && (
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1">
                        <TrendingUp className="h-3 w-3" />{" "}
                        {isKn ? "ಕಾಲಾನಂತರ ಅಂಕಗಳು" : "Score over time"}
                      </p>
                      <ResponsiveContainer width="100%" height={120}>
                        <AreaChart data={data}>
                          <defs>
                            <linearGradient id={`g-${a.type}`} x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                              <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 10 }} />
                          <Tooltip />
                          <Area
                            type="monotone"
                            dataKey="score"
                            stroke="hsl(var(--primary))"
                            fill={`url(#g-${a.type})`}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {last && (
                    <p className="text-xs text-muted-foreground">
                      {isKn ? "ಕೊನೆಯ ಬಾರಿ" : "Last taken"}:{" "}
                      {format(new Date(last.created_at), "MMM d, yyyy")} ·{" "}
                      {isKn ? "ಅಂಕ" : "Score"}{" "}
                      <span className="font-bold text-foreground">{last.score}</span>
                    </p>
                  )}

                  <Button onClick={() => start(a)} className="w-full gap-2">
                    {isKn ? "ಈಗ ಪ್ರಾರಂಭಿಸಿ" : "Take Now"}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
        {loading && (
          <div className="flex justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        )}
      </main>
    </div>
  );
}
