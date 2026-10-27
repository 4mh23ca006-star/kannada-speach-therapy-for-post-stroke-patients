import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Volume2, BookMarked, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { speakKannada } from "@/lib/speak";
import { toast } from "@/components/ui/sonner";

interface PracticeWord {
  id: string;
  word: string;
  transliteration: string | null;
  translation: string | null;
  emoji: string | null;
  category: string | null;
  notes: string | null;
  target_patient_id: string | null;
  created_by: string;
  created_at: string;
}

interface Props {
  /** When set, therapist mode targeting this patient. When null, patient view only. */
  patientId?: string;
  /** "therapist" enables add/delete; "patient" is read-only */
  mode: "therapist" | "patient";
}

export function CustomPracticeWords({ patientId, mode }: Props) {
  const { user } = useAuth();
  const { language } = useLanguage();
  const [words, setWords] = useState<PracticeWord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // form state
  const [word, setWord] = useState("");
  const [translit, setTranslit] = useState("");
  const [translation, setTranslation] = useState("");
  const [emoji, setEmoji] = useState("📝");
  const [notes, setNotes] = useState("");

  const load = async () => {
    setLoading(true);
    let q = supabase.from("practice_words").select("*").order("created_at", { ascending: false });
    if (mode === "therapist" && patientId) {
      q = q.eq("target_patient_id", patientId);
    }
    // Patient view: RLS already filters to assigned/global rows.
    const { data, error } = await q;
    if (!error && data) setWords(data as PracticeWord[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientId, mode]);

  const add = async () => {
    if (!user || !word.trim()) return;
    setSaving(true);
    const { error } = await supabase.from("practice_words").insert({
      created_by: user.id,
      target_patient_id: patientId ?? null,
      word: word.trim(),
      transliteration: translit.trim() || null,
      translation: translation.trim() || null,
      emoji: emoji || "📝",
      notes: notes.trim() || null,
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(language === "kn" ? "ಸೇರಿಸಲಾಗಿದೆ" : "Word added");
    setWord("");
    setTranslit("");
    setTranslation("");
    setEmoji("📝");
    setNotes("");
    setShowForm(false);
    load();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("practice_words").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    setWords((w) => w.filter((x) => x.id !== id));
  };

  return (
    <Card className="border-2 bg-gradient-to-br from-primary/5 via-card to-accent/5">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center gap-2">
          <BookMarked className="h-5 w-5 text-primary" />
          <div className="flex-1 min-w-0">
            <h3 className="font-bold font-heading text-sm">
              {mode === "therapist"
                ? language === "kn" ? "ರೋಗಿಗೆ ಪದಗಳನ್ನು ನಿಯೋಜಿಸಿ" : "Assigned Practice Words"
                : language === "kn" ? "ನಿಮ್ಮ ವೈದ್ಯರಿಂದ ಪದಗಳು" : "Words from your Therapist"}
            </h3>
            <p className="text-[11px] text-muted-foreground">
              {mode === "therapist"
                ? language === "kn"
                  ? "ಈ ರೋಗಿಗೆ ಅಭ್ಯಾಸ ಮಾಡಲು ಕಸ್ಟಮ್ ಪದಗಳನ್ನು ಸೇರಿಸಿ."
                  : "Add custom Kannada words/phrases for this patient to practice."
                : language === "kn"
                ? "ವೈದ್ಯರು ನಿಯೋಜಿಸಿದ ಪದಗಳು — ಧ್ವನಿ ಕೇಳಲು ಮುಟ್ಟಿ"
                : "Tap any card to hear the Kannada pronunciation."}
            </p>
          </div>
          <Badge variant="secondary">{words.length}</Badge>
        </div>

        {mode === "therapist" && (
          <div>
            {!showForm ? (
              <Button size="sm" onClick={() => setShowForm(true)} className="gap-1.5">
                <Plus className="h-4 w-4" />
                {language === "kn" ? "ಪದ ಸೇರಿಸಿ" : "Add word"}
              </Button>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-2 p-3 rounded-xl border-2 border-dashed bg-background/60"
              >
                <div className="grid grid-cols-[60px_1fr] gap-2">
                  <div>
                    <Label className="text-[10px]">{language === "kn" ? "ಎಮೋಜಿ" : "Emoji"}</Label>
                    <Input value={emoji} onChange={(e) => setEmoji(e.target.value)} maxLength={2} className="text-center text-xl h-10" />
                  </div>
                  <div>
                    <Label className="text-[10px]">{language === "kn" ? "ಕನ್ನಡ ಪದ *" : "Kannada word *"}</Label>
                    <Input value={word} onChange={(e) => setWord(e.target.value)} placeholder={language === "kn" ? "ಉದಾ: ನೀರು" : "e.g. ನೀರು"} className="h-10" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-[10px]">{language === "kn" ? "ಲಿಪ್ಯಂತರ" : "Transliteration"}</Label>
                    <Input value={translit} onChange={(e) => setTranslit(e.target.value)} placeholder="nīru" className="h-9" />
                  </div>
                  <div>
                    <Label className="text-[10px]">{language === "kn" ? "ಇಂಗ್ಲಿಷ್ ಅರ್ಥ" : "English meaning"}</Label>
                    <Input value={translation} onChange={(e) => setTranslation(e.target.value)} placeholder="Water" className="h-9" />
                  </div>
                </div>
                <div>
                  <Label className="text-[10px]">{language === "kn" ? "ಟಿಪ್ಪಣಿಗಳು (ಐಚ್ಛಿಕ)" : "Notes (optional)"}</Label>
                  <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder={language === "kn" ? "ದಿನಕ್ಕೆ 5 ಬಾರಿ ಅಭ್ಯಾಸ ಮಾಡಿ." : "Practice 5x daily, focus on long ī sound."} />
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={add} disabled={saving || !word.trim()} className="flex-1">
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : language === "kn" ? "ಉಳಿಸಿ" : "Save"}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setShowForm(false)}>
                    {language === "kn" ? "ರದ್ದುಮಾಡಿ" : "Cancel"}
                  </Button>
                </div>
              </motion.div>
            )}
          </div>
        )}

        {loading ? (
          <div className="py-6 flex justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : words.length === 0 ? (
          <p className="text-xs text-center text-muted-foreground py-4">
            {mode === "therapist"
              ? language === "kn"
                ? "ಇನ್ನೂ ಯಾವುದೇ ಕಸ್ಟಮ್ ಪದಗಳಿಲ್ಲ. ಮೇಲ್ಭಾಗದಲ್ಲಿ ಮೊದಲನೆಯದನ್ನು ಸೇರಿಸಿ."
                : "No custom words yet. Add the first one above."
              : language === "kn"
              ? "ಇನ್ನೂ ಯಾವುದೇ ಪದಗಳಿಲ್ಲ."
              : "No words assigned yet."}
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <AnimatePresence>
              {words.map((w) => (
                <motion.button
                  key={w.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  onClick={() => speakKannada(w.word)}
                  className="group relative text-left p-3 rounded-xl border-2 bg-card hover:border-primary transition-colors shadow-sm"
                >
                  <div className="flex items-start gap-2">
                    <span className="text-2xl leading-none">{w.emoji || "📝"}</span>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold font-heading text-sm leading-tight truncate">{w.word}</div>
                      {w.transliteration && (
                        <div className="text-[10px] text-muted-foreground italic truncate">{w.transliteration}</div>
                      )}
                      {w.translation && (
                        <div className="text-[10px] text-foreground/70 truncate">{w.translation}</div>
                      )}
                    </div>
                    <Volume2 className="h-3 w-3 text-primary opacity-60 shrink-0" />
                  </div>
                  {w.notes && (
                    <p className="text-[10px] text-muted-foreground mt-1 line-clamp-2">{w.notes}</p>
                  )}
                  {mode === "therapist" && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        remove(w.id);
                      }}
                      className="absolute top-1 right-1 p-1 rounded-md text-destructive opacity-0 group-hover:opacity-100 hover:bg-destructive/10"
                      aria-label="Delete word"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </motion.button>
              ))}
            </AnimatePresence>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
