import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { DashboardShell } from "@/components/DashboardShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Save, Loader2, Trash2, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const CATEGORIES = [
  "vowels",
  "consonants",
  "words",
  "sentences",
  "picture_naming",
  "oral_motor",
  "breathing",
  "matching",
];

interface DayPlan {
  day: string;
  category: string;
  items: string;
  duration: number;
}

export default function PlanBuilder() {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [patient, setPatient] = useState<{ name: string } | null>(null);
  const [title, setTitle] = useState("Weekly Practice Plan");
  const [days, setDays] = useState<DayPlan[]>(
    DAYS.map((d) => ({ day: d, category: "words", items: "", duration: 15 }))
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!patientId) return;
    (async () => {
      const { data } = await supabase
        .from("patients")
        .select("name")
        .eq("id", patientId)
        .maybeSingle();
      setPatient(data);
      const { data: existing } = await supabase
        .from("practice_plans")
        .select("title, days")
        .eq("patient_id", patientId)
        .eq("active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (existing) {
        setTitle(existing.title);
        const raw = existing.days as unknown;
        if (Array.isArray(raw) && raw.length) {
          setDays(raw as DayPlan[]);
        }
      }
    })();
  }, [patientId]);

  const updateDay = (idx: number, patch: Partial<DayPlan>) =>
    setDays((arr) => arr.map((d, i) => (i === idx ? { ...d, ...patch } : d)));

  const save = async () => {
    if (!patientId || !user) return;
    setSaving(true);
    // Deactivate existing
    await supabase
      .from("practice_plans")
      .update({ active: false })
      .eq("patient_id", patientId)
      .eq("active", true);
    const { error } = await supabase.from("practice_plans").insert({
      patient_id: patientId,
      therapist_id: user.id,
      title,
      days: days as any,
      source: "manual",
    } as any);
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Plan saved.");
    navigate(`/therapist/patient/${patientId}`);
  };

  return (
    <DashboardShell
      title="Plan Builder"
      subtitle={patient ? `Designing a weekly plan for ${patient.name}` : "Weekly practice plan"}
      actions={
        <Button size="sm" variant="ghost" onClick={() => navigate(-1)} className="gap-1.5">
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
      }
    >
      <div className="space-y-5 max-w-4xl">
        <div className="glass-card p-5 space-y-3">
          <label className="text-[11px] uppercase tracking-widest font-semibold text-muted-foreground">
            Plan title
          </label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="flex gap-2 flex-wrap pt-2">
            <Button onClick={save} disabled={saving} className="gap-1.5">
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Save plan
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {days.map((d, i) => (
            <motion.div
              key={d.day}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
            >
              <Card className="glass-card border-0">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-heading font-extrabold text-base">{d.day}</h4>
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Day {i + 1}
                    </span>
                  </div>
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-muted-foreground">
                      Category
                    </label>
                    <select
                      value={d.category}
                      onChange={(e) => updateDay(i, { category: e.target.value })}
                      className="w-full mt-1 rounded-md border border-input bg-background/40 px-2 py-1.5 text-sm"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c.replace("_", " ")}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-muted-foreground">
                      Specific items
                    </label>
                    <Textarea
                      value={d.items}
                      onChange={(e) => updateDay(i, { items: e.target.value })}
                      rows={2}
                      placeholder="e.g. ಅ, ಆ, ಇ vowels"
                      className="mt-1 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-muted-foreground">
                      Duration (min)
                    </label>
                    <Input
                      type="number"
                      value={d.duration}
                      onChange={(e) =>
                        updateDay(i, { duration: parseInt(e.target.value) || 0 })
                      }
                      className="mt-1"
                    />
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
