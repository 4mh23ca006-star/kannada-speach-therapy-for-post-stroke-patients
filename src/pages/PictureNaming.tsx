import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { NavHeader } from "@/components/NavHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Volume2, Play, Pause, Eye, EyeOff, Mic, Square, CheckCircle2, X, Trophy, Send, Loader2, RotateCcw, History } from "lucide-react";
import { pictureCards, cardCategories, type PictureCard } from "@/data/pictureCards";
import { speakKannada, warmupVoices } from "@/lib/speak";
import { logAttempt } from "@/lib/logAttempt";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface PracticeResult {
  spoken: string;
  expected: string;
  isCorrect: boolean;
  score: number;
  audioUrl?: string;
  timestamp: number;
}

// Web Speech API recognizer (browser-native)
function getRecognizer(): any {
  const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!SR) return null;
  const r = new SR();
  r.lang = "kn-IN";
  r.interimResults = false;
  r.continuous = false;
  r.maxAlternatives = 3;
  return r;
}

function similarity(a: string, b: string): number {
  a = a.trim().toLowerCase();
  b = b.trim().toLowerCase();
  if (!a || !b) return 0;
  if (a === b) return 100;
  // Simple Levenshtein ratio
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
  return Math.round(Math.max(0, (1 - dp[m][n] / Math.max(m, n)) * 100));
}

