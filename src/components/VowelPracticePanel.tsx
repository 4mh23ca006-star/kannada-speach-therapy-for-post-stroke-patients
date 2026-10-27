import React, { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Mic,
  Square,
  Volume2,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  BrainCircuit,
  RotateCcw,
  Activity,
  SlidersHorizontal,
} from "lucide-react";
import { speakKannada } from "@/lib/speak";
import {
  predictVowelPronunciation,
  VowelPredictionResult,
  getVowelModelConfig,
  isVowelServiceOnline,
  initTrainedVowelModel,
} from "@/lib/vowelPredictor";
import { VowelModelUploadModal } from "./VowelModelUploadModal";
import { toast } from "sonner";

const KANNADA_VOWELS = [
  { char: "ಅ", transliteration: "a", nameEn: "Short A" },
  { char: "ಆ", transliteration: "aa", nameEn: "Long AA" },
  { char: "ಇ", transliteration: "i", nameEn: "Short I" },
  { char: "ಈ", transliteration: "ee", nameEn: "Long EE" },
  { char: "ಉ", transliteration: "u", nameEn: "Short U" },
  { char: "ಊ", transliteration: "oo", nameEn: "Long OO" },
  { char: "ಋ", transliteration: "ru", nameEn: "Vowel RU" },
  { char: "ಎ", transliteration: "e", nameEn: "Short E" },
  { char: "ಏ", transliteration: "ae", nameEn: "Long AE" },
  { char: "ಐ", transliteration: "ai", nameEn: "Diphthong AI" },
  { char: "ಒ", transliteration: "o", nameEn: "Short O" },
  { char: "ಓ", transliteration: "oe", nameEn: "Long OE" },
  { char: "ಔ", transliteration: "au", nameEn: "Diphthong AU" },
  { char: "ಅಂ", transliteration: "am", nameEn: "Anusvara AM" },
  { char: "ಅಃ", transliteration: "aha", nameEn: "Visarga AHA" },
];

