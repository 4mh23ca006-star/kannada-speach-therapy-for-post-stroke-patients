import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Phone, Mail, MapPin, Clock, Stethoscope, Navigation, Star, Loader2, Save, RefreshCw } from "lucide-react";
import aiishLogo from "@/assets/aiish-logo.png";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Therapist {
  id: string;
  name: string;
  role: string | null;
  phone: string | null;
  email: string | null;
  hours: string | null;
}

const AIISH_ADDRESS =
  "All India Institute of Speech and Hearing, Manasagangothri, Mysuru, Karnataka 570006";
const AIISH_MAP_URL =
  "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(AIISH_ADDRESS);
const AIISH_MAP_EMBED =
  "https://maps.google.com/maps?q=" + encodeURIComponent(AIISH_ADDRESS) + "&z=16&output=embed";

export function TherapistContact() {
  const { user } = useAuth();
  const [therapists, setTherapists] = useState<Therapist[]>([]);
  const [assignedId, setAssignedId] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const [{ data: tps }, { data: pat }] = await Promise.all([
        (supabase as any)
          .from("therapist_directory")
          .select("id, name, role, hours")
          .order("name"),
        user
          ? supabase.from("patients").select("assigned_therapist_id").eq("id", user.id).maybeSingle()
          : Promise.resolve({ data: null } as any),
      ]);
      const aId = (pat as any)?.assigned_therapist_id ?? null;
      let list: Therapist[] = (tps ?? []).map((t: any) => ({
        id: t.id,
        name: t.name,
        role: t.role,
        hours: t.hours,
        phone: null,
        email: null,
      }));
      // Contact details only visible for the patient's assigned therapist (RLS-restricted)
      if (aId) {
        const { data: assigned } = await supabase
          .from("therapist_profiles")
          .select("id, phone, email")
          .eq("id", aId)
          .maybeSingle();
        if (assigned) {
          list = list.map((t) =>
            t.id === aId ? { ...t, phone: assigned.phone, email: assigned.email } : t
          );
        }
      }
      setTherapists(list);
      setAssignedId(aId);
      setPendingId(aId);
      setLoading(false);
    })();
  }, [user]);

  const requestSelect = (id: string) => {
    setPendingId(id);
    setConfirmOpen(true);
  };

  const confirmSave = async () => {
    if (!user || !pendingId) return;
    setSaving(true);
    const { error } = await supabase
      .from("patients")
      .update({ assigned_therapist_id: pendingId })
      .eq("id", user.id);
    setSaving(false);
    setConfirmOpen(false);
    if (error) {
      toast.error(error.message);
    } else {
      setAssignedId(pendingId);
      toast.success(assignedId ? "Therapist updated" : "Therapist saved");
    }
  };

  const pendingTherapist = therapists.find((t) => t.id === pendingId);
  const isChange = !!assignedId && pendingId !== assignedId;

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 }}
      className="space-y-4"
    >
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-extrabold font-heading flex items-center gap-2">
            <Stethoscope className="h-5 w-5 text-primary" />
            Choose Your Therapist
          </h3>
          <p className="text-xs text-muted-foreground">
            Select your dedicated AIISH care therapist
          </p>
        </div>
        <img src={aiishLogo} alt="AIISH logo" width={48} height={48} loading="lazy" className="h-12 w-12 object-contain drop-shadow-sm" />
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      ) : (
        <div className="grid gap-3">
          {therapists.map((tp) => {
            const isAssigned = tp.id === assignedId;
            const isPending = tp.id === pendingId;
            return (
              <Card
                key={tp.id}
                className={`overflow-hidden border-2 card-hover bg-gradient-to-br from-card to-secondary/30 ${
                  isAssigned ? "border-primary ring-2 ring-primary/30" : isPending ? "border-accent" : "border-border/60"
                }`}
              >
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-md shadow-primary/20 shrink-0">
                      <Stethoscope className="h-6 w-6 text-primary-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold font-heading text-base leading-tight flex items-center gap-2">
                        {tp.name}
                        {isAssigned && <Star className="h-4 w-4 fill-primary text-primary" />}
                      </h4>
                      <p className="text-xs text-muted-foreground">{tp.role}</p>
                    </div>
                  </div>

                  {tp.hours && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span className="text-foreground/80">{tp.hours}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    {tp.phone && (
                      <Button asChild size="sm" className="gap-1.5 rounded-xl">
                        <a href={`tel:${tp.phone.replace(/\s/g, "")}`}>
                          <Phone className="h-3.5 w-3.5" /> Call
                        </a>
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant={isAssigned ? "secondary" : "default"}
                      className="gap-1.5 rounded-xl ml-auto"
                      disabled={saving}
                      onClick={() => requestSelect(tp.id)}
                    >
                      {isAssigned ? (
                        <><Star className="h-3.5 w-3.5" /> My Therapist</>
                      ) : assignedId ? (
                        <><RefreshCw className="h-3.5 w-3.5" /> Change</>
                      ) : (
                        <><Star className="h-3.5 w-3.5" /> Choose</>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {isChange ? "Change your therapist?" : "Confirm your therapist"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {isChange
                ? `You are switching to ${pendingTherapist?.name}. Your previous therapist will no longer receive your new updates.`
                : `${pendingTherapist?.name} will be assigned as your dedicated AIISH care therapist.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmSave} disabled={saving} className="gap-1.5">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* AIISH location card */}
      <Card className="overflow-hidden border-2 border-primary/20 bg-gradient-to-br from-primary/5 via-card to-accent/5">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-start gap-3">
            <img src={aiishLogo} alt="AIISH" width={56} height={56} loading="lazy" className="h-14 w-14 object-contain shrink-0" />
            <div className="flex-1 min-w-0">
              <h4 className="font-bold font-heading text-base leading-tight">All India Institute of Speech and Hearing</h4>
              <p className="text-xs text-muted-foreground mt-0.5 flex items-start gap-1">
                <MapPin className="h-3.5 w-3.5 text-accent mt-0.5 shrink-0" />
                <span>Manasagangothri, Mysuru, Karnataka 570006</span>
              </p>
            </div>
          </div>
          <div className="rounded-xl overflow-hidden border-2 border-border/60 aspect-video bg-muted">
            <iframe title="AIISH Mysore location" src={AIISH_MAP_EMBED} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="w-full h-full" style={{ border: 0 }} allowFullScreen />
          </div>
          <Button asChild variant="outline" className="w-full gap-2 rounded-xl border-2 border-primary/30 hover:bg-primary/5">
            <a href={AIISH_MAP_URL} target="_blank" rel="noopener noreferrer">
              <Navigation className="h-4 w-4" /> Get Directions
            </a>
          </Button>
        </CardContent>
      </Card>
    </motion.section>
  );
}
