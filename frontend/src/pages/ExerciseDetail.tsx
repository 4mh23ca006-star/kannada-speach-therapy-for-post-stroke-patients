import React, { useState, useRef, useCallback, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { NavHeader } from "@/components/NavHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Mic, Square, Loader2, RotateCcw, ArrowRight, Trophy, AlertCircle, CheckCircle2, Volume2 } from "lucide-react";
import { getExerciseById, getExercisesByCategory } from "@/data/exercises";
import { getLetterWords } from "@/data/letterWords";
import { speakKannada } from "@/lib/speak";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { SessionTimer } from "@/components/SessionTimer";
import { LetterWordPractice } from "@/components/LetterWordPractice";
import type { LetterWord } from "@/data/letterWords";
import { predictVowelPronunciation } from "@/lib/vowelPredictor";

type WordStatus = "correct" | "missing" | "extra" | "mispronounced";
interface WordDiffEntry { word: string; status: WordStatus }
interface GrammarIssue { message: string; offendingText?: string; suggestion?: string }

interface FeedbackResult {
  spokenText: string;
  accuracyScore: number;
  isCorrect: boolean;
  feedback: string;
  tips: string[];
  wordDiff?: WordDiffEntry[];
  grammarScore?: number | null;
  grammarIssues?: GrammarIssue[];
  compositeScore?: number;
  band?: string;
}

const WORD_TINT: Record<WordStatus, string> = {
  correct: "bg-success/15 text-success border-success/30",
  missing: "bg-muted text-muted-foreground border-border line-through opacity-70",
  extra: "bg-warning/15 text-warning border-warning/40 italic",
  mispronounced: "bg-destructive/10 text-destructive border-destructive/30",
};

const BAND_TINT: Record<string, string> = {
  "Excellent": "bg-success/15 text-success border-success/40",
  "Proficient": "bg-primary/15 text-primary border-primary/40",
  "Developing": "bg-accent/15 text-accent-foreground border-accent/40",
  "Emerging": "bg-warning/15 text-warning border-warning/40",
  "Needs Practice": "bg-destructive/10 text-destructive border-destructive/30",
};

// Convert Blob to base64 (no data URL prefix)
async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      resolve(dataUrl.split(",")[1] ?? "");
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

import {
  createKannadaSpeechSession,
  evaluateKannadaSpeech,
} from "@/lib/kannadaSpeechRecognition";

export default function ExerciseDetail() {
  const { id } = useParams<{ id: string }>();
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();

  const exercise = getExerciseById(id || "");
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<FeedbackResult | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const speechSessionRef = useRef<ReturnType<typeof createKannadaSpeechSession> | null>(null);
  const [practiceWord, setPracticeWord] = useState<LetterWord | null>(null);
  const [practiceOpen, setPracticeOpen] = useState(false);

  // Create a therapy session when the exercise loads
  useEffect(() => {
    if (!user || !exercise || sessionId) return;
    (async () => {
      const { data, error } = await supabase
        .from("therapy_sessions")
        .insert({ patient_id: user.id, status: "active" })
        .select("id")
        .single();
      if (error) {
        console.error("Could not create a therapy session for progress tracking", error);
        toast.error("Could not start saving your practice progress. Please try again.");
        return;
      }
      if (data) setSessionId(data.id);
    })();
  }, [user, exercise, sessionId]);

  const evaluate = useCallback(async (audioBlob: Blob, recognizedTranscript: string = "") => {
    if (!exercise) return;
    setIsAnalyzing(true);
    try {
      let r: FeedbackResult;
      const isKn = language === "kn";

      if (exercise.category === "vowels") {
        // Use trained ML Vowel Predictor / Python Service directly with VAD
        const vRes = await predictVowelPronunciation(audioBlob, exercise.kannadaText);
        r = {
          spokenText: vRes.predictedVowel || (isKn ? "(ಧ್ವನಿ ಇಲ್ಲ)" : "(No speech)"),
          accuracyScore: vRes.accuracyScore,
          isCorrect: vRes.isCorrect,
          feedback: isKn ? vRes.feedback.kn : vRes.feedback.en,
          tips: isKn ? vRes.tips.kn : vRes.tips.en,
          wordDiff: [{ word: exercise.kannadaText, status: vRes.isCorrect ? "correct" : "mispronounced" }],
          compositeScore: vRes.accuracyScore,
          band: vRes.accuracyScore >= 90 ? "Excellent" : vRes.accuracyScore >= 75 ? "Proficient" : vRes.accuracyScore >= 60 ? "Developing" : "Emerging",
        };
      } else {
        // For words, consonants, sentences: evaluate actual recognized speech transcript
        const evalRes = evaluateKannadaSpeech(recognizedTranscript, exercise.kannadaText, exercise.category);
        r = {
          spokenText: evalRes.spokenText || (isKn ? "(ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ)" : "(No speech detected)"),
          accuracyScore: evalRes.accuracyScore,
          isCorrect: evalRes.isCorrect,
          feedback: isKn ? evalRes.feedback.kn : evalRes.feedback.en,
          tips: isKn ? evalRes.tips.kn : evalRes.tips.en,
          wordDiff: evalRes.wordDiff,
          compositeScore: evalRes.accuracyScore,
          band: evalRes.accuracyScore >= 90 ? "Excellent" : evalRes.accuracyScore >= 75 ? "Proficient" : evalRes.accuracyScore >= 60 ? "Developing" : "Emerging",
        };
      }

      setResult(r);

      // Save attempt only if we have a session
      if (sessionId && user) {
        const { error: saveError } = await supabase.from("speech_attempts").insert({
          session_id: sessionId,
          patient_id: user.id,
          exercise_id: exercise.id,
          exercise_text: exercise.kannadaText,
          category: exercise.category,
          spoken_text: r.spokenText,
          accuracy_score: r.accuracyScore,
          is_correct: r.isCorrect,
          feedback_text: r.feedback,
          tips: r.tips,
          word_diff: (r.wordDiff ?? null) as never,
          grammar_issues: (r.grammarIssues ?? null) as never,
          composite_score: r.compositeScore ?? null,
          band: r.band ?? null,
        });
        if (saveError) {
          console.error("Could not save practice attempt for progress tracking", saveError);
          toast.error("This practice attempt could not be saved to Progress.");
        }
      }
    } catch (e) {
      console.error("Evaluation error:", e);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  }, [exercise, sessionId, user, language]);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,  // Browser noise cancellation
          noiseSuppression: true,  // Browser noise suppression
          autoGainControl: true,
          channelCount: 1,
        },
      });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];
      const recordingStart = Date.now();

      // Start Kannada speech recognition session
      const speechSession = createKannadaSpeechSession();
      speechSessionRef.current = speechSession;
      speechSession.start();

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());

        // Reject recordings shorter than 600ms (accidental taps / noise bursts)
        const duration = Date.now() - recordingStart;
        if (duration < 600) {
          toast.warning("Recording too short — please hold the button and speak clearly.");
          return;
        }

        const audioBlob = new Blob(chunksRef.current, { type: "audio/webm" });
        const transcript = speechSessionRef.current ? await speechSessionRef.current.stop() : "";
        await evaluate(audioBlob, transcript);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setResult(null);
    } catch (err) {
      console.error("Microphone access denied:", err);
      toast.error("Microphone access is required to record your voice.");
    }
  }, [evaluate]);

  const stopRecording = useCallback(() => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  }, []);

  if (!exercise) return null;

  const categoryExercises = getExercisesByCategory(exercise.category);
  const currentIndex = categoryExercises.findIndex((e) => e.id === exercise.id);
  const nextExercise = categoryExercises[currentIndex + 1];
  const isLastInCategory = !nextExercise;
  const categoryOrder: Array<typeof exercise.category> = ["vowels", "consonants", "words", "sentences"];
  const catIdx = categoryOrder.indexOf(exercise.category);
  const nextCategory = categoryOrder[catIdx + 1];
  const allMastered = isLastInCategory && !nextCategory;
  const showCompletion = result?.isCorrect && result.accuracyScore >= 70 && isLastInCategory;

  const scoreClass = result
    ? result.accuracyScore >= 80 ? "score-green" : result.accuracyScore >= 50 ? "score-amber" : "score-red"
    : "";

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-background to-secondary/20">
      <NavHeader
        title={t(`cat.${exercise.category}`)}
        showBack
        backTo={`/exercises/${exercise.category}`}
      />
      <main className="flex-1 container mx-auto px-4 py-8 max-w-lg">
        <div className="flex justify-end mb-3">
          <SessionTimer />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6 text-center"
        >
          {/* Kannada character display */}
          <Card className="border-2 border-primary/10 bg-gradient-to-br from-card to-primary/5 shadow-soft">
            <CardContent className="py-10">
              <p className="kannada-text">{exercise.kannadaText}</p>
              <p className="text-muted-foreground mt-3 text-base">
                <span className="font-semibold text-foreground">{exercise.transliteration}</span>
                {" — "}
                {exercise.englishMeaning}
              </p>
            </CardContent>
          </Card>

          {/* Words starting with this letter (vowels & consonants only) */}
          {(exercise.category === "vowels" || exercise.category === "consonants") &&
            getLetterWords(exercise.kannadaText).length > 0 && (
              <Card className="border-2 bg-gradient-to-br from-accent/5 to-card text-left">
                <CardContent className="p-5 space-y-3">
                  <h3 className="font-extrabold font-heading text-base flex items-center gap-2">
                    <Volume2 className="h-4 w-4 text-accent" />
                    {language === "kn"
                      ? `"${exercise.kannadaText}" ${t("exercise.wordsStartingWith")}`
                      : `${t("exercise.wordsStartingWith")} "${exercise.kannadaText}"`}
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {getLetterWords(exercise.kannadaText).map((w) => (
                      <button
                        key={w.kannada}
                        onClick={() => {
                          setPracticeWord(w);
                          setPracticeOpen(true);
                        }}
                        className="flex flex-col items-center text-center gap-1 rounded-xl border-2 border-border hover:border-accent/50 bg-background/70 hover:bg-accent/10 p-3 transition active:scale-95"
                      >
                        <span className="text-3xl">{w.emoji}</span>
                        <span className="font-bold text-sm leading-tight">{w.kannada}</span>
                        <span className="text-[10px] text-muted-foreground leading-tight">
                          {w.transliteration}
                        </span>
                        <span className="text-[10px] text-muted-foreground/70 leading-tight">
                          {w.english}
                        </span>
                        <span className="mt-1 text-[9px] uppercase tracking-wider text-primary font-bold">
                          {language === "kn" ? "ಅಭ್ಯಾಸ" : "Practice"}
                        </span>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

          {/* Recording button */}
          {!result && !isAnalyzing && (
            <div>
              {isRecording ? (
                <Button
                  size="lg"
                  variant="destructive"
                  className="gap-2 px-10 py-7 rounded-full text-lg animate-pulse-record shadow-lg"
                  onClick={stopRecording}
                >
                  <Square className="h-6 w-6" />
                  {t("exercise.stop")}
                </Button>
              ) : (
                <Button
                  size="lg"
                  className="gap-2 px-10 py-7 rounded-full text-lg shadow-lg bg-gradient-to-r from-primary to-primary/80 hover:opacity-90"
                  onClick={startRecording}
                >
                  <Mic className="h-6 w-6" />
                  {t("exercise.speak")}
                </Button>
              )}
              {isRecording && (
                <p className="text-sm text-destructive mt-3 animate-pulse font-medium">
                  {t("exercise.recording")}
                </p>
              )}
            </div>
          )}

          {/* Analyzing state */}
          {isAnalyzing && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center gap-3 py-8"
            >
              <Loader2 className="h-10 w-10 text-primary animate-spin" />
              <p className="text-muted-foreground">{t("exercise.analyzing")}</p>
            </motion.div>
          )}

          {/* Results */}
          <AnimatePresence>
            {result && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-5"
              >
                {/* Status banner — celebrates only when truly correct */}
                {result.isCorrect && result.accuracyScore >= 70 ? (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 200 }}
                    className="bg-success/10 border-2 border-success/30 rounded-xl p-4 flex items-center justify-center gap-2"
                  >
                    <Trophy className="h-6 w-6 text-success" />
                    <span className="font-bold text-success text-lg">{t("exercise.great")}</span>
                  </motion.div>
                ) : (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 200 }}
                    className="bg-warning/10 border-2 border-warning/30 rounded-xl p-4 flex items-center justify-center gap-2"
                  >
                    <AlertCircle className="h-5 w-5 text-warning" />
                    <span className="font-semibold text-warning">{t("exercise.tryAgainBanner")}</span>
                  </motion.div>
                )}

                {/* Score circle — only show if a real attempt was made */}
                {result.isCorrect && (
                  <div className="flex flex-col items-center gap-2">
                    <div className={`score-circle ${scoreClass}`}>
                      {result.compositeScore ?? result.accuracyScore}
                    </div>
                    {result.band && (
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold border ${
                          BAND_TINT[result.band] ?? "bg-muted text-muted-foreground border-border"
                        }`}
                      >
                        {result.band}
                      </span>
                    )}
                    {typeof result.grammarScore === "number" && (
                      <p className="text-[11px] text-muted-foreground">
                        Pronunciation {result.accuracyScore} · Grammar {result.grammarScore}
                      </p>
                    )}
                  </div>
                )}

                {/* Per-word diagnosis (4 categories from IJERT paper) */}
                {result.wordDiff && result.wordDiff.length > 0 && (
                  <Card className="border-2 shadow-soft">
                    <CardContent className="p-4 text-left space-y-3">
                      <h3 className="font-bold font-heading text-xs uppercase tracking-wider text-muted-foreground">
                        Word-by-word
                      </h3>
                      <div className="flex flex-wrap gap-1.5">
                        {result.wordDiff.map((w, i) => (
                          <span
                            key={i}
                            className={`px-2 py-1 rounded-md text-sm border font-medium ${WORD_TINT[w.status]}`}
                            title={w.status}
                          >
                            {w.word}
                          </span>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-3 text-[10px] text-muted-foreground pt-1">
                        <span><span className="inline-block w-2 h-2 rounded-full bg-success mr-1" />correct</span>
                        <span><span className="inline-block w-2 h-2 rounded-full bg-destructive mr-1" />mispronounced</span>
                        <span><span className="inline-block w-2 h-2 rounded-full bg-warning mr-1" />extra</span>
                        <span><span className="inline-block w-2 h-2 rounded-full bg-muted-foreground mr-1" />missing</span>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Grammar issues (sentence category only) */}
                {result.grammarIssues && result.grammarIssues.length > 0 && (
                  <Card className="border-2 border-warning/30 shadow-soft">
                    <CardContent className="p-4 text-left space-y-2">
                      <h3 className="font-bold font-heading text-xs uppercase tracking-wider text-warning">
                        Grammar suggestions
                      </h3>
                      <ul className="space-y-2 text-sm">
                        {result.grammarIssues.map((g, i) => (
                          <li key={i} className="border-l-2 border-warning/40 pl-3">
                            <p className="text-foreground">{g.message}</p>
                            {g.suggestion && (
                              <p className="text-xs text-muted-foreground mt-0.5">
                                Try: <span className="font-medium text-foreground">{g.suggestion}</span>
                              </p>
                            )}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}

                {/* Feedback */}
                <Card className="border-2 shadow-soft">
                  <CardContent className="p-5 text-left space-y-4">
                    {result.spokenText && (
                      <div>
                        <h3 className="font-bold font-heading text-xs uppercase tracking-wider text-muted-foreground mb-1">
                          {t("exercise.weHeard")}
                        </h3>
                        <p className="text-foreground font-medium text-lg">"{result.spokenText}"</p>
                      </div>
                    )}
                    <div>
                      <h3 className="font-bold font-heading text-xs uppercase tracking-wider text-muted-foreground mb-1">
                        {t("exercise.feedback")}
                      </h3>
                      <p className="text-foreground leading-relaxed">{result.feedback}</p>
                    </div>
                    {result.tips?.length > 0 && (
                      <div>
                        <h3 className="font-bold font-heading text-xs uppercase tracking-wider text-muted-foreground mb-1">
                          {t("exercise.tips")}
                        </h3>
                        <ul className="space-y-2 text-muted-foreground text-sm">
                          {result.tips.map((tip, i) => (
                            <li key={i} className="flex gap-2">
                              <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                              <span>{tip}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Category-complete celebration */}
                {showCompletion && (
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="rounded-2xl border-2 border-success/40 bg-gradient-to-br from-success/15 via-primary/10 to-accent/10 p-5 text-center space-y-2"
                  >
                    <Trophy className="h-10 w-10 text-success mx-auto" />
                    <h3 className="font-extrabold font-heading text-lg">
                      {allMastered ? t("exercise.allMastered") : t("exercise.categoryComplete")}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {allMastered ? t("exercise.allMasteredDesc") : t("exercise.categoryCompleteDesc")}
                    </p>
                  </motion.div>
                )}

                {/* Action buttons */}
                <div className="flex gap-3 flex-wrap">
                  <Button
                    variant="outline"
                    className="flex-1 gap-2 min-w-[140px]"
                    size="lg"
                    onClick={() => setResult(null)}
                  >
                    <RotateCcw className="h-4 w-4" />
                    {t("exercise.tryAgain")}
                  </Button>
                  {result.isCorrect && result.accuracyScore >= 70 && nextExercise && (
                    <Button
                      className="flex-1 gap-2 bg-gradient-to-r from-success to-success/80 min-w-[140px]"
                      size="lg"
                      onClick={() => {
                        setResult(null);
                        navigate(`/exercise/${nextExercise.id}`);
                      }}
                    >
                      {t("exercise.next")}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  )}
                  {showCompletion && nextCategory && (
                    <Button
                      className="flex-1 gap-2 bg-gradient-to-r from-primary to-accent min-w-[180px]"
                      size="lg"
                      onClick={() => navigate(`/exercises/${nextCategory}`)}
                    >
                      {t("exercise.nextCategory")}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  )}
                  {showCompletion && allMastered && (
                    <Button
                      className="flex-1 gap-2 min-w-[180px]"
                      size="lg"
                      onClick={() => navigate("/roadmap")}
                    >
                      {t("exercise.backToDashboard")}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </main>
      {(exercise.category === "vowels" || exercise.category === "consonants") && (
        <LetterWordPractice
          word={practiceWord}
          category={exercise.category}
          sessionId={sessionId}
          open={practiceOpen}
          onOpenChange={setPracticeOpen}
        />
      )}
    </div>
  );
}
