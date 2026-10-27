import React, { useEffect, useState } from "react";
import { Settings2, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  DEFAULT_PREFS,
  loadPrefs,
  savePrefs,
  type NotificationPrefs,
} from "@/lib/notificationPrefs";

const HOURS = Array.from({ length: 24 }, (_, i) => i);

export function NotificationSettings({ trigger }: { trigger?: React.ReactNode }) {
  const { user } = useAuth();
  const { language } = useLanguage();
  const isKn = language === "kn";
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<NotificationPrefs>(DEFAULT_PREFS);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !user) return;
    setLoading(true);
    loadPrefs(user.id)
      .then(setPrefs)
      .finally(() => setLoading(false));
  }, [open, user]);

  const set = <K extends keyof NotificationPrefs>(k: K, v: NotificationPrefs[K]) =>
    setPrefs((p) => ({ ...p, [k]: v }));

  const save = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await savePrefs(user.id, prefs);
      toast.success(isKn ? "ಆದ್ಯತೆಗಳು ಉಳಿಸಲಾಗಿದೆ" : "Preferences saved");
      setOpen(false);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const rows: { key: keyof NotificationPrefs; en: string; kn: string; hint: { en: string; kn: string } }[] = [
    {
      key: "messages_enabled",
      en: "Messages",
      kn: "ಸಂದೇಶಗಳು",
      hint: { en: "Secure chat between you and your care team", kn: "ನಿಮ್ಮ ಆರೈಕೆ ತಂಡದೊಂದಿಗಿನ ಸಂದೇಶಗಳು" },
    },
    {
      key: "assessments_enabled",
      en: "Assessments",
      kn: "ಮೌಲ್ಯಮಾಪನಗಳು",
      hint: { en: "New clinical results and next steps", kn: "ಹೊಸ ಫಲಿತಾಂಶಗಳು ಮತ್ತು ಮುಂದಿನ ಹೆಜ್ಜೆಗಳು" },
    },
    {
      key: "reminders_enabled",
      en: "Reminders",
      kn: "ಜ್ಞಾಪನೆಗಳು",
      hint: { en: "Appointments and practice reminders", kn: "ಭೇಟಿ ಮತ್ತು ಅಭ್ಯಾಸ ಜ್ಞಾಪನೆಗಳು" },
    },
    {
      key: "progress_enabled",
      en: "Progress tips",
      kn: "ಪ್ರಗತಿ ಸಲಹೆಗಳು",
      hint: { en: "Daily nudges based on your practice", kn: "ನಿಮ್ಮ ಅಭ್ಯಾಸದ ಆಧಾರಿತ ದೈನಂದಿನ ಸಲಹೆಗಳು" },
    },
  ];

  const delivery: { key: keyof NotificationPrefs; en: string; kn: string; note?: { en: string; kn: string } }[] = [
    { key: "in_app_enabled", en: "In-app notifications", kn: "ಆ್ಯಪ್‌ನಲ್ಲಿ ಅಧಿಸೂಚನೆ" },
    { key: "toast_enabled", en: "Pop-up alerts", kn: "ಪಾಪ್-ಅಪ್ ಎಚ್ಚರಿಕೆ" },
    {
      key: "whatsapp_enabled",
      en: "WhatsApp updates",
      kn: "ವಾಟ್ಸಾಪ್ ಅಪ್‌ಡೇಟ್",
      note: { en: "Sent to the number on your profile", kn: "ಪ್ರೊಫೈಲ್‌ನಲ್ಲಿನ ಸಂಖ್ಯೆಗೆ ಕಳುಹಿಸಲಾಗುತ್ತದೆ" },
    },
  ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Notification settings">
            <Settings2 className="h-3.5 w-3.5" />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md max-h-[85vh] overflow-auto">
        <DialogHeader>
          <DialogTitle>{isKn ? "ಅಧಿಸೂಚನೆ ಆದ್ಯತೆಗಳು" : "Notification preferences"}</DialogTitle>
          <DialogDescription>
            {isKn
              ? "ಯಾವ ಅಪ್‌ಡೇಟ್‌ಗಳು ಬೇಕು ಮತ್ತು ಹೇಗೆ ಬರಬೇಕು ಎಂಬುದನ್ನು ಆರಿಸಿ."
              : "Choose which updates you receive and how they reach you."}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="py-10 flex justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-5">
            <section className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                {isKn ? "ಘಟನೆಗಳು" : "Events"}
              </h4>
              {rows.map((r) => (
                <div key={r.key} className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Label className="text-sm">{isKn ? r.kn : r.en}</Label>
                    <p className="text-[11px] text-muted-foreground">{isKn ? r.hint.kn : r.hint.en}</p>
                  </div>
                  <Switch
                    checked={Boolean(prefs[r.key])}
                    onCheckedChange={(v) => set(r.key, v as never)}
                  />
                </div>
              ))}
            </section>

            <section className="space-y-3 border-t border-border/60 pt-4">
              <h4 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                {isKn ? "ವಿತರಣೆ" : "Delivery"}
              </h4>
              {delivery.map((d) => (
                <div key={d.key} className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Label className="text-sm">{isKn ? d.kn : d.en}</Label>
                    {d.note && (
                      <p className="text-[11px] text-muted-foreground">{isKn ? d.note.kn : d.note.en}</p>
                    )}
                  </div>
                  <Switch
                    checked={Boolean(prefs[d.key])}
                    onCheckedChange={(v) => set(d.key, v as never)}
                  />
                </div>
              ))}
            </section>

            <section className="space-y-2 border-t border-border/60 pt-4">
              <h4 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                {isKn ? "ಶಾಂತ ಸಮಯ" : "Quiet hours"}
              </h4>
              <p className="text-[11px] text-muted-foreground">
                {isKn
                  ? "ಈ ಸಮಯದಲ್ಲಿ ಪಾಪ್-ಅಪ್ ಎಚ್ಚರಿಕೆಗಳು ಬರುವುದಿಲ್ಲ; ಅಧಿಸೂಚನೆಗಳು ಪಟ್ಟಿಯಲ್ಲಿ ಉಳಿಯುತ್ತವೆ."
                  : "Pop-ups are silenced during these hours; notifications still appear in the list."}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">{isKn ? "ಪ್ರಾರಂಭ" : "From"}</Label>
                  <Select
                    value={prefs.quiet_hours_start === null ? "off" : String(prefs.quiet_hours_start)}
                    onValueChange={(v) => set("quiet_hours_start", v === "off" ? null : Number(v))}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent className="max-h-60">
                      <SelectItem value="off">{isKn ? "ಆಫ್" : "Off"}</SelectItem>
                      {HOURS.map((h) => (
                        <SelectItem key={h} value={String(h)}>{`${String(h).padStart(2, "0")}:00`}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">{isKn ? "ಅಂತ್ಯ" : "To"}</Label>
                  <Select
                    value={prefs.quiet_hours_end === null ? "off" : String(prefs.quiet_hours_end)}
                    onValueChange={(v) => set("quiet_hours_end", v === "off" ? null : Number(v))}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent className="max-h-60">
                      <SelectItem value="off">{isKn ? "ಆಫ್" : "Off"}</SelectItem>
                      {HOURS.map((h) => (
                        <SelectItem key={h} value={String(h)}>{`${String(h).padStart(2, "0")}:00`}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </section>

            <Button onClick={save} disabled={saving} className="w-full gap-2">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isKn ? "ಉಳಿಸಿ" : "Save preferences"}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