export default function PictureNaming() {
  const { language } = useLanguage();
  const { user } = useAuth();
  const [activeCat, setActiveCat] = useState<PictureCard["category"]>("needs");
  const [scanning, setScanning] = useState(false);
  const [scanIndex, setScanIndex] = useState(0);
  const [scanSpeed, setScanSpeed] = useState(2.2);
  const [selected, setSelected] = useState<PictureCard | null>(null);
  const intervalRef = useRef<number | null>(null);

  // Practice (speech) state
  const [recognizing, setRecognizing] = useState(false);
  const [practiceResult, setPracticeResult] = useState<PracticeResult | null>(null);
  const recognizerRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const [sendingAssessment, setSendingAssessment] = useState(false);
  const [attemptHistory, setAttemptHistory] = useState<Record<string, PracticeResult[]>>({});

  // Track practice completion across categories
  const [practicedCats, setPracticedCats] = useState<Set<string>>(new Set());
  const [showCompletion, setShowCompletion] = useState(false);

  const cards = useMemo(
    () => pictureCards.filter((c) => c.category === activeCat),
    [activeCat]
  );

  useEffect(() => warmupVoices(), []);

  useEffect(() => {
    if (!scanning) {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      return;
    }
    const current = cards[scanIndex];
    if (current) speakKannada(current.kannada);
    intervalRef.current = window.setInterval(() => {
      setScanIndex((i) => {
        const next = (i + 1) % cards.length;
        const card = cards[next];
        if (card) speakKannada(card.kannada);
        return next;
      });
    }, scanSpeed * 1000);
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanning, scanSpeed, cards.length]);

  useEffect(() => {
    setScanIndex(0);
    setSelected(null);
    setPracticeResult(null);
  }, [activeCat]);

  useEffect(() => {
    if (!scanning) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        const card = cards[scanIndex];
        if (card) handleSelect(card);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanning, scanIndex, cards]);

  const handleSelect = (card: PictureCard) => {
    setSelected(card);
    setPracticeResult(null);
    speakKannada(card.kannada);
    if (user) {
      logAttempt({
        patientId: user.id,
        category: "picture_naming",
        exerciseId: card.id,
        exerciseText: `${card.emoji} ${card.kannada}`,
        accuracyScore: 100,
        isCorrect: true,
      });
    }
  };

  const startPractice = async () => {
    if (!selected) return;
    if (recognizing) {
      recognizerRef.current?.stop();
      mediaRecorderRef.current?.stop();
      return;
    }
    const rec = getRecognizer();
    if (!rec) {
      toast.error(language === "kn" ? "ನಿಮ್ಮ ಬ್ರೌಸರ್ ಮಾತು ಗುರುತಿಸುವಿಕೆಯನ್ನು ಬೆಂಬಲಿಸುವುದಿಲ್ಲ" : "Your browser does not support speech recognition");
      return;
    }

    // Start parallel audio capture for playback
    let audioBlobUrl: string | undefined;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      const mr = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        audioBlobUrl = URL.createObjectURL(blob);
        // Patch the most recent result with audio URL
        setPracticeResult((prev) => (prev ? { ...prev, audioUrl: audioBlobUrl } : prev));
        setAttemptHistory((prev) => {
          const list = prev[selected.id] ?? [];
          if (list.length === 0) return prev;
          const updated = [...list];
          updated[0] = { ...updated[0], audioUrl: audioBlobUrl };
          return { ...prev, [selected.id]: updated };
        });
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = mr;
      mr.start();
    } catch {
      // Mic blocked — recognition still works for transcription, just no playback
    }

    recognizerRef.current = rec;
    setRecognizing(true);
    setPracticeResult(null);

    rec.onresult = (e: any) => {
      const spoken = e.results[0][0].transcript || "";
      const score = similarity(spoken, selected.kannada);
      const isCorrect = score >= 60;
      const result: PracticeResult = {
        spoken,
        expected: selected.kannada,
        isCorrect,
        score,
        timestamp: Date.now(),
      };
      setPracticeResult(result);
      setAttemptHistory((prev) => {
        const list = prev[selected.id] ?? [];
        return { ...prev, [selected.id]: [result, ...list].slice(0, 3) };
      });
      if (user) {
        logAttempt({
          patientId: user.id,
          category: "picture_naming",
          exerciseId: `${selected.id}-practice`,
          exerciseText: `${selected.emoji} ${selected.kannada}`,
          accuracyScore: score,
          isCorrect,
          spokenText: spoken,
        });
      }
      setPracticedCats((prev) => {
        const next = new Set(prev);
        next.add(activeCat);
        if (next.size >= Math.min(4, cardCategories.length) && !showCompletion) {
          setShowCompletion(true);
        }
        return next;
      });
    };
    rec.onerror = () => {
      setRecognizing(false);
      mediaRecorderRef.current?.stop();
      toast.error(language === "kn" ? "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ" : "Could not hear you, try again");
    };
    rec.onend = () => {
      setRecognizing(false);
      // Stop the recorder shortly after to capture the spoken audio fully
      setTimeout(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
          mediaRecorderRef.current.stop();
        }
      }, 250);
    };
    rec.start();
  };

  const playAttemptAudio = (url?: string) => {
    if (!url) return;
    const audio = new Audio(url);
    audio.play().catch(() => toast.error("Could not play recording"));
  };


  const sendToTherapist = async () => {
    if (!user || !selected || !practiceResult) return;
    setSendingAssessment(true);
    const { error } = await supabase.from("intake_assessments").insert({
      patient_id: user.id,
      assessment_type: "picture_naming",
      score: practiceResult.score,
      severity: practiceResult.score >= 80 ? "mild" : practiceResult.score >= 50 ? "moderate" : "severe",
      responses: {
        card_id: selected.id,
        emoji: selected.emoji,
        expected: selected.kannada,
        spoken: practiceResult.spoken,
        category: activeCat,
      } as any,
    });
    setSendingAssessment(false);
    if (error) toast.error(error.message);
    else toast.success(language === "kn" ? "ಚಿಕಿತ್ಸಕರಿಗೆ ಕಳುಹಿಸಲಾಗಿದೆ" : "Sent to your therapist for assessment");
  };

  const toggleScan = () => {
    setScanning((s) => !s);
    setScanIndex(0);
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-background via-background to-secondary/20">
      <NavHeader title={language === "kn" ? "ಚಿತ್ರ ಸಂವಹನ" : "Picture Naming"} showBack backTo="/patient" />
      <main className="flex-1 container mx-auto px-4 py-6 max-w-4xl space-y-6">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="text-center space-y-2">
          <h2 className="text-2xl md:text-3xl font-extrabold font-heading">
            {language === "kn" ? "ಚಿತ್ರ ನೋಡಿ, ಕೇಳಿ, ಮಾತನಾಡಿ" : "Look, Listen & Speak"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {language === "kn"
              ? "ಚಿತ್ರವನ್ನು ಮುಟ್ಟಿ → ಪದ ಕೇಳಿ → ಮೈಕ್ ಒತ್ತಿ ನೀವೇ ಮಾತನಾಡಿ"
              : "Tap a picture → hear the word → press the mic to practice it yourself"}
          </p>
        </motion.div>

        {/* Category tabs */}
        <div className="flex flex-wrap gap-2 justify-center">
          {cardCategories.map((c) => (
            <Button
              key={c.key}
              variant={activeCat === c.key ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveCat(c.key)}
              className="rounded-full"
            >
              <span className="mr-1.5">{c.emoji}</span>
              {language === "kn" ? c.kn : c.en}
              {practicedCats.has(c.key) && <CheckCircle2 className="h-3.5 w-3.5 ml-1.5 text-success" />}
            </Button>
          ))}
        </div>

        {/* Scan controls */}
        <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-accent/5">
          <CardContent className="p-4 flex flex-col sm:flex-row items-center gap-4">
            <Button size="lg" variant={scanning ? "destructive" : "default"} onClick={toggleScan} className="gap-2 min-w-44">
              {scanning ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
              {scanning ? (language === "kn" ? "ಸ್ಕ್ಯಾನ್ ನಿಲ್ಲಿಸಿ" : "Stop Auto-Scan") : language === "kn" ? "ಸ್ವಯಂ-ಸ್ಕ್ಯಾನ್" : "Start Auto-Scan"}
            </Button>
            <div className="flex-1 w-full space-y-1">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  {scanning ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  {language === "kn" ? "ಸ್ಕ್ಯಾನ್ ವೇಗ" : "Scan speed"}
                </span>
                <span className="font-mono">{scanSpeed.toFixed(1)}s</span>
              </div>
              <Slider value={[scanSpeed]} min={1} max={5} step={0.2} onValueChange={(v) => setScanSpeed(v[0])} />
            </div>
          </CardContent>
        </Card>

        {/* Picture grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
          {cards.map((card, i) => {
            const isHighlighted = scanning && scanIndex === i;
            const isSelected = selected?.id === card.id;
            return (
              <motion.button
                key={card.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: isHighlighted ? 1.05 : 1 }}
                transition={{ delay: i * 0.03 }}
                onClick={() => handleSelect(card)}
                className={cn(
                  "rounded-2xl border-2 p-4 text-center bg-card transition-all shadow-sm hover:shadow-lg active:scale-95",
                  "focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/40",
                  isHighlighted && "border-primary ring-4 ring-primary/40 shadow-xl shadow-primary/20",
                  isSelected && !isHighlighted && "border-success bg-success/10",
                  !isHighlighted && !isSelected && "border-border hover:border-primary/40"
                )}
              >
                <div className="text-5xl sm:text-6xl mb-2 select-none">{card.emoji}</div>
                <p className="font-bold text-base sm:text-lg leading-tight">{card.kannada}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">{card.transliteration}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground/80">{card.english}</p>
              </motion.button>
            );
          })}
        </div>

        {/* Practice panel — appears when a card is selected */}
        <AnimatePresence>
          {selected && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
            >
              <Card className="border-2 border-primary shadow-xl bg-gradient-to-br from-card to-primary/5">
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="text-6xl">{selected.emoji}</div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-2xl truncate">{selected.kannada}</p>
                      <p className="text-xs text-muted-foreground">{selected.transliteration} — {selected.english}</p>
                    </div>
                    <Button size="icon" variant="outline" onClick={() => speakKannada(selected.kannada)} aria-label="Hear word">
                      <Volume2 className="h-5 w-5" />
                    </Button>
                  </div>

                  {/* Practice on same image */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Button
                      size="lg"
                      variant={recognizing ? "destructive" : "default"}
                      onClick={startPractice}
                      className="flex-1 gap-2"
                    >
                      {recognizing ? <Square className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                      {recognizing
                        ? language === "kn" ? "ನಿಲ್ಲಿಸಿ" : "Stop"
                        : language === "kn" ? "ನೀವೇ ಮಾತನಾಡಿ" : "Practice — Speak Now"}
                    </Button>
                    <Button variant="ghost" size="lg" onClick={() => { setSelected(null); setPracticeResult(null); }} className="gap-2">
                      <X className="h-4 w-4" /> {language === "kn" ? "ಮುಚ್ಚಿ" : "Close"}
                    </Button>
                  </div>

                  {/* Practice result */}
                  <AnimatePresence>
                    {practiceResult && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className={cn(
                          "rounded-xl border-2 p-4 space-y-2",
                          practiceResult.isCorrect ? "border-success bg-success/10" : "border-warning bg-warning/10"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold flex items-center gap-2">
                            {practiceResult.isCorrect ? <CheckCircle2 className="h-5 w-5 text-success" /> : <Mic className="h-5 w-5 text-warning" />}
                            {practiceResult.isCorrect
                              ? language === "kn" ? "ಚೆನ್ನಾಗಿದೆ!" : "Great!"
                              : language === "kn" ? "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ" : "Try again"}
                          </span>
                          <span className="font-mono font-bold text-lg">{practiceResult.score}%</span>
                        </div>
                        <p className="text-sm">
                          <span className="text-muted-foreground">{language === "kn" ? "ನೀವು ಹೇಳಿದ್ದು:" : "You said:"} </span>
                          <span className="font-semibold">{practiceResult.spoken || "—"}</span>
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="default"
                            onClick={startPractice}
                            disabled={recognizing}
                            className="gap-2 flex-1 min-w-[120px]"
                          >
                            <RotateCcw className="h-4 w-4" />
                            {language === "kn" ? "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ" : "Retry"}
                          </Button>
                          {practiceResult.audioUrl && (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => playAttemptAudio(practiceResult.audioUrl)}
                              className="gap-2"
                            >
                              <Play className="h-4 w-4" />
                              {language === "kn" ? "ಕೇಳಿ" : "Play back"}
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={sendToTherapist}
                            disabled={sendingAssessment}
                            className="gap-2 flex-1 min-w-[140px]"
                          >
                            {sendingAssessment ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                            {language === "kn" ? "ಚಿಕಿತ್ಸಕರಿಗೆ" : "Send to therapist"}
                          </Button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Last attempts (per card) */}
                  {selected && (attemptHistory[selected.id]?.length ?? 0) > 0 && (
                    <div className="rounded-xl border-2 bg-muted/30 p-3 space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                        <History className="h-3.5 w-3.5" />
                        {language === "kn" ? "ಇತ್ತೀಚಿನ ಪ್ರಯತ್ನಗಳು" : "Last attempts"}
                      </h4>
                      <div className="space-y-1.5">
                        {attemptHistory[selected.id].map((a, idx) => (
                          <div
                            key={a.timestamp}
                            className="flex items-center justify-between gap-2 text-xs bg-background rounded-lg px-2.5 py-1.5 border"
                          >
                            <span className="font-mono text-muted-foreground">#{attemptHistory[selected.id].length - idx}</span>
                            <span className="flex-1 truncate font-medium">{a.spoken || "—"}</span>
                            <span className={cn(
                              "font-mono font-bold tabular-nums",
                              a.score >= 80 ? "text-success" : a.score >= 50 ? "text-warning" : "text-destructive"
                            )}>{a.score}%</span>
                            {a.audioUrl && (
                              <button
                                onClick={() => playAttemptAudio(a.audioUrl)}
                                className="p-1 rounded hover:bg-accent/30"
                                aria-label="Play"
                              >
                                <Play className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Completion celebration */}
        <AnimatePresence>
          {showCompletion && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
            >
              <Card className="border-2 border-success bg-gradient-to-br from-success/10 via-card to-primary/10 shadow-xl">
                <CardContent className="p-6 text-center space-y-3">
                  <Trophy className="h-12 w-12 mx-auto text-warning" />
                  <h3 className="text-2xl font-extrabold font-heading">
                    {language === "kn" ? "🎉 ಅಭಿನಂದನೆಗಳು!" : "🎉 Amazing Progress!"}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {language === "kn"
                      ? "ನೀವು ಎಲ್ಲಾ ವರ್ಗಗಳ ಅಭ್ಯಾಸವನ್ನು ಪೂರ್ಣಗೊಳಿಸಿದ್ದೀರಿ. ಮುಂದಿನ ಸಾಧನಗಳಿಗೆ ಮುಂದುವರಿಯಿರಿ:"
                      : "You've practiced across all picture categories. Keep going with these next steps:"}
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <Button variant="outline" onClick={() => (window.location.href = "/oral-motor")} className="border-2">
                      😀 {language === "kn" ? "ಮುಖ ವ್ಯಾಯಾಮ" : "Oral-Motor"}
                    </Button>
                    <Button variant="outline" onClick={() => (window.location.href = "/breathing")} className="border-2">
                      🌬️ {language === "kn" ? "ಉಸಿರಾಟ" : "Breathing"}
                    </Button>
                    <Button variant="outline" onClick={() => (window.location.href = "/matching")} className="border-2">
                      🧩 {language === "kn" ? "ಜೋಡಿ ಆಟ" : "Matching Game"}
                    </Button>
                    <Button variant="outline" onClick={() => (window.location.href = "/progress")} className="border-2">
                      📈 {language === "kn" ? "ನನ್ನ ಪ್ರಗತಿ" : "My Progress"}
                    </Button>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setShowCompletion(false)}>
                    {language === "kn" ? "ಮುಚ್ಚಿ" : "Dismiss"}
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
