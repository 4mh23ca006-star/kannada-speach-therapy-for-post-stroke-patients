import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { NavHeader } from "@/components/NavHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Loader2, ArrowRight, ArrowLeft, Check, Sparkles } from "lucide-react";
import { toast } from "sonner";

// Clinical conditions supported in the platform practice modules
const DISORDERS = [
  { key: "aphasia", en: "Aphasia (post-stroke word retrieval)", kn: "ಅಫೇಶಿಯಾ (ಪಾರ್ಶ್ವವಾಯು ನಂತರದ ಮಾತು ಕೊರತೆ)" },
  { key: "apraxia", en: "Apraxia of Speech (motor planning)", kn: "ಮಾತಿನ ಅಪ್ರಾಕ್ಸಿಯಾ (ಉಚ್ಚಾರಣಾ ನಿಯಂತ್ರಣ)" },
  { key: "dysarthria", en: "Dysarthria (articulation)", kn: "ಡಿಸಾರ್ಥ್ರಿಯಾ (ಸ್ನಾಯು ದೋಷದ ಮಾತು)" },
];

export default function Onboarding() {
  const { user } = useAuth();
  const { language, toggleLanguage } = useLanguage();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [lang, setLang] = useState<"en" | "kn">(language);
  const [disorder, setDisorder] = useState<string>("");
  const [age, setAge] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [saving, setSaving] = useState(false);

  const kn = lang === "kn";
  const phoneDigits = phone.replace(/\D/g, "");
  const validPhone =
    phone.trim() === "" ||
    (/^[+\d\s().-]+$/.test(phone) && phoneDigits.length >= 10 && phoneDigits.length <= 15);

  useEffect(() => {
    // Sync global language when user picks
    if (lang !== language) toggleLanguage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const finish = async () => {
    if (!user) {
      toast.error(kn ? "ನಿಮ್ಮ ಲಾಗಿನ್ ಅವಧಿ ಮುಗಿದಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಲಾಗಿನ್ ಆಗಿ." : "Your session has expired. Please sign in again.");
      navigate("/login?role=patient", { replace: true });
      return;
    }
    setSaving(true);
    try {
      const disorderLabel = DISORDERS.find((d) => d.key === disorder)?.en ?? "Post-stroke aphasia";
      const { error } = await supabase
        .from("patients")
        .upsert({
          id: user.id,
          email: user.email,
          name: user.name,
          preferred_language: lang,
          condition: disorderLabel,
          age: age ? Number(age) : null,
          phone: phone.trim() || null,
          updated_at: new Date().toISOString(),
        }, { onConflict: "id" });

      if (error) {
        const message = error.message || (kn
          ? "ನಿಮ್ಮ ವಿವರಗಳನ್ನು ಉಳಿಸಲಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."
          : "We could not save your details. Please try again.");
        toast.error(message);
        return;
      }

      // Confirm the intake is actually available before routing to the dashboard.
      const { data: savedProfile, error: verifyError } = await supabase
        .from("patients")
        .select("id, condition, preferred_language, age")
        .eq("id", user.id)
        .maybeSingle();

      if (verifyError || !savedProfile?.condition || !savedProfile?.preferred_language || typeof savedProfile.age !== "number") {
        toast.error(kn
          ? "ನಿಮ್ಮ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."
          : "We could not verify your saved details. Please try again.");
        return;
      }

      toast.success(kn ? "ಸ್ವಾಗತ! ನಿಮ್ಮ ಖಾತೆ ಸಿದ್ಧವಾಗಿದೆ." : "Welcome! Your account is ready.");
      navigate("/patient", { replace: true });
    } catch {
      toast.error(kn
        ? "ಸರ್ವರ್‌ಗೆ ಸಂಪರ್ಕ ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಲವು ಕ್ಷಣಗಳ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."
        : "We could not reach the server. Please try again in a moment.");
    } finally {
      setSaving(false);
    }
  };

  const steps = [
    {
      title: kn ? "ನೀವು ಯಾವ ಭಾಷೆಯಲ್ಲಿ ಮುಂದುವರಿಯಲು ಬಯಸುತ್ತೀರಿ?" : "Which language would you like to continue in?",
      valid: !!lang,
      body: (
        <RadioGroup value={lang} onValueChange={(v) => setLang(v as "en" | "kn")} className="grid grid-cols-2 gap-3">
          {[
            { v: "kn", label: "ಕನ್ನಡ", sub: "ಕನ್ನಡದಲ್ಲಿ ಮುಂದುವರಿಯಿರಿ" },
            { v: "en", label: "English", sub: "Continue in English" },
          ].map((opt) => (
            <label key={opt.v} htmlFor={`lang-${opt.v}`} className={`cursor-pointer rounded-xl border-2 p-4 transition ${lang === opt.v ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}>
              <div className="flex items-center gap-3">
                <RadioGroupItem value={opt.v} id={`lang-${opt.v}`} />
                <div>
                  <div className="font-heading font-bold">{opt.label}</div>
                  <div className="text-xs text-muted-foreground">{opt.sub}</div>
                </div>
              </div>
            </label>
          ))}
        </RadioGroup>
      ),
    },
    {
      title: kn ? "ನಿಮ್ಮ ಮಾತು ಅಥವಾ ಭಾಷೆಯ ಮುಖ್ಯ ಸವಾಲು ಯಾವುದು?" : "Which speech condition are you practicing for?",
      valid: !!disorder,
      body: (
        <RadioGroup value={disorder} onValueChange={setDisorder} className="grid gap-2">
          {DISORDERS.map((d) => (
            <label key={d.key} htmlFor={`d-${d.key}`} className={`cursor-pointer rounded-xl border-2 p-3.5 transition ${disorder === d.key ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}>
              <div className="flex items-center gap-3">
                <RadioGroupItem value={d.key} id={`d-${d.key}`} />
                <span className="font-semibold text-sm">{kn ? d.kn : d.en}</span>
              </div>
            </label>
          ))}
        </RadioGroup>
      ),
    },
    {
      title: kn ? "ನಿಮ್ಮ ವಯಸ್ಸು ಎಷ್ಟು?" : "What is your age?",
      valid: age !== "" && Number(age) > 0 && Number(age) < 120,
      body: (
        <div className="space-y-2 max-w-xs">
          <Label htmlFor="age">{kn ? "ವಯಸ್ಸು (ವರ್ಷಗಳಲ್ಲಿ)" : "Age (in years)"}</Label>
          <Input id="age" type="number" min={1} max={120} value={age} onChange={(e) => setAge(e.target.value)} placeholder="e.g. 55" className="text-lg h-12" />
        </div>
      ),
    },
    {
      title: kn ? "ದೈನಂದಿನ ಅಭ್ಯಾಸ ನೆನಪಿಸುವಿಕೆಗಾಗಿ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ (ಐಚ್ಛಿಕ)" : "Mobile number (for reminders)",
      valid: validPhone,
      body: (
        <div className="space-y-2 max-w-xs">
          <Label htmlFor="phone">{kn ? "ಮೊಬೈಲ್ ಸಂಖ್ಯೆ" : "Mobile number"}</Label>
          <Input
            id="phone"
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98xxxxxxxx"
            className="text-lg h-12"
          />
          <p className="text-xs text-muted-foreground">
            {kn
              ? "ದೈನಂದಿನ ಅಭ್ಯಾಸ ಸೂಚನೆಗಳು ಮತ್ತು ಪ್ರಗತಿ ಪರಿಶೀಲನೆಗಾಗಿ ಬಳಸಲಾಗುತ್ತದೆ."
              : "Used for daily practice reminders and clinical updates."}
          </p>
        </div>
      ),
    },
  ];

  const current = steps[step];
  const isLast = step === steps.length - 1;

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-background via-secondary/30 to-background">
      <NavHeader />
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-lg">
          <Card className="border-2 shadow-xl">
            <CardContent className="p-6 space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                  <Sparkles className="h-4 w-4" />
                  {kn ? `ಹಂತ ${step + 1} / ${steps.length}` : `Step ${step + 1} of ${steps.length}`}
                </div>
                <div className="flex gap-1">
                  {steps.map((_, i) => (
                    <div key={i} className={`h-1.5 w-8 rounded-full ${i <= step ? "bg-primary" : "bg-border"}`} />
                  ))}
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-5"
                >
                  <h2 className="text-xl font-bold font-heading leading-tight">{current.title}</h2>
                  {current.body}
                </motion.div>
              </AnimatePresence>

              <div className="flex items-center justify-between pt-2">
                <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0 || saving} className="gap-1.5">
                  <ArrowLeft className="h-4 w-4" />
                  {kn ? "ಹಿಂದೆ" : "Back"}
                </Button>
                {isLast ? (
                  <Button onClick={finish} disabled={!current.valid || saving} className="gap-1.5">
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                    {kn ? "ಆರಂಭಿಸಿ" : "Get Started"}
                  </Button>
                ) : (
                  <Button onClick={() => setStep((s) => s + 1)} disabled={!current.valid} className="gap-1.5">
                    {kn ? "ಮುಂದೆ" : "Next"}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}
