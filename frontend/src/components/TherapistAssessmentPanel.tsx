import React, { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Plus, Trash2, ClipboardPlus, FileDown } from "lucide-react";
import { toast } from "sonner";
import { THERAPIST_CATEGORIES, localizedSeverity } from "@/data/assessmentBank";
import { buildAssessmentMessage, formatAssessmentNotification } from "@/lib/assessmentTemplates";
import { createNotification } from "@/lib/notify";
import { exportAssessmentsPdf } from "@/lib/assessmentPdf";


interface Row {
  id: string;
  title: string;
  category: string;
  score: number | null;
  max_score: number | null;
  severity: string | null;
  notes: string | null;
  created_at: string;
}

const SEVERITIES = ["Minimal", "Mild", "Moderate", "Severe"];

export function TherapistAssessmentPanel({
  patientId,
  patientName,
  patientEmail,
  patientCondition,
}: {
  patientId: string;
  patientName?: string;
  patientEmail?: string | null;
  patientCondition?: string | null;
}) {

  const { user } = useAuth();
  const { language } = useLanguage();
  const isKn = language === "kn";
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("general");
  const [score, setScore] = useState("");
  const [maxScore, setMaxScore] = useState("100");
  const [severity, setSeverity] = useState("Mild");
  const [notes, setNotes] = useState("");

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("therapist_assessments")
      .select("id, title, category, score, max_score, severity, notes, created_at")
      .eq("patient_id", patientId)
      .order("created_at", { ascending: false });
    setRows((data as Row[]) ?? []);
    setLoading(false);
  }, [patientId]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    if (!user || !title.trim()) {
      toast.error(isKn ? "ಶೀರ್ಷಿಕೆ ನಮೂದಿಸಿ" : "Enter a title");
      return;
    }
    setSaving(true);
    const numericScore = score === "" ? null : Number(score);
    const numericMax = maxScore === "" ? null : Number(maxScore);
    const { error } = await supabase.from("therapist_assessments").insert({
      patient_id: patientId,
      therapist_id: user.id,
      title: title.trim(),
      category,
      score: numericScore,
      max_score: numericMax,
      severity,
      notes: notes.trim() || null,
      language,
    });

    if (!error) {
      // Template the follow-up in the patient's own language
      const { data: p } = await supabase
        .from("patients")
        .select("preferred_language")
        .eq("id", patientId)
        .maybeSingle();
      const patientLang = (p?.preferred_language === "kn" ? "kn" : "en") as "kn" | "en";
      const { data: tpl } = await supabase
        .from("notification_templates")
        .select("tone_en, tone_kn, next_steps_en, next_steps_kn, closing_en, closing_kn")
        .eq("therapist_id", user.id)
        .eq("category", category)
        .eq("severity", severity)
        .maybeSingle();
      const msg = buildAssessmentMessage({
        title: title.trim(),
        category,
        severity,
        score: numericScore,
        maxScore: numericMax,
        therapistName: user.name,
      }, tpl as never);
      const formatted = formatAssessmentNotification(msg, patientLang);

      await Promise.all([
        supabase.from("secure_messages").insert({
          patient_id: patientId,
          sender_id: user.id,
          sender_role: "therapist",
          content: `${formatted.title}\n\n${formatted.body}`,
        }),
        createNotification({
          userId: patientId,
          kind: "assessment",
          title: formatted.title,
          body: formatted.body,
          link: "/assessments",
          meta: { category, severity, score: numericScore, max_score: numericMax },
        }),
      ]);
    }

    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(isKn ? "ಮೌಲ್ಯಮಾಪನ ಉಳಿಸಲಾಗಿದೆ" : "Assessment saved");
    setTitle("");
    setScore("");
    setNotes("");
    setOpen(false);
    load();
  };

  const remove = async (id: string) => {
    await supabase.from("therapist_assessments").delete().eq("id", id);
    setRows((r) => r.filter((x) => x.id !== id));
  };

  const exportPdf = () => {
    if (rows.length === 0) {
      toast.error(isKn ? "ರಫ್ತು ಮಾಡಲು ಮೌಲ್ಯಮಾಪನ ಇಲ್ಲ" : "No assessments to export");
      return;
    }
    exportAssessmentsPdf(
      {
        name: patientName || (isKn ? "ರೋಗಿ" : "Patient"),
        email: patientEmail,
        condition: patientCondition,
      },
      rows,
      user?.name
    );
    toast.success(isKn ? "PDF ಡೌನ್‌ಲೋಡ್ ಆಗಿದೆ" : "PDF downloaded");
  };

  const catLabel = (v: string) =>
    THERAPIST_CATEGORIES.find((c) => c.value === v)?.label[language] ?? v;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h4 className="font-heading font-bold text-sm flex items-center gap-2">
          <ClipboardPlus className="h-4 w-4 text-primary" />
          {isKn ? "ಚಿಕಿತ್ಸಕರ ಮೌಲ್ಯಮಾಪನಗಳು" : "Clinician assessments"}
        </h4>
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="outline" onClick={exportPdf} className="gap-1.5">
            <FileDown className="h-3.5 w-3.5" />
            {isKn ? "PDF" : "PDF"}
          </Button>
          <Button size="sm" variant={open ? "outline" : "default"} onClick={() => setOpen((o) => !o)} className="gap-1.5">
            <Plus className="h-3.5 w-3.5" />
            {open ? (isKn ? "ರದ್ದು" : "Cancel") : isKn ? "ಸೇರಿಸಿ" : "Add"}
          </Button>
        </div>
      </div>


      {open && (
        <div className="rounded-xl border-2 border-border p-3 space-y-3 bg-card/60">
          <div className="space-y-1.5">
            <Label className="text-xs">{isKn ? "ಶೀರ್ಷಿಕೆ" : "Title"}</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={isKn ? "ಉದಾ: ವಾಕ್ಯ ಪುನರಾವರ್ತನೆ ಪರೀಕ್ಷೆ" : "e.g. Sentence repetition test"} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label className="text-xs">{isKn ? "ವರ್ಗ" : "Category"}</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {THERAPIST_CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label[language]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{isKn ? "ತೀವ್ರತೆ" : "Severity"}</Label>
              <Select value={severity} onValueChange={setSeverity}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SEVERITIES.map((s) => (
                    <SelectItem key={s} value={s}>{localizedSeverity(s, language)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{isKn ? "ಅಂಕ" : "Score"}</Label>
              <Input type="number" value={score} onChange={(e) => setScore(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{isKn ? "ಗರಿಷ್ಠ ಅಂಕ" : "Max score"}</Label>
              <Input type="number" value={maxScore} onChange={(e) => setMaxScore(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{isKn ? "ಟಿಪ್ಪಣಿಗಳು" : "Notes"}</Label>
            <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <Button onClick={save} disabled={saving} className="w-full gap-2">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {isKn ? "ಉಳಿಸಿ ಮತ್ತು ರೋಗಿಗೆ ತಿಳಿಸಿ" : "Save & notify patient"}
          </Button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>
      ) : rows.length === 0 ? (
        <p className="text-xs text-muted-foreground py-4 text-center">
          {isKn ? "ಇನ್ನೂ ಯಾವುದೇ ಮೌಲ್ಯಮಾಪನ ಇಲ್ಲ" : "No clinician assessments yet"}
        </p>
      ) : (
        <div className="space-y-2">
          {rows.map((r) => (
            <div key={r.id} className="rounded-xl border border-border p-3 flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-semibold text-sm">{r.title}</p>
                  <Badge variant="outline" className="text-[10px]">{catLabel(r.category)}</Badge>
                  {r.severity && (
                    <Badge variant="outline" className="text-[10px]">{localizedSeverity(r.severity, language)}</Badge>
                  )}
                </div>
                {r.score !== null && (
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {isKn ? "ಅಂಕ" : "Score"}: <span className="font-bold text-foreground">{r.score}</span>
                    {r.max_score ? ` / ${r.max_score}` : ""}
                  </p>
                )}
                {r.notes && <p className="text-xs text-muted-foreground mt-1 whitespace-pre-wrap">{r.notes}</p>}
                <p className="text-[10px] text-muted-foreground/70 mt-1">
                  {format(new Date(r.created_at), "MMM d, yyyy HH:mm")}
                </p>
              </div>
              <button
                onClick={() => remove(r.id)}
                className="text-muted-foreground hover:text-destructive p-1"
                aria-label="Delete assessment"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
