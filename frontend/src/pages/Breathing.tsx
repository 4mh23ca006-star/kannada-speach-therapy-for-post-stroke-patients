import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { NavHeader } from "@/components/NavHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Wind, Play, Pause, RotateCcw, Volume2, VolumeX, Heart, Target, Sparkles } from "lucide-react";
import { logAttempt } from "@/lib/logAttempt";
import { speakKannada, speakEnglish } from "@/lib/speak";
import { cn } from "@/lib/utils";

type Phase = "inhale" | "hold" | "exhale";

const PATTERN: { phase: Phase; seconds: number; en: string; kn: string }[] = [
  { phase: "inhale", seconds: 4, en: "Breathe in", kn: "ಉಸಿರೆಳೆಯಿರಿ" },
  { phase: "hold", seconds: 4, en: "Hold", kn: "ಹಿಡಿಯಿರಿ" },
  { phase: "exhale", seconds: 6, en: "Breathe out", kn: "ಉಸಿರು ಬಿಡಿ" },
];

const DAILY_GOAL = 8; // cycles per day

// Soft beep using Web Audio API for phase transitions
function playTone(freq: number, durationMs = 220) {
  try {
    const Ctx = (window.AudioContext || (window as any).webkitAudioContext) as typeof AudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.type = "sine";
    gain.gain.value = 0.0001;
    gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000 + 0.05);
    setTimeout(() => ctx.close(), durationMs + 200);
  } catch {
    /* noop */
  }
}

