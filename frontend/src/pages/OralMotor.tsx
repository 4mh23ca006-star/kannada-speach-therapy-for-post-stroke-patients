import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLanguage } from "@/contexts/LanguageContext";
import { NavHeader } from "@/components/NavHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { speakKannada, speakEnglish, speakLocalized, warmupVoices } from "@/lib/speak";
import { cn } from "@/lib/utils";
import { logAttempt } from "@/lib/logAttempt";
import { useAuth } from "@/contexts/AuthContext";

interface OralExercise {
  id: string;
  emoji: string;
  nameEn: string;
  nameKn: string;
  instructionEn: string;
  instructionKn: string;
  cueEn: string; // short voice cue spoken at start of each rep
  cueKn: string;
  holdSeconds: number;
  reps: number;
}

const exercises: OralExercise[] = [
  {
    id: "smile",
    emoji: "😀",
    nameEn: "Wide Smile",
    nameKn: "ಅಗಲ ನಗು",
    instructionEn: "Smile as wide as you can. Hold, then relax.",
    instructionKn: "ಸಾಧ್ಯವಾದಷ್ಟು ಅಗಲವಾಗಿ ನಗಿ. ಹಿಡಿದು, ನಂತರ ವಿಶ್ರಾಂತಿ.",
    cueEn: "Smile wide and hold",
    cueKn: "ಅಗಲವಾಗಿ ನಗಿ ಮತ್ತು ಹಿಡಿಯಿರಿ",
    holdSeconds: 3,
    reps: 5,
  },
  {
    id: "pucker",
    emoji: "😗",
    nameEn: "Pucker / Kiss",
    nameKn: "ತುಟಿ ಒಟ್ಟುಗೂಡಿಸಿ",
    instructionEn: "Pucker your lips like blowing a kiss. Hold.",
    instructionKn: "ಮುತ್ತು ನೀಡುವಂತೆ ತುಟಿಗಳನ್ನು ಒಟ್ಟುಗೂಡಿಸಿ. ಹಿಡಿಯಿರಿ.",
    cueEn: "Pucker your lips and hold",
    cueKn: "ತುಟಿ ಒಟ್ಟುಗೂಡಿಸಿ ಹಿಡಿಯಿರಿ",
    holdSeconds: 3,
    reps: 5,
  },
  {
    id: "tongue-side",
    emoji: "👅",
    nameEn: "Tongue Side-to-Side",
    nameKn: "ನಾಲಿಗೆ ಎಡ-ಬಲ",
    instructionEn: "Stick out your tongue. Move it left, then right.",
    instructionKn: "ನಾಲಿಗೆಯನ್ನು ಹೊರಚಾಚಿ. ಎಡಕ್ಕೆ, ನಂತರ ಬಲಕ್ಕೆ ಚಲಿಸಿ.",
    cueEn: "Tongue left, then right",
    cueKn: "ನಾಲಿಗೆ ಎಡಕ್ಕೆ, ನಂತರ ಬಲಕ್ಕೆ",
    holdSeconds: 2,
    reps: 6,
  },
  {
    id: "tongue-out",
    emoji: "😛",
    nameEn: "Tongue In and Out",
    nameKn: "ನಾಲಿಗೆ ಒಳಗೆ-ಹೊರಗೆ",
    instructionEn: "Stick your tongue out, then back in.",
    instructionKn: "ನಾಲಿಗೆ ಹೊರಚಾಚಿ, ನಂತರ ಒಳಗೆ ತೆಗೆದುಕೊಳ್ಳಿ.",
    cueEn: "Tongue out, then in",
    cueKn: "ನಾಲಿಗೆ ಹೊರಗೆ, ನಂತರ ಒಳಗೆ",
    holdSeconds: 2,
    reps: 8,
  },
  {
    id: "cheek-puff",
    emoji: "🫠",
    nameEn: "Puff Cheeks",
    nameKn: "ಕೆನ್ನೆ ಊದಿಸಿ",
    instructionEn: "Puff up both cheeks with air. Hold, then release.",
    instructionKn: "ಎರಡೂ ಕೆನ್ನೆಗಳಲ್ಲಿ ಗಾಳಿ ತುಂಬಿ. ಹಿಡಿದು, ಬಿಡಿ.",
    cueEn: "Puff your cheeks and hold",
    cueKn: "ಕೆನ್ನೆ ಊದಿಸಿ ಹಿಡಿಯಿರಿ",
    holdSeconds: 3,
    reps: 5,
  },
  {
    id: "jaw-open",
    emoji: "😮",
    nameEn: "Open Wide",
    nameKn: "ಬಾಯಿ ಅಗಲ ತೆರೆಯಿರಿ",
    instructionEn: "Open your mouth as wide as you can. Hold.",
    instructionKn: "ಬಾಯಿಯನ್ನು ಸಾಧ್ಯವಾದಷ್ಟು ಅಗಲ ತೆರೆಯಿರಿ. ಹಿಡಿಯಿರಿ.",
    cueEn: "Open your mouth wide and hold",
    cueKn: "ಬಾಯಿ ಅಗಲ ತೆರೆದು ಹಿಡಿಯಿರಿ",
    holdSeconds: 3,
    reps: 5,
  },
];

