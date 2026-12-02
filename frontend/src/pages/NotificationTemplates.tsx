import React, { useCallback, useEffect, useMemo, useState } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Save, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { THERAPIST_CATEGORIES, localizedSeverity } from "@/data/assessmentBank";
import {
  buildAssessmentMessage,
  formatAssessmentNotification,
  type TemplateOverride,
} from "@/lib/assessmentTemplates";

const SEVERITIES = ["Minimal", "Mild", "Moderate", "Severe"];

interface TemplateRow extends TemplateOverride {
  id: string;
  category: string;
  severity: string;
}

const emptyDraft = {
  tone_en: "",
  tone_kn: "",
  steps_en: "",
  steps_kn: "",
  closing_en: "",
  closing_kn: "",
};

export default function NotificationTemplates() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const isKn = language === "kn";
  const [rows, setRows] = useState<TemplateRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [category, setCategory] = useState("general");
  const [severity, setSeverity] = useState("Mild");
  const [draft, setDraft] = useState(emptyDraft);

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    const { data, error } = await supabase
      .from("notification_templates")
      .select("id, category, severity, tone_en, tone_kn, next_steps_en, next_steps_kn, closing_en, closing_kn")
      .eq("therapist_id", user.id);
    if (error) {
      toast.error(error.message);
      setLoading(false);
      return;
    }
    setRows((data as unknown as TemplateRow[]) ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const current = useMemo(
    () => rows.find((r) => r.category === category && r.severity === severity) ?? null,
    [rows, category, severity]
  );

  useEffect(() => {
    setDraft(
      current
        ? {
            tone_en: current.tone_en ?? "",
            tone_kn: current.tone_kn ?? "",
            steps_en: (current.next_steps_en ?? []).join("\n"),
            steps_kn: (current.next_steps_kn ?? []).join("\n"),
            closing_en: current.closing_en ?? "",
            closing_kn: current.closing_kn ?? "",
          }
        : emptyDraft
    );
  }, [current]);

  const override: TemplateOverride = {
    tone_en: draft.tone_en,
    tone_kn: draft.tone_kn,
    next_steps_en: draft.steps_en.split("\n").filter((s) => s.trim()),
    next_steps_kn: draft.steps_kn.split("\n").filter((s) => s.trim()),
    closing_en: draft.closing_en,
    closing_kn: draft.closing_kn,
  };

  const preview = useMemo(() => {
    const msg = buildAssessmentMessage(
      {
        title: isKn ? "ಮಾದರಿ ಪರೀಕ್ಷೆ" : "Sample assessment",
        category,
        severity,
        score: 62,
        maxScore: 100,
      },
      override
    );
    return formatAssessmentNotification(msg, isKn ? "kn" : "en");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, category, severity, isKn]);

  const save = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("notification_templates").upsert(
      {
        therapist_id: user.id,
        category,
        severity,
        tone_en: draft.tone_en.trim() || null,
        tone_kn: draft.tone_kn.trim() || null,
        next_steps_en: override.next_steps_en as never,
        next_steps_kn: override.next_steps_kn as never,
        closing_en: draft.closing_en.trim() || null,
        closing_kn: draft.closing_kn.trim() || null,
      },
      { onConflict: "therapist_id,category,severity" }
    );
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(isKn ? "ಟೆಂಪ್ಲೇಟ್ ಉಳಿಸಲಾಗಿದೆ" : "Template saved");
    load();
  };

  const reset = async () => {
    if (!current) {
      setDraft(emptyDraft);
      return;
    }
    const { error } = await supabase
      .from("notification_templates")
      .delete()
      .eq("id", current.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(isKn ? "ಡೀಫಾಲ್ಟ್‌ಗೆ ಮರಳಿದೆ" : "Reverted to default");
    setDraft(emptyDraft);
    load();
  };

  return (
    <DashboardShell
      title={isKn ? "ಅಧಿಸೂಚನೆ ಟೆಂಪ್ಲೇಟ್‌ಗಳು" : "Notification templates"}
      subtitle={
        isKn
          ? "ಮೌಲ್ಯಮಾಪನ ಆಧಾರಿತ ಸಂದೇಶಗಳ ಧ್ವನಿ, ಮುಂದಿನ ಹೆಜ್ಜೆಗಳು ಮತ್ತು ಮುಕ್ತಾಯ ಸಾಲನ್ನು ಬದಲಾಯಿಸಿ. ಸ್ವರೂಪ ಒಂದೇ ಆಗಿ ಉಳಿಯುತ್ತದೆ."
          : "Customise the tone, next steps and closing line of assessment notifications. The overall format stays consistent."
      }
    >
      <div className="max-w-5xl mx-auto space-y-4">

        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
            <Card className="border-2">
              <CardContent className="p-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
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
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant={current ? "default" : "outline"} className="text-[10px]">
                    {current
                      ? isKn ? "ಕಸ್ಟಮ್ ಟೆಂಪ್ಲೇಟ್" : "Custom template"
                      : isKn ? "ಡೀಫಾಲ್ಟ್ ಬಳಸಲಾಗುತ್ತಿದೆ" : "Using default"}
                  </Badge>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs">{isKn ? "ಧ್ವನಿ (ಇಂಗ್ಲಿಷ್)" : "Tone line (English)"}</Label>
                    <Textarea
                      rows={2}
                      value={draft.tone_en}
                      onChange={(e) => setDraft({ ...draft, tone_en: e.target.value })}
                      placeholder="Leave blank to use the default tone"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">{isKn ? "ಧ್ವನಿ (ಕನ್ನಡ)" : "Tone line (Kannada)"}</Label>
                    <Textarea
                      rows={2}
                      value={draft.tone_kn}
                      onChange={(e) => setDraft({ ...draft, tone_kn: e.target.value })}
                      placeholder="ಖಾಲಿ ಬಿಟ್ಟರೆ ಡೀಫಾಲ್ಟ್ ಬಳಸಲಾಗುತ್ತದೆ"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">
                      {isKn ? "ಮುಂದಿನ ಹೆಜ್ಜೆಗಳು (ಇಂಗ್ಲಿಷ್) — ಪ್ರತಿ ಸಾಲಿಗೆ ಒಂದು" : "Next steps (English) — one per line"}
                    </Label>
                    <Textarea
                      rows={4}
                      value={draft.steps_en}
                      onChange={(e) => setDraft({ ...draft, steps_en: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">
                      {isKn ? "ಮುಂದಿನ ಹೆಜ್ಜೆಗಳು (ಕನ್ನಡ) — ಪ್ರತಿ ಸಾಲಿಗೆ ಒಂದು" : "Next steps (Kannada) — one per line"}
                    </Label>
                    <Textarea
                      rows={4}
                      value={draft.steps_kn}
                      onChange={(e) => setDraft({ ...draft, steps_kn: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">{isKn ? "ಮುಕ್ತಾಯ ಸಾಲು (ಇಂಗ್ಲಿಷ್)" : "Closing line (English)"}</Label>
                    <Input
                      value={draft.closing_en}
                      onChange={(e) => setDraft({ ...draft, closing_en: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">{isKn ? "ಮುಕ್ತಾಯ ಸಾಲು (ಕನ್ನಡ)" : "Closing line (Kannada)"}</Label>
                    <Input
                      value={draft.closing_kn}
                      onChange={(e) => setDraft({ ...draft, closing_kn: e.target.value })}
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button onClick={save} disabled={saving} className="gap-2">
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    {isKn ? "ಉಳಿಸಿ" : "Save template"}
                  </Button>
                  <Button variant="outline" onClick={reset} className="gap-2">
                    <RotateCcw className="h-4 w-4" />
                    {isKn ? "ಡೀಫಾಲ್ಟ್" : "Reset to default"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="border-2 h-fit sticky top-4">
              <CardContent className="p-5 space-y-2">
                <h3 className="font-heading font-bold text-sm">
                  {isKn ? "ಪೂರ್ವವೀಕ್ಷಣೆ" : "Live preview"}
                </h3>
                <p className="text-sm font-bold">{preview.title}</p>
                <p className="text-xs whitespace-pre-line text-muted-foreground">{preview.body}</p>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