export default function Breathing() {
  const { language } = useLanguage();
  const { user } = useAuth();
  const [running, setRunning] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [secLeft, setSecLeft] = useState(PATTERN[0].seconds);
  const [cyclesDone, setCyclesDone] = useState(0);
  const [voiceOn, setVoiceOn] = useState(true);
  const [calmness, setCalmness] = useState(20); // 0-100, grows as user breathes
  const tickRef = useRef<number | null>(null);
  const lastSpokenStep = useRef<number>(-1);

  const step = PATTERN[stepIdx];

  // Speak prompt + play tone whenever the step changes
  useEffect(() => {
    if (!running) return;
    if (lastSpokenStep.current === stepIdx) return;
    lastSpokenStep.current = stepIdx;
    const prompt = language === "kn" ? step.kn : step.en;
    if (voiceOn) {
      if (language === "kn") speakKannada(prompt);
      else speakEnglish(prompt);
    }
    // Pleasant tones per phase
    const tone = step.phase === "inhale" ? 523 : step.phase === "hold" ? 659 : 392;
    playTone(tone);
  }, [stepIdx, running, voiceOn, language]);

  useEffect(() => {
    if (!running) {
      if (tickRef.current) window.clearInterval(tickRef.current);
      return;
    }
    tickRef.current = window.setInterval(() => {
      setSecLeft((s) => {
        if (s > 1) return s - 1;
        setStepIdx((i) => {
          const next = (i + 1) % PATTERN.length;
          if (next === 0) {
            setCyclesDone((c) => {
              const nc = c + 1;
              setCalmness((k) => Math.min(100, k + 10));
              if (user) {
                logAttempt({
                  patientId: user.id,
                  category: "breathing",
                  exerciseId: "breathing-446",
                  exerciseText: `4-4-6 cycle #${nc}`,
                  accuracyScore: null,
                  isCorrect: null,
                });
              }
              return nc;
            });
          }
          return next;
        });
        return PATTERN[(stepIdx + 1) % PATTERN.length].seconds;
      });
    }, 1000);
    return () => {
      if (tickRef.current) window.clearInterval(tickRef.current);
    };
  }, [running, stepIdx]);

  const reset = () => {
    setRunning(false);
    setStepIdx(0);
    setSecLeft(PATTERN[0].seconds);
    setCyclesDone(0);
    setCalmness(20);
    lastSpokenStep.current = -1;
  };

  const scale =
    step.phase === "inhale" ? 1.4 : step.phase === "hold" ? 1.4 : 0.8;

  const phaseColor =
    step.phase === "inhale"
      ? "from-primary/40 to-primary/10"
      : step.phase === "hold"
      ? "from-warning/40 to-warning/10"
      : "from-success/40 to-success/10";

  const goalProgress = Math.min(100, Math.round((cyclesDone / DAILY_GOAL) * 100));

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-background to-secondary/20">
      <NavHeader
        title={language === "kn" ? "ಉಸಿರಾಟ ವ್ಯಾಯಾಮ" : "Breathing Practice"}
        showBack
        backTo="/patient"
      />
      <main className="flex-1 container mx-auto px-4 py-6 max-w-2xl space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-1"
        >
          <h2 className="text-2xl md:text-3xl font-extrabold font-heading">
            {language === "kn" ? "ಮಾತನಾಡುವ ಮುಂಚೆ ಉಸಿರಾಡಿ" : "Breathe before you speak"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {language === "kn"
              ? "4-4-6 ಮಾದರಿ · ಧ್ವನಿ ಸೂಚನೆ · ಶಾಂತಿ ಮೀಟರ್"
              : "4-4-6 pattern · voice cues · calmness meter"}
          </p>
        </motion.div>

        {/* Daily goal + calmness */}
        <div className="grid grid-cols-2 gap-3">
          <Card className="border-2 bg-gradient-to-br from-primary/10 to-transparent">
            <CardContent className="p-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Target className="h-3.5 w-3.5 text-primary" />
                  {language === "kn" ? "ದೈನಂದಿನ ಗುರಿ" : "Daily goal"}
                </span>
                <Badge variant="secondary" className="text-[10px]">
                  {cyclesDone}/{DAILY_GOAL}
                </Badge>
              </div>
              <div className="h-2 rounded-full bg-secondary overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-primary to-accent"
                  animate={{ width: `${goalProgress}%` }}
                />
              </div>
            </CardContent>
          </Card>
          <Card className="border-2 bg-gradient-to-br from-success/10 to-transparent">
            <CardContent className="p-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Heart className="h-3.5 w-3.5 text-success" />
                  {language === "kn" ? "ಶಾಂತಿ" : "Calmness"}
                </span>
                <span className="text-[10px] font-bold text-success">{calmness}%</span>
              </div>
              <div className="h-2 rounded-full bg-secondary overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-success to-primary"
                  animate={{ width: `${calmness}%` }}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Visualizer */}
        <Card className="border-2 overflow-hidden">
          <CardContent className="p-8 flex flex-col items-center gap-6">
            <div className="relative h-72 w-72 flex items-center justify-center">
              {/* Animated outer ring (progress within phase) */}
              <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="46" fill="none" stroke="hsl(var(--border))" strokeWidth="2" />
                <motion.circle
                  cx="50"
                  cy="50"
                  r="46"
                  fill="none"
                  stroke="hsl(var(--primary))"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 46}
                  animate={{
                    strokeDashoffset:
                      2 * Math.PI * 46 * (1 - (step.seconds - secLeft + 1) / step.seconds),
                  }}
                  transition={{ duration: 1, ease: "linear" }}
                />
              </svg>
              <motion.div
                animate={{ scale: running ? scale : 1 }}
                transition={{ duration: secLeft, ease: "easeInOut" }}
                className={cn(
                  "absolute inset-4 rounded-full bg-gradient-to-br blur-2xl opacity-70",
                  phaseColor
                )}
              />
              <motion.div
                animate={{ scale: running ? scale : 1 }}
                transition={{ duration: secLeft, ease: "easeInOut" }}
                className={cn(
                  "relative h-44 w-44 rounded-full bg-gradient-to-br shadow-2xl flex items-center justify-center",
                  phaseColor
                )}
              >
                <div className="text-center">
                  <Wind className="h-7 w-7 mx-auto text-foreground/70 mb-1" />
                  <p className="text-5xl font-extrabold font-heading">{secLeft}</p>
                </div>
              </motion.div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={step.phase}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="text-center"
              >
                <p className="text-xs uppercase tracking-widest text-muted-foreground">
                  {language === "kn" ? "ಹಂತ" : "Phase"}
                </p>
                <p className="text-2xl font-bold font-heading">
                  {language === "kn" ? step.kn : step.en}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="flex gap-2 w-full max-w-xs">
              <Button
                size="lg"
                className="flex-1 gap-2"
                variant={running ? "destructive" : "default"}
                onClick={() => {
                  setRunning((r) => !r);
                  lastSpokenStep.current = -1;
                }}
              >
                {running ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                {running
                  ? language === "kn" ? "ವಿರಾಮ" : "Pause"
                  : language === "kn" ? "ಪ್ರಾರಂಭ" : "Start"}
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => setVoiceOn((v) => !v)}
                aria-label="Toggle voice"
                title={voiceOn ? "Mute voice" : "Unmute voice"}
              >
                {voiceOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
              </Button>
              <Button size="lg" variant="outline" onClick={reset} aria-label="Reset">
                <RotateCcw className="h-5 w-5" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Tip card — rotates with cycles */}
        <Card className="border-2 bg-gradient-to-br from-accent/10 to-transparent">
          <CardContent className="p-4 flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-accent shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold">
                {language === "kn" ? "ಸಲಹೆ" : "Tip"}
              </p>
              <p className="text-muted-foreground">
                {language === "kn"
                  ? "ಭುಜಗಳನ್ನು ಸಡಿಲಗೊಳಿಸಿ. ಮೂಗಿನಿಂದ ಉಸಿರೆಳೆಯಿರಿ, ಬಾಯಿಯಿಂದ ನಿಧಾನವಾಗಿ ಬಿಡಿ — ಇದರಿಂದ ಮಾತು ಸ್ಪಷ್ಟವಾಗುತ್ತದೆ."
                  : "Relax your shoulders. Inhale through the nose, exhale slowly through pursed lips — this lengthens speech and reduces strain."}
              </p>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
