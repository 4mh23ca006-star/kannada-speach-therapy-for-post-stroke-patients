import React, { useEffect, useState, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  FileSignature,
  Loader2,
  Save,
  CheckCircle2,
  Plus,
  Lock,
} from "lucide-react";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Note {
  id: string;
  patient_id: string;
  appointment_id: string | null;
  therapist_id: string;
  subjective: string | null;
  objective: string | null;
  assessment: string | null;
  plan: string | null;
  signed: boolean;
  signed_at: string | null;
  signature_name: string | null;
  created_at: string;
  updated_at: string;
}

const FIELDS: { key: keyof Note; label: string; placeholder: string }[] = [
  {
    key: "subjective",
    label: "S — Subjective",
    placeholder:
      "Patient's reported symptoms, concerns, history (e.g., 'Difficulty pronouncing /ka/ sounds')",
  },
  {
    key: "objective",
    label: "O — Objective",
    placeholder:
      "Observable measurements, exercise scores, behavior (e.g., '60% accuracy on consonant drills')",
  },
  {
    key: "assessment",
    label: "A — Assessment",
    placeholder:
      "Clinical interpretation, progress, diagnosis (e.g., 'Mild improvement in oral-motor strength')",
  },
  {
    key: "plan",
    label: "P — Plan",
    placeholder:
      "Treatment plan, homework, next session goals (e.g., 'Continue daily picture-naming, focus on velars')",
  },
];

const AUTOSAVE_DELAY = 1500;

export function SoapNoteEditor({ patientId }: { patientId: string }) {
  const { user } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draft, setDraft] = useState({
    subjective: "",
    objective: "",
    assessment: "",
    plan: "",
  });
  const [signatureName, setSignatureName] = useState(user?.name ?? "");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const saveTimer = useRef<number | null>(null);

  const active = notes.find((n) => n.id === activeId) ?? null;
  const isSigned = active?.signed ?? false;

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("soap_notes")
      .select("*")
      .eq("patient_id", patientId)
      .order("created_at", { ascending: false });
    const list = (data as Note[]) || [];
    setNotes(list);
    if (list[0] && !activeId) {
      setActiveId(list[0].id);
      setDraft({
        subjective: list[0].subjective ?? "",
        objective: list[0].objective ?? "",
        assessment: list[0].assessment ?? "",
        plan: list[0].plan ?? "",
      });
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientId]);

  const newNote = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("soap_notes")
      .insert({
        patient_id: patientId,
        therapist_id: user.id,
        subjective: "",
        objective: "",
        assessment: "",
        plan: "",
      })
      .select()
      .maybeSingle();
    if (error || !data) {
      toast.error(error?.message ?? "Could not create note");
      return;
    }
    const n = data as Note;
    setNotes((prev) => [n, ...prev]);
    setActiveId(n.id);
    setDraft({ subjective: "", objective: "", assessment: "", plan: "" });
    setLastSaved(null);
  };

  const select = (n: Note) => {
    setActiveId(n.id);
    setDraft({
      subjective: n.subjective ?? "",
      objective: n.objective ?? "",
      assessment: n.assessment ?? "",
      plan: n.plan ?? "",
    });
    setLastSaved(null);
  };

  // Auto-save on draft change
  useEffect(() => {
    if (!active || isSigned) return;
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(async () => {
      setSaving(true);
      const { error } = await supabase
        .from("soap_notes")
        .update(draft)
        .eq("id", active.id);
      setSaving(false);
      if (error) toast.error(error.message);
      else {
        setLastSaved(new Date());
        setNotes((prev) =>
          prev.map((n) =>
            n.id === active.id ? { ...n, ...draft, updated_at: new Date().toISOString() } : n
          )
        );
      }
    }, AUTOSAVE_DELAY);
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, active?.id, isSigned]);

  const sign = async () => {
    if (!active || !signatureName.trim()) {
      toast.error("Type your full name to sign");
      return;
    }
    const { error } = await supabase
      .from("soap_notes")
      .update({
        ...draft,
        signed: true,
        signed_at: new Date().toISOString(),
        signature_name: signatureName.trim(),
      })
      .eq("id", active.id);
    if (error) toast.error(error.message);
    else {
      toast.success("Note signed and locked");
      load();
    }
  };

  if (loading) {
    return (
      <Card className="border-2">
        <CardContent className="py-10 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-2">
      <CardContent className="p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold font-heading flex items-center gap-2">
            <FileSignature className="h-4 w-4 text-primary" />
            SOAP Notes
          </h3>
          <Button size="sm" onClick={newNote} className="gap-1.5 h-8">
            <Plus className="h-3.5 w-3.5" />
            New
          </Button>
        </div>

        {notes.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {notes.map((n) => (
              <button
                key={n.id}
                onClick={() => select(n)}
                className={cn(
                  "shrink-0 px-3 py-1.5 rounded-full text-[11px] border-2 whitespace-nowrap transition",
                  n.id === activeId
                    ? "border-primary bg-primary/10 text-primary font-semibold"
                    : "border-border hover:border-primary/40"
                )}
              >
                {format(new Date(n.created_at), "MMM d · HH:mm")}
                {n.signed && <Lock className="h-2.5 w-2.5 inline ml-1" />}
              </button>
            ))}
          </div>
        )}

        {!active ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            No notes yet. Click "New" to start one.
          </p>
        ) : (
          <>
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>
                Created {format(new Date(active.created_at), "MMM d, yyyy HH:mm")}
              </span>
              <span className="flex items-center gap-1.5">
                {isSigned ? (
                  <Badge variant="outline" className="bg-success/15 text-success border-success/40 gap-1">
                    <Lock className="h-2.5 w-2.5" />
                    Signed by {active.signature_name}
                  </Badge>
                ) : saving ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" /> Saving…
                  </>
                ) : lastSaved ? (
                  <>
                    <CheckCircle2 className="h-3 w-3 text-success" /> Saved{" "}
                    {format(lastSaved, "HH:mm:ss")}
                  </>
                ) : (
                  <span className="opacity-50">Auto-save on</span>
                )}
              </span>
            </div>

            {FIELDS.map((f) => (
              <div key={f.key} className="space-y-1.5">
                <Label className="text-xs font-bold">{f.label}</Label>
                <Textarea
                  rows={3}
                  placeholder={f.placeholder}
                  value={(draft as any)[f.key]}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, [f.key as string]: e.target.value }))
                  }
                  disabled={isSigned}
                  className="text-sm resize-none"
                />
              </div>
            ))}

            {!isSigned && (
              <div className="border-t border-border pt-3 space-y-2">
                <Label className="text-xs font-bold">E-Signature</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Type your full name to sign"
                    value={signatureName}
                    onChange={(e) => setSignatureName(e.target.value)}
                  />
                  <Button onClick={sign} className="gap-2 shrink-0">
                    <FileSignature className="h-4 w-4" /> Sign & Lock
                  </Button>
                </div>
                <p className="text-[10px] text-muted-foreground">
                  Once signed, the note cannot be edited and becomes visible to the patient.
                </p>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
