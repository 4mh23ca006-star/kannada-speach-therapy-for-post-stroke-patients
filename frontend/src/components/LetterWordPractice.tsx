import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Mic, Square, Volume2, Loader2, Trophy, AlertCircle, RotateCcw, CheckCircle2 } from "lucide-react";
import { speakKannada } from "@/lib/speak";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { toast } from "sonner";
import type { LetterWord } from "@/data/letterWords";

import {
  createKannadaSpeechSession,
  evaluateKannadaSpeech,
  getSpeechRecognitionErrorMessage,
  isSpeechRecognitionSupported,
} from "@/lib/kannadaSpeechRecognition";

interface Props {
  word: LetterWord | null;
  category: "vowels" | "consonants";
  sessionId: string | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

interface AttemptResult {
  spokenText: string;
  accuracyScore: number;
  isCorrect: boolean;
  feedback: string;
}

export function LetterWordPractice({ word, category, sessionId, open, onOpenChange }: Props) {
  const { user } = useAuth();
  const { language } = useLanguage();
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const speechSessionRef = useRef<ReturnType<typeof createKannadaSpeechSession> | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const exerciseId = word ? `letter-word:${word.kannada}` : "";

  // Load prior counts + auto-speak on open
  useEffect(() => {
    if (!open || !word) return;
    setResult(null);
    // speak first
    const t = setTimeout(() => speakKannada(word.kannada), 250);

    (async () => {
      if (!user) return;
      const { data } = await supabase
        .from("speech_attempts")
        .select("is_correct")
        .eq("patient_id", user.id)
        .eq("exercise_id", exerciseId);
      if (data) {
        setTotalCount(data.length);
        setCorrectCount(data.filter((r) => r.is_correct).length);
      } else {
        setTotalCount(0);
        setCorrectCount(0);
      }
    })();
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, word?.kannada]);

  const evaluate = useCallback(
    async (recognizedTranscript: string) => {
      if (!word) return;
      setIsAnalyzing(true);
      try {
        const isKn = language === "kn";
        const evalRes = evaluateKannadaSpeech(recognizedTranscript, word.kannada, category);

        const r: AttemptResult = {
          spokenText: evalRes.spokenText || (isKn ? "(ಯಾವುದೂ ಕೇಳಿಸಲಿಲ್ಲ)" : "(No speech detected)"),
          accuracyScore: evalRes.accuracyScore,
          isCorrect: evalRes.isCorrect,
          feedback: isKn ? evalRes.feedback.kn : evalRes.feedback.en,
        };

        setResult(r);
        setTotalCount((n) => n + 1);
        if (r.isCorrect) setCorrectCount((n) => n + 1);

        // log to speech_attempts so progress + therapist see it
        if (user && sessionId) {
          const { error } = await supabase.from("speech_attempts").insert({
            session_id: sessionId,
            patient_id: user.id,
            exercise_id: exerciseId,
            exercise_text: word.kannada,
            category,
            spoken_text: r.spokenText,
            accuracy_score: r.accuracyScore,
            is_correct: r.isCorrect,
            feedback_text: r.feedback,
          });
          if (error) {
            console.error("Could not save practice attempt for progress tracking", error);
            toast.error("This practice attempt could not be saved to Progress.");
          }
        }
      } catch (e) {
        console.error(e);
        toast.error("Something went wrong.");
      } finally {
        setIsAnalyzing(false);
      }
    },
    [word, category, user, sessionId, exerciseId, language]
  );

  const startRecording = useCallback(async () => {
    if (!isSpeechRecognitionSupported()) {
      toast.error(getSpeechRecognitionErrorMessage("unsupported", language));
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,  // Browser noise cancellation
          noiseSuppression: true,  // Browser noise suppression
          autoGainControl: true,
          channelCount: 1,
        },
      });
      const rec = new MediaRecorder(stream);
      recorderRef.current = rec;
      chunksRef.current = [];
      const recordingStart = Date.now();

      const speechSession = createKannadaSpeechSession();
      speechSessionRef.current = speechSession;
      speechSession.start();

      rec.ondataavailable = (e) => e.data.size > 0 && chunksRef.current.push(e.data);
      rec.onstop = async () => {
        const speechSession = speechSessionRef.current;
        const transcriptPromise = speechSession ? speechSession.stop() : Promise.resolve("");

        // Reject recordings shorter than 600ms (accidental taps / noise bursts)
        const duration = Date.now() - recordingStart;
        if (duration < 600) {
          await transcriptPromise;
          stream.getTracks().forEach((t) => t.stop());
          toast.warning("Recording too short — please speak clearly after tapping.");
          return;
        }

        const transcript = await transcriptPromise;
        stream.getTracks().forEach((t) => t.stop());
        if (!transcript) {
          toast.error(
            getSpeechRecognitionErrorMessage(speechSession?.getError() ?? "no-speech", language)
          );
        }
        await evaluate(transcript);
      };
      rec.start();
      setIsRecording(true);
      setResult(null);
    } catch {
      toast.error("Microphone access required.");
    }
  }, [evaluate, language]);

  const stopRecording = useCallback(() => {
    recorderRef.current?.stop();
    setIsRecording(false);
  }, []);

  if (!word) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="text-3xl">{word.emoji}</span>
            <span>{language === "kn" ? "ಈ ಪದವನ್ನು ಅಭ್ಯಾಸ ಮಾಡಿ" : "Practice this word"}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 text-center">
          <div className="rounded-2xl border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-accent/5 p-6">
            <p className="text-5xl font-bold font-heading">{word.kannada}</p>
            <p className="mt-2 text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">{word.transliteration}</span> — {word.english}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3 gap-1.5"
              onClick={() => speakKannada(word.kannada)}
            >
              <Volume2 className="h-4 w-4" />
              {language === "kn" ? "ಮತ್ತೆ ಕೇಳಿ" : "Hear again"}
            </Button>
          </div>

          {/* Score badges */}
          <div className="flex justify-center gap-2 text-xs">
            <Badge variant="secondary" className="gap-1">
              <CheckCircle2 className="h-3 w-3 text-success" />
              {language === "kn" ? "ಸರಿಯಾಗಿ" : "Correct"}: {correctCount}
            </Badge>
            <Badge variant="outline">
              {language === "kn" ? "ಒಟ್ಟು ಪ್ರಯತ್ನಗಳು" : "Attempts"}: {totalCount}
            </Badge>
          </div>

          {/* Mic controls */}
          {!isAnalyzing && (
            <div>
              {isRecording ? (
                <Button size="lg" variant="destructive" className="gap-2 rounded-full px-8 animate-pulse-record" onClick={stopRecording}>
                  <Square className="h-5 w-5" />
                  {language === "kn" ? "ನಿಲ್ಲಿಸಿ" : "Stop"}
                </Button>
              ) : (
                <Button
                  size="lg"
                  className="gap-2 rounded-full px-8 bg-gradient-to-r from-primary to-primary/80"
                  onClick={startRecording}
                >
                  <Mic className="h-5 w-5" />
                  {result
                    ? language === "kn" ? "ಮತ್ತೊಮ್ಮೆ ಪ್ರಯತ್ನಿಸಿ" : "Try again"
                    : language === "kn" ? "ಮಾತನಾಡಿ" : "Speak"}
                </Button>
              )}
            </div>
          )}

          {isAnalyzing && (
            <div className="flex flex-col items-center gap-2 py-4">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">
                {language === "kn" ? "ವಿಶ್ಲೇಷಿಸುತ್ತಿದೆ..." : "Analyzing..."}
              </p>
            </div>
          )}

          <AnimatePresence>
            {result && !isAnalyzing && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={`rounded-xl p-3 border-2 text-left space-y-1 ${
                  result.isCorrect
                    ? "bg-success/10 border-success/30"
                    : "bg-warning/10 border-warning/30"
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm">
                  {result.isCorrect ? (
                    <>
                      <Trophy className="h-4 w-4 text-success" />
                      <span className="text-success">
                        {language === "kn" ? "ಶ್ರೇಷ್ಠ!" : "Great job!"} ({result.accuracyScore}%)
                      </span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-4 w-4 text-warning" />
                      <span className="text-warning">
                        {language === "kn" ? "ಮತ್ತೊಮ್ಮೆ ಪ್ರಯತ್ನಿಸಿ" : "Try again"} ({result.accuracyScore}%)
                      </span>
                    </>
                  )}
                </div>
                {result.spokenText && (
                  <p className="text-xs">
                    <span className="text-muted-foreground">
                      {language === "kn" ? "ನಾವು ಕೇಳಿದೆವು: " : "We heard: "}
                    </span>
                    <span className="font-medium">"{result.spokenText}"</span>
                  </p>
                )}
                {result.feedback && <p className="text-xs text-muted-foreground">{result.feedback}</p>}
              </motion.div>
            )}
          </AnimatePresence>

          <p className="text-[11px] text-muted-foreground flex items-center justify-center gap-1">
            <RotateCcw className="h-3 w-3" />
            {language === "kn" ? "ಅನಿಯಮಿತ ಪ್ರಯತ್ನಗಳು" : "Unlimited attempts"}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