export function VowelPracticePanel() {
  const { language } = useLanguage();
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<VowelPredictionResult | null>(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [serviceOnline, setServiceOnline] = useState<boolean | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const currentVowel = KANNADA_VOWELS[selectedIdx];
  const activeModelConfig = getVowelModelConfig();

  const probeService = useCallback(async () => {
    const endpoint = await isVowelServiceOnline();
    setServiceOnline(Boolean(endpoint));
  }, []);

  React.useEffect(() => {
    initTrainedVowelModel().then(() => probeService());
    const interval = setInterval(probeService, 6000);
    return () => clearInterval(interval);
  }, [probeService]);

  const handleSpeakSample = () => {
    speakKannada(currentVowel.char);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,   // Browser-level echo cancellation
          noiseSuppression: true,    // Browser-level noise suppression
          autoGainControl: true,     // Normalize voice level
          channelCount: 1,           // Mono — required for formant analysis
          sampleRate: { ideal: 16000 }, // 16kHz ideal for speech
        },
      });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];
      const recordingStartTime = Date.now();

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: "audio/wav" });
        stream.getTracks().forEach((t) => t.stop());

        // Reject if the recording was too short to be a real utterance (< 600ms)
        const duration = Date.now() - recordingStartTime;
        if (duration < 600) {
          setIsAnalyzing(false);
          toast.warning("Recording too short — please hold and speak the vowel clearly.");
          return;
        }

        setIsAnalyzing(true);

        try {
          const res = await predictVowelPronunciation(audioBlob, currentVowel.char);
          setResult(res);
        } catch (err) {
          console.error("Vowel prediction error:", err);
          toast.error("Could not evaluate vowel audio. Please try again.");
        } finally {
          setIsAnalyzing(false);
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
      setResult(null);
    } catch (err) {
      console.error("Mic access error:", err);
      toast.error("Microphone access is required for vowel practice.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  return (
    <Card className="glass-card overflow-hidden border border-border/60 shadow-xl">
      <CardContent className="p-6 space-y-6">
        {/* Top Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-primary via-primary/80 to-accent flex items-center justify-center text-primary-foreground shadow-md shadow-primary/20">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-heading font-extrabold text-lg flex items-center gap-2">
                {language === "kn" ? "ಸ್ವರ ಉಚ್ಚಾರಣೆ ಮಾದರಿ ಪರೀಕ್ಷಕ" : "Trained Vowel Model Predictor"}
                <Badge variant="secondary" className="text-[10px] uppercase font-mono bg-primary/10 text-primary">
                  AI AIISH
                </Badge>
              </h3>
              <p className="text-xs text-muted-foreground">
                {language === "kn"
                  ? "ರೋಗಿಯ ಸ್ವರ ಉಚ್ಚಾರಣೆಯನ್ನು ನೈಜ-ಸಮಯ AI ಮಾದರಿಯೊಂದಿಗೆ ಪರಿಶೀಲಿಸಿ"
                  : "Predict whether the patient is pronouncing Kannada vowels accurately"}
              </p>
            </div>
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={() => setUploadModalOpen(true)}
            className="gap-2 text-xs border-primary/30 text-primary hover:bg-primary/10"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {language === "kn" ? "ಮಾದರಿ ಸಂರಚನೆ" : "Upload / Model Settings"}
          </Button>
        </div>

        {/* Vowel selector horizontal pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {KANNADA_VOWELS.map((v, i) => {
            const selected = i === selectedIdx;
            return (
              <button
                key={v.char}
                onClick={() => {
                  setSelectedIdx(i);
                  setResult(null);
                }}
                className={`px-3.5 py-2 rounded-xl text-sm font-bold transition shrink-0 flex items-center gap-1.5 border ${
                  selected
                    ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/30"
                    : "bg-secondary/50 text-foreground border-border hover:bg-secondary"
                }`}
              >
                <span className="text-base font-heading">{v.char}</span>
                <span className="text-[10px] opacity-80 uppercase">{v.transliteration}</span>
              </button>
            );
          })}
        </div>

        {/* Main interactive practice card */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center bg-secondary/20 p-6 rounded-2xl border border-border/50">
          {/* Target vowel display */}
          <div className="md:col-span-5 text-center space-y-3">
            <motion.div
              key={currentVowel.char}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="mx-auto w-28 h-28 rounded-3xl bg-gradient-to-br from-primary/20 via-accent/15 to-primary/5 border border-primary/30 flex items-center justify-center shadow-inner relative group"
            >
              <span className="text-5xl font-extrabold text-primary font-heading">
                {currentVowel.char}
              </span>
              <button
                onClick={handleSpeakSample}
                className="absolute -bottom-2 -right-2 h-9 w-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg hover:scale-110 transition"
                title="Listen to native audio"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </motion.div>

            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">
                Target Vowel (ಸ್ವರ)
              </p>
              <h4 className="font-heading font-bold text-lg text-foreground">
                "{currentVowel.char}" — {currentVowel.nameEn} ({currentVowel.transliteration})
              </h4>
            </div>
          </div>

          {/* Controls & Recording */}
          <div className="md:col-span-7 flex flex-col items-center justify-center space-y-4">
            <div className="text-center space-y-1">
              <p className="text-xs font-semibold text-muted-foreground">
                {isRecording
                  ? language === "kn" ? "ಧ್ವನಿಯನ್ನು ಆಲಿಸಲಾಗುತ್ತಿದೆ..." : "Listening to patient voice..."
                  : isAnalyzing
                  ? language === "kn" ? "ಮಾದರಿ ಮುನ್ಸೂಚನೆಯನ್ನು ವಿಶ್ಲೇಷಿಸಲಾಗುತ್ತಿದೆ..." : "Model analyzing audio formants..."
                  : language === "kn" ? "ಉಚ್ಚರಿಸಲು ಮೈಕ್ ಟ್ಯಾಪ್ ಮಾಡಿ" : "Tap Mic & pronounce vowel target"}
              </p>
            </div>

            {/* Mic trigger button */}
            <div className="relative">
              {isRecording && (
                <div className="absolute -inset-3 rounded-full bg-destructive/20 animate-ping" />
              )}
              <Button
                size="lg"
                variant={isRecording ? "destructive" : "default"}
                onClick={isRecording ? stopRecording : startRecording}
                disabled={isAnalyzing}
                className={`h-20 w-20 rounded-full shadow-2xl transition-transform active:scale-95 ${
                  isRecording
                    ? "bg-destructive hover:bg-destructive/90"
                    : "bg-gradient-to-br from-primary via-primary/90 to-accent hover:opacity-90 shadow-primary/40"
                }`}
              >
                {isAnalyzing ? (
                  <Activity className="h-8 w-8 animate-spin" />
                ) : isRecording ? (
                  <Square className="h-8 w-8" />
                ) : (
                  <Mic className="h-8 w-8" />
                )}
              </Button>
            </div>

            <div className="flex items-center gap-2">
              {serviceOnline ? (
                <Badge className="text-[11px] font-medium bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5 px-3 py-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Trained Python AI: Online (SVM 97.7%)
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[11px] font-medium text-amber-600 dark:text-amber-400 border-amber-500/30 flex items-center gap-1.5 px-3 py-1">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  Local Formant Math (Python Offline)
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Prediction Results Banner */}
        <AnimatePresence mode="wait">
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className={`p-5 rounded-2xl border ${
                result.isCorrect
                  ? "bg-success/10 border-success/30 text-foreground"
                  : "bg-warning/10 border-warning/30 text-foreground"
              }`}
            >
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3">
                  <div
                    className={`h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 ${
                      result.isCorrect
                        ? "bg-success text-success-foreground shadow-lg shadow-success/30"
                        : "bg-warning text-warning-foreground shadow-lg shadow-warning/30"
                    }`}
                  >
                    {result.isCorrect ? (
                      <CheckCircle2 className="h-6 w-6" />
                    ) : (
                      <AlertCircle className="h-6 w-6" />
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-heading font-extrabold text-lg">
                        {result.isCorrect
                          ? language === "kn" ? "ಸರಿಯಾದ ಉಚ್ಚಾರಣೆ! (Right Pronunciation)" : "Right Pronunciation!"
                          : language === "kn" ? "ಸ್ವಲ್ಪ ಸರಿಪಡಿಸಿ (Needs Correction)" : "Needs Adjustment"}
                      </h4>
                      <Badge
                        className={`text-xs font-bold ${
                          result.isCorrect ? "bg-success" : "bg-warning"
                        }`}
                      >
                        {result.accuracyScore}% Score
                      </Badge>
                      <Badge variant="secondary" className="text-[10px] font-mono bg-background/80 border border-border/40">
                        {result.modelUsed}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {language === "kn" ? result.feedback.kn : result.feedback.en}
                    </p>
                  </div>
                </div>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setResult(null)}
                  className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5 mr-1" /> Clear
                </Button>
              </div>

              {/* Formant & Pitch metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-border/40 text-xs">
                <div className="bg-background/60 p-2.5 rounded-xl border border-border/40">
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                    Predicted Sound
                  </span>
                  <p className="font-heading font-bold text-base text-primary">
                    "{result.predictedVowel}"
                  </p>
                </div>
                <div className="bg-background/60 p-2.5 rounded-xl border border-border/40">
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                    Pitch F0
                  </span>
                  <p className="font-bold text-sm">{result.pitchHz} Hz</p>
                </div>
                <div className="bg-background/60 p-2.5 rounded-xl border border-border/40">
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                    Formant F1
                  </span>
                  <p className="font-bold text-sm">{result.formantF1} Hz</p>
                </div>
                <div className="bg-background/60 p-2.5 rounded-xl border border-border/40">
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                    Formant F2
                  </span>
                  <p className="font-bold text-sm">{result.formantF2} Hz</p>
                </div>
              </div>

              {/* Tips */}
              {result.tips && (result.tips.en.length > 0 || result.tips.kn.length > 0) && (
                <div className="mt-3 pt-3 border-t border-border/40 space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Speech Therapy Tip:
                  </p>
                  <ul className="text-xs space-y-1 list-disc list-inside text-foreground/90">
                    {(language === "kn" ? result.tips.kn : result.tips.en).map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>

      <VowelModelUploadModal
        open={uploadModalOpen}
        onOpenChange={setUploadModalOpen}
      />
    </Card>
  );
}
