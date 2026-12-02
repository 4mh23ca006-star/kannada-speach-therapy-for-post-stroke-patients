import React, { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Stethoscope,
  AlertTriangle,
  ClipboardList,
  Pill,
  PhoneCall,
  Save,
  Loader2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface EhrFields {
  medical_history: string | null;
  allergies: string | null;
  treatment_plan: string | null;
  emergency_contact: string | null;
  date_of_birth: string | null;
  therapist_notes: string | null;
}

export function EhrPanel({ patientId }: { patientId: string }) {
  const [fields, setFields] = useState<EhrFields>({
    medical_history: "",
    allergies: "",
    treatment_plan: "",
    emergency_contact: "",
    date_of_birth: "",
    therapist_notes: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from("patients")
        .select(
          "medical_history, allergies, treatment_plan, emergency_contact, date_of_birth, therapist_notes"
        )
        .eq("id", patientId)
        .maybeSingle();
      if (data)
        setFields({
          medical_history: data.medical_history ?? "",
          allergies: data.allergies ?? "",
          treatment_plan: data.treatment_plan ?? "",
          emergency_contact: data.emergency_contact ?? "",
          date_of_birth: data.date_of_birth ?? "",
          therapist_notes: data.therapist_notes ?? "",
        });
      setLoading(false);
    };
    load();
  }, [patientId]);

  const save = async () => {
    setSaving(true);
    const payload = {
      medical_history: fields.medical_history || null,
      allergies: fields.allergies || null,
      treatment_plan: fields.treatment_plan || null,
      emergency_contact: fields.emergency_contact || null,
      date_of_birth: fields.date_of_birth || null,
      therapist_notes: fields.therapist_notes || null,
    };
    const { error } = await supabase
      .from("patients")
      .update(payload)
      .eq("id", patientId);
    setSaving(false);
    if (error) toast.error(error.message);
    else toast.success("Patient record updated");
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
        <h3 className="font-bold font-heading flex items-center gap-2">
          <Stethoscope className="h-4 w-4 text-primary" />
          Medical Record
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-bold flex items-center gap-1.5">
              <PhoneCall className="h-3 w-3" /> Emergency Contact
            </Label>
            <Input
              value={fields.emergency_contact ?? ""}
              onChange={(e) =>
                setFields((f) => ({ ...f, emergency_contact: e.target.value }))
              }
              placeholder="Name + phone"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">Date of Birth</Label>
            <Input
              type="date"
              value={fields.date_of_birth ?? ""}
              onChange={(e) =>
                setFields((f) => ({ ...f, date_of_birth: e.target.value }))
              }
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-bold flex items-center gap-1.5">
            <AlertTriangle className="h-3 w-3 text-warning" /> Allergies
          </Label>
          <Input
            value={fields.allergies ?? ""}
            onChange={(e) =>
              setFields((f) => ({ ...f, allergies: e.target.value }))
            }
            placeholder="e.g., Penicillin, latex"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-bold flex items-center gap-1.5">
            <Pill className="h-3 w-3" /> Medical History
          </Label>
          <Textarea
            rows={3}
            value={fields.medical_history ?? ""}
            onChange={(e) =>
              setFields((f) => ({ ...f, medical_history: e.target.value }))
            }
            placeholder="Conditions, surgeries, medications, dates of stroke, etc."
            className="resize-none text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-bold flex items-center gap-1.5">
            <ClipboardList className="h-3 w-3" /> Treatment Plan
          </Label>
          <Textarea
            rows={3}
            value={fields.treatment_plan ?? ""}
            onChange={(e) =>
              setFields((f) => ({ ...f, treatment_plan: e.target.value }))
            }
            placeholder="Goals, frequency, modalities, expected outcomes"
            className="resize-none text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-bold">Private Therapist Notes</Label>
          <Textarea
            rows={3}
            value={fields.therapist_notes ?? ""}
            onChange={(e) =>
              setFields((f) => ({ ...f, therapist_notes: e.target.value }))
            }
            placeholder="Internal notes (not visible to patient)"
            className="resize-none text-sm"
          />
        </div>

        <Button onClick={save} disabled={saving} className="w-full gap-2">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Record
        </Button>
      </CardContent>
    </Card>
  );
}