export default function OralMotor() {
  const { language } = useLanguage();
  const { user } = useAuth();
  const [activeIdx, setActiveIdx] = useState(0);
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<"hold" | "rest">("hold");
  const [secLeft, setSecLeft] = useState(0);
  const [repDone, setRepDone] = useState(0);
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [voiceOn, setVoiceOn] = useState(true);
  const tickRef = useRef<number | null>(null);

  const ex = exercises[activeIdx];

  useEffect(() => warmupVoices(), []);

  // Speak helper that respects voice toggle. Queues one utterance at a time —
  // it waits for any current utterance to finish so KN + EN voices never mix.
  const say = (kn: string, en: string) => {
    if (!voiceOn) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const speakNow = () => speakLocalized(kn, en, language);
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      // Wait for the previous cue to finish before starting the next one.
      const check = window.setInterval(() => {
        if (!window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
          window.clearInterval(check);
          speakNow();
        }
      }, 120);
      // Safety timeout so we never wait forever.
      window.setTimeout(() => window.clearInterval(check), 4000);
    } else {
      speakNow();
    }
  };

  // Timer loop with voice cues (no numeric countdown so voices never overlap)
  useEffect(() => {
    if (!running) {
      if (tickRef.current) window.clearInterval(tickRef.current);
      return;
    }
    tickRef.current = window.setInterval(() => {
      setSecLeft((s) => {
        if (s > 1) return s - 1;
        // phase transition
        setPhase((p) => {
          if (p === "hold") {
            // entering REST
            say("ವಿಶ್ರಾಂತಿ", "Relax");
            return "rest";
          } else {
            // finished a rep, entering next HOLD
            setRepDone((r) => {
              const nr = r + 1;
              if (nr >= ex.reps) {
                setCompleted((c) => new Set(c).add(ex.id));
                setRunning(false);
                say("ಚೆನ್ನಾಗಿ ಮಾಡಿದಿರಿ", "Great job, exercise complete");
                if (user) {
                  logAttempt({
                    patientId: user.id,
                    category: "oral_motor",
                    exerciseId: ex.id,
                    exerciseText: `${ex.emoji} ${ex.nameEn} (${ex.reps} reps)`,
                    accuracyScore: null,
                    isCorrect: null,
                  });
                }
              } else {
                say(ex.cueKn, ex.cueEn);
              }
              return nr;
            });
            return "hold";
          }
        });
        return phase === "hold" ? 2 : ex.holdSeconds;
      });
    }, 1000);
    return () => {
      if (tickRef.current) window.clearInterval(tickRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, phase, ex.holdSeconds, ex.reps, ex.id, voiceOn, language]);

  const start = () => {
    setRepDone(0);
    setPhase("hold");
    setSecLeft(ex.holdSeconds);
    setRunning(true);
    say(ex.cueKn, ex.cueEn);
  };

  const reset = () => {
    setRunning(false);
    setRepDone(0);
    setSecLeft(0);
  };

  const next = () => {
    reset();
    setActiveIdx((i) => Math.min(exercises.length - 1, i + 1));
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-background to-secondary/20">
      <NavHeader
        title={language === "kn" ? "ಮುಖ ಸ್ನಾಯು ವ್ಯಾಯಾಮ" : "Oral-Motor Exercises"}
        showBack
        backTo="/patient"
      />
      <main className="flex-1 container mx-auto px-4 py-6 max-w-3xl space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-1"
        >
          <h2 className="text-2xl md:text-3xl font-extrabold font-heading">
            {language === "kn" ? "ಕನ್ನಡಿ ಮುಂದೆ ಅಭ್ಯಾಸ ಮಾಡಿ" : "Practice in front of a mirror"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {language === "kn"
              ? "ಪ್ರತಿ ಚಲನೆಯನ್ನು ನಿಧಾನವಾಗಿ ಮಾಡಿ ಮತ್ತು ಧ್ವನಿ ಸೂಚನೆಗಳನ್ನು ಅನುಸರಿಸಿ."
              : "Move slowly through each exercise and follow the spoken cues."}
          </p>
        </motion.div>

        <div className="flex justify-end">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setVoiceOn((enabled) => !enabled)}
            aria-label={voiceOn ? "Turn voice cues off" : "Turn voice cues on"}
          >
            {voiceOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </Button>
        </div>

        {/* Exercise picker */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {exercises.map((e, i) => (
            <button
              key={e.id}
              onClick={() => {
                reset();
                setActiveIdx(i);
              }}
              className={cn(
                "rounded-xl border-2 p-2 text-center transition-all",
                i === activeIdx
                  ? "border-primary bg-primary/10 shadow-md"
                  : "border-border bg-card hover:border-primary/40"
              )}
            >
              <div className="text-2xl">{e.emoji}</div>
              {completed.has(e.id) && (
                <CheckCircle2 className="h-3.5 w-3.5 text-success mx-auto mt-0.5" />
              )}
            </button>
          ))}
        </div>

        {/* Active exercise */}
        <Card className="border-2 border-primary/30 bg-gradient-to-br from-card to-primary/5">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-start gap-4">
              <div className="text-6xl">{ex.emoji}</div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold font-heading text-xl">
                  {language === "kn" ? ex.nameKn : ex.nameEn}
                </h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {language === "kn" ? ex.instructionKn : ex.instructionEn}
                </p>
                <div className="flex gap-2 mt-2">
                  <Badge variant="outline">
                    {ex.holdSeconds}s {language === "kn" ? "ಹಿಡಿಯಿರಿ" : "hold"}
                  </Badge>
                  <Badge variant="outline">
                    {ex.reps} {language === "kn" ? "ಬಾರಿ" : "reps"}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Phase display */}
            <div className="rounded-2xl bg-background border-2 p-6 text-center min-h-32 flex flex-col justify-center">
              <AnimatePresence mode="wait">
                {running ? (
                  <motion.div
                    key={phase + secLeft}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 1.2, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">
                      {phase === "hold"
                        ? language === "kn"
                          ? "ಹಿಡಿಯಿರಿ"
                          : "Hold"
                        : language === "kn"
                        ? "ವಿಶ್ರಾಂತಿ"
                        : "Rest"}
                    </p>
                    <p
                      className={cn(
                        "text-6xl font-extrabold font-heading",
                        phase === "hold" ? "text-primary" : "text-muted-foreground"
                      )}
                    >
                      {secLeft}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {language === "kn" ? "ಪುನರಾವರ್ತನೆ" : "Rep"} {repDone + 1} / {ex.reps}
                    </p>
                  </motion.div>
                ) : completed.has(ex.id) ? (
                  <motion.div
                    key="done"
                    initial={{ scale: 0.8 }}
                    animate={{ scale: 1 }}
                    className="text-success space-y-1"
                  >
                    <CheckCircle2 className="h-12 w-12 mx-auto" />
                    <p className="font-bold">
                      {language === "kn" ? "ಪೂರ್ಣಗೊಂಡಿದೆ! 🎉" : "Completed! 🎉"}
                    </p>
                  </motion.div>
                ) : (
                  <motion.p key="ready" className="text-muted-foreground">
                    {language === "kn" ? "ಪ್ರಾರಂಭಿಸಲು ಒತ್ತಿ" : "Press Start when ready"}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            <div className="flex gap-2">
              <Button
                size="lg"
                className="flex-1 gap-2"
                onClick={running ? () => setRunning(false) : start}
                variant={running ? "destructive" : "default"}
              >
                {running ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                {running
                  ? language === "kn"
                    ? "ವಿರಾಮ"
                    : "Pause"
                  : language === "kn"
                  ? "ಪ್ರಾರಂಭ"
                  : "Start"}
              </Button>
              <Button size="lg" variant="outline" onClick={reset} aria-label="Reset">
                <RotateCcw className="h-5 w-5" />
              </Button>
              {activeIdx < exercises.length - 1 && (
                <Button size="lg" variant="secondary" onClick={next}>
                  {language === "kn" ? "ಮುಂದೆ →" : "Next →"}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
