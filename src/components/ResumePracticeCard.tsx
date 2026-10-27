import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { PlayCircle, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { getExerciseById } from "@/data/exercises";

type Last = {
  category: string;
  exercise_id: string | null;
  exercise_text: string | null;
  created_at: string;
};

const TOOL_ROUTES: Record<string, string> = {
  picture_naming: "/picture-naming",
  oral_motor: "/oral-motor",
  breathing: "/breathing",
  matching: "/matching",
};

const CAT_LABELS_EN: Record<string, string> = {
  vowels: "Vowels",
  consonants: "Consonants",
  words: "Words",
  sentences: "Sentences",
  picture_naming: "Picture Naming",
  oral_motor: "Oral-Motor",
  breathing: "Breathing",
  matching: "Matching",
};
const CAT_LABELS_KN: Record<string, string> = {
  vowels: "ಸ್ವರಗಳು",
  consonants: "ವ್ಯಂಜನಗಳು",
  words: "ಪದಗಳು",
  sentences: "ವಾಕ್ಯಗಳು",
  picture_naming: "ಚಿತ್ರ ಸಂವಹನ",
  oral_motor: "ಮುಖ ವ್ಯಾಯಾಮ",
  breathing: "ಉಸಿರಾಟ",
  matching: "ಜೋಡಿ ಆಟ",
};

export function ResumePracticeCard() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const [last, setLast] = useState<Last | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("speech_attempts")
        .select("category, exercise_id, exercise_text, created_at")
        .eq("patient_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!cancelled && data) setLast(data as Last);
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (!last) return null;

  const isTool = last.category in TOOL_ROUTES;
  const ex = last.exercise_id ? getExerciseById(last.exercise_id) : null;
  const catLabel =
    (language === "kn" ? CAT_LABELS_KN : CAT_LABELS_EN)[last.category] ??
    last.category;

  const handleResume = () => {
    if (isTool) {
      navigate(TOOL_ROUTES[last.category]);
      return;
    }
    if (ex) {
      navigate(`/exercise/${ex.id}`);
      return;
    }
    navigate(`/exercises/${last.category}`);
  };

  const when = new Date(last.created_at);
  const diffMs = Date.now() - when.getTime();
  const mins = Math.floor(diffMs / 60000);
  const relative =
    mins < 1
      ? language === "kn"
        ? "ಈಗಷ್ಟೇ"
        : "just now"
      : mins < 60
      ? language === "kn"
        ? `${mins} ನಿ ಹಿಂದೆ`
        : `${mins} min ago`
      : mins < 60 * 24
      ? language === "kn"
        ? `${Math.floor(mins / 60)} ಗಂ ಹಿಂದೆ`
        : `${Math.floor(mins / 60)}h ago`
      : language === "kn"
      ? `${Math.floor(mins / 1440)} ದಿನ ಹಿಂದೆ`
      : `${Math.floor(mins / 1440)}d ago`;

  const title =
    ex?.kannadaText ??
    last.exercise_text ??
    (language === "kn" ? "ಹಿಂದಿನ ಅಭ್ಯಾಸ" : "Previous practice");

  return (
    <motion.button
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.99 }}
      onClick={handleResume}
      className="glass-card glass-accent p-5 w-full text-left flex items-center gap-4"
    >
      <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/30 shrink-0">
        <PlayCircle className="h-6 w-6 text-primary-foreground" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[11px] uppercase tracking-widest text-muted-foreground font-semibold">
          {language === "kn" ? "ಎಲ್ಲಿ ಬಿಟ್ಟಿದ್ದೀರೋ ಅಲ್ಲಿಂದ ಮುಂದುವರಿಸಿ" : "Resume where you left off"}
        </p>
        <p className="font-heading font-bold text-base truncate">{title}</p>
        <p className="text-xs text-muted-foreground truncate">
          {catLabel} · {relative}
        </p>
      </div>
      <ArrowRight className="h-5 w-5 text-primary shrink-0" />
    </motion.button>
  );
}
