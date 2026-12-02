import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Volume2,
  Plus,
  Trash2,
  X,
  Sparkles,
  Copy,
  Check,
  RotateCcw,
  CornerDownLeft,
  BookOpen,
  User,
  HeartPulse,
  Grid,
  Zap,
  MessageSquare,
  VolumeX,
  Tag,
} from "lucide-react";
import { speakKannada, speakEnglish } from "@/lib/speak";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface WordItem {
  id: string;
  kannada: string;
  english: string;
  emoji?: string;
  category: "phrases" | "needs" | "people" | "actions" | "vowels" | "syllables" | "custom";
}

const QUICK_PHRASES: WordItem[] = [
  { id: "qp1", kannada: "ನನಗೆ ನೀರು ಬೇಕು", english: "I need water", emoji: "💧", category: "phrases" },
  { id: "qp2", kannada: "ನನಗೆ ಊಟ ಬೇಕು", english: "I want food", emoji: "🍚", category: "phrases" },
  { id: "qp3", kannada: "ದಯವಿಟ್ಟು ಸಹಾಯ ಮಾಡಿ", english: "Please help me", emoji: "🆘", category: "phrases" },
  { id: "qp4", kannada: "ನನಗೆ ನೋವು ಆಗುತ್ತಿದೆ", english: "I am in pain", emoji: "🤕", category: "phrases" },
  { id: "qp5", kannada: "ಶೌಚಾಲಯಕ್ಕೆ ಹೋಗಬೇಕು", english: "Need toilet", emoji: "🚻", category: "phrases" },
  { id: "qp6", kannada: "ನನಗೆ ಔಷಧಿ ಬೇಕು", english: "I need medicine", emoji: "💊", category: "phrases" },
  { id: "qp7", kannada: "ನನಗೆ ನಿದ್ರೆ ಬರುತ್ತಿದೆ", english: "I feel sleepy", emoji: "😴", category: "phrases" },
  { id: "qp8", kannada: "ವೈದ್ಯರನ್ನು ಕರೆಯಿರಿ", english: "Call doctor", emoji: "👨‍⚕️", category: "phrases" },
  { id: "qp9", kannada: "ಧನ್ಯವಾದಗಳು", english: "Thank you", emoji: "🙏", category: "phrases" },
  { id: "qp10", kannada: "ಶುಭೋದಯ", english: "Good morning", emoji: "🌅", category: "phrases" },
  { id: "qp11", kannada: "ಹೌದು", english: "Yes", emoji: "✅", category: "phrases" },
  { id: "qp12", kannada: "ಇಲ್ಲ", english: "No", emoji: "❌", category: "phrases" },
];

const NEEDS_WORDS: WordItem[] = [
  { id: "n1", kannada: "ನೀರು", english: "Water", emoji: "🥛", category: "needs" },
  { id: "n2", kannada: "ಊಟ", english: "Meal", emoji: "🍱", category: "needs" },
  { id: "n3", kannada: "ಹಾಲು", english: "Milk", emoji: "🥛", category: "needs" },
  { id: "n4", kannada: "ಚಹಾ", english: "Tea", emoji: "☕", category: "needs" },
  { id: "n5", kannada: "ಔಷಧಿ", english: "Medicine", emoji: "💊", category: "needs" },
  { id: "n6", kannada: "ಬಟ್ಟೆ", english: "Clothes", emoji: "👕", category: "needs" },
  { id: "n7", kannada: "ಮನೆ", english: "House", emoji: "🏠", category: "needs" },
  { id: "n8", kannada: "ಆಸ್ಪತ್ರೆ", english: "Hospital", emoji: "🏥", category: "needs" },
  { id: "n9", kannada: "ಪುಸ್ತಕ", english: "Book", emoji: "📖", category: "needs" },
  { id: "n10", kannada: "ಫೋನ್", english: "Phone", emoji: "📱", category: "needs" },
  { id: "n11", kannada: "ಹಣ್ಣು", english: "Fruit", emoji: "🍎", category: "needs" },
  { id: "n12", kannada: "ರೊಟ್ಟಿ", english: "Roti / Bread", emoji: "🫓", category: "needs" },
];

const PEOPLE_WORDS: WordItem[] = [
  { id: "p1", kannada: "ನಾನು", english: "I", emoji: "👤", category: "people" },
  { id: "p2", kannada: "ನನಗೆ", english: "To me / I need", emoji: "🙋‍♂️", category: "people" },
  { id: "p3", kannada: "ನನ್ನ", english: "My", emoji: "👉", category: "people" },
  { id: "p4", kannada: "ನೀವು", english: "You", emoji: "🗣️", category: "people" },
  { id: "p5", kannada: "ಅಮ್ಮ", english: "Mother", emoji: "👩", category: "people" },
  { id: "p6", kannada: "ಅಪ್ಪ", english: "Father", emoji: "👨", category: "people" },
  { id: "p7", kannada: "ವೈದ್ಯರು", english: "Doctor", emoji: "👨‍⚕️", category: "people" },
  { id: "p8", kannada: "ನರ್ಸ್", english: "Nurse", emoji: "👩‍⚕️", category: "people" },
  { id: "p9", kannada: "ಅಣ್ಣ", english: "Brother", emoji: "👦", category: "people" },
  { id: "p10", kannada: "ಅಕ್ಕ", english: "Sister", emoji: "👧", category: "people" },
];

const ACTION_WORDS: WordItem[] = [
  { id: "a1", kannada: "ಬೇಕು", english: "Want / Need", emoji: "👍", category: "actions" },
  { id: "a2", kannada: "ಬೇಡ", english: "Don't want", emoji: "👎", category: "actions" },
  { id: "a3", kannada: "ಹೋಗು", english: "Go", emoji: "🚶‍♂️", category: "actions" },
  { id: "a4", kannada: "ಬಾ", english: "Come", emoji: "🙋‍♂️", category: "actions" },
  { id: "a5", kannada: "ಕೊಡು", english: "Give", emoji: "🤲", category: "actions" },
  { id: "a6", kannada: "ತಗೋ", english: "Take", emoji: "✋", category: "actions" },
  { id: "a7", kannada: "ನೋವು", english: "Pain", emoji: "⚡", category: "actions" },
  { id: "a8", kannada: "ಚೆನ್ನಾಗಿದೆ", english: "Good", emoji: "😊", category: "actions" },
  { id: "a9", kannada: "ಸಾಕು", english: "Enough", emoji: "🛑", category: "actions" },
  { id: "a10", kannada: "ಕಷ್ಟ", english: "Difficult", emoji: "😓", category: "actions" },
];

const VOWELS_LIST: WordItem[] = [
  { id: "v1", kannada: "ಅ", english: "a", category: "vowels" },
  { id: "v2", kannada: "ಆ", english: "aa", category: "vowels" },
  { id: "v3", kannada: "ಇ", english: "i", category: "vowels" },
  { id: "v4", kannada: "ಈ", english: "ee", category: "vowels" },
  { id: "v5", kannada: "ಉ", english: "u", category: "vowels" },
  { id: "v6", kannada: "ಊ", english: "oo", category: "vowels" },
  { id: "v7", kannada: "ಋ", english: "ru", category: "vowels" },
  { id: "v8", kannada: "ಎ", english: "e", category: "vowels" },
  { id: "v9", kannada: "ಏ", english: "ae", category: "vowels" },
  { id: "v10", kannada: "ಐ", english: "ai", category: "vowels" },
  { id: "v11", kannada: "ಒ", english: "o", category: "vowels" },
  { id: "v12", kannada: "ಓ", english: "oe", category: "vowels" },
  { id: "v13", kannada: "ಔ", english: "au", category: "vowels" },
  { id: "v14", kannada: "ಅಂ", english: "am", category: "vowels" },
  { id: "v15", kannada: "ಅಃ", english: "aha", category: "vowels" },
];

const SYLLABLES_LIST: WordItem[] = [
  { id: "s1", kannada: "ಕ", english: "ka", category: "syllables" },
  { id: "s2", kannada: "ಕಾ", english: "kaa", category: "syllables" },
  { id: "s3", kannada: "ಕಿ", english: "ki", category: "syllables" },
  { id: "s4", kannada: "ಕೀ", english: "kee", category: "syllables" },
  { id: "s5", kannada: "ಕು", english: "ku", category: "syllables" },
  { id: "s6", kannada: "ಕೂ", english: "koo", category: "syllables" },
  { id: "s7", kannada: "ಕೆ", english: "ke", category: "syllables" },
  { id: "s8", kannada: "ಕೇ", english: "kae", category: "syllables" },
  { id: "s9", kannada: "ಕೊ", english: "ko", category: "syllables" },
  { id: "s10", kannada: "ಕೋ", english: "koe", category: "syllables" },
  { id: "s11", kannada: "ತ", english: "ta", category: "syllables" },
  { id: "s12", kannada: "ತಾ", english: "taa", category: "syllables" },
  { id: "s13", kannada: "ತಿ", english: "ti", category: "syllables" },
  { id: "s14", kannada: "ತೀ", english: "tee", category: "syllables" },
  { id: "s15", kannada: "ತು", english: "tu", category: "syllables" },
  { id: "s16", kannada: "ತೂ", english: "too", category: "syllables" },
  { id: "s17", kannada: "ಮ", english: "ma", category: "syllables" },
  { id: "s18", kannada: "ಮಾ", english: "maa", category: "syllables" },
  { id: "s19", kannada: "ಮಿ", english: "mi", category: "syllables" },
  { id: "s20", kannada: "ಮೀ", english: "mee", category: "syllables" },
  { id: "s21", kannada: "ಮು", english: "mu", category: "syllables" },
  { id: "s22", kannada: "ಮೂ", english: "moo", category: "syllables" },
];

export function SentenceFormationBoard() {
  const { language } = useLanguage();
  const { user } = useAuth();
  
  // Sentence state (array of selected items)
  const [selectedWords, setSelectedWords] = useState<WordItem[]>([]);
  const [activeTab, setActiveTab] = useState<string>("phrases");
  
  // Custom word input modal / section state
  const [showAddCustom, setShowAddCustom] = useState(false);
  const [customKannada, setCustomKannada] = useState("");
  const [customEnglish, setCustomEnglish] = useState("");
  const [customEmoji, setCustomEmoji] = useState("💬");
  const [customWordsList, setCustomWordsList] = useState<WordItem[]>([]);
  
  // Settings
  const [autoSpeakOnTap, setAutoSpeakOnTap] = useState(true);
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Load custom practice words from DB if logged in
  useEffect(() => {
    if (!user) return;
    const loadDbWords = async () => {
      const { data } = await supabase
        .from("practice_words")
        .select("*")
        .order("created_at", { ascending: false });
      if (data && data.length > 0) {
        const formatted: WordItem[] = data.map((d: any) => ({
          id: d.id,
          kannada: d.word,
          english: d.translation || d.transliteration || "Custom",
          emoji: d.emoji || "📝",
          category: "custom",
        }));
        setCustomWordsList(formatted);
      }
    };
    loadDbWords();
  }, [user]);

  // Handle selecting a word/phrase item
  const handleAddWord = (item: WordItem) => {
    setSelectedWords((prev) => [...prev, item]);
    if (autoSpeakOnTap) {
      speakKannada(item.kannada);
    }
  };

  // Handle removing specific word index or last word
  const handleRemoveLast = () => {
    setSelectedWords((prev) => prev.slice(0, -1));
  };

  const handleRemoveAtIndex = (index: number) => {
    setSelectedWords((prev) => prev.filter((_, i) => i !== index));
  };

  const handleClearAll = () => {
    setSelectedWords([]);
  };

  // Assembled sentence string
  const assembledKannadaSentence = selectedWords.map((w) => w.kannada).join(" ");
  const assembledEnglishMeaning = selectedWords.map((w) => w.english).join(" ");

  // Read out loud full sentence
  const handleReadOutLoud = () => {
    if (!assembledKannadaSentence.trim()) {
      toast.info(
        language === "kn"
          ? "ಓದಲು ಮೊದಲಿಗೆ ಪದಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ"
          : "Select words to form a sentence first"
      );
      return;
    }
    setIsSpeaking(true);
    speakKannada(assembledKannadaSentence, { rate: 0.8 });
    setTimeout(() => setIsSpeaking(false), 2000);
  };

  // Add custom word to current session & optionally DB
  const handleSaveCustomWord = async () => {
    if (!customKannada.trim()) {
      toast.error(
        language === "kn"
          ? "ದಯವಿಟ್ಟು ಪದವನ್ನು ನಮೂದಿಸಿ"
          : "Please enter a word"
      );
      return;
    }

    const newItem: WordItem = {
      id: `c_${Date.now()}`,
      kannada: customKannada.trim(),
      english: customEnglish.trim() || customKannada.trim(),
      emoji: customEmoji || "💬",
      category: "custom",
    };

    // Add to custom list & select immediately
    setCustomWordsList((prev) => [newItem, ...prev]);
    handleAddWord(newItem);

    // Save to DB if patient logged in
    if (user) {
      await supabase.from("practice_words").insert({
        created_by: user.id,
        target_patient_id: user.id,
        word: newItem.kannada,
        translation: newItem.english,
        emoji: newItem.emoji,
      });
    }

    toast.success(
      language === "kn"
        ? "ಕಸ್ಟಮ್ ಪದ ಸೇರಿಸಲಾಗಿದೆ"
        : "Custom word added"
    );

    setCustomKannada("");
    setCustomEnglish("");
    setCustomEmoji("💬");
    setShowAddCustom(false);
  };

  // Copy sentence to clipboard
  const handleCopySentence = () => {
    if (!assembledKannadaSentence.trim()) return;
    navigator.clipboard.writeText(assembledKannadaSentence);
    setCopied(true);
    toast.success(
      language === "kn" ? "ವಾಕ್ಯ ನಕಲಿಸಲಾಗಿದೆ" : "Sentence copied to clipboard"
    );
    setTimeout(() => setCopied(false), 2000);
  };

  const getCategoryItems = (): WordItem[] => {
    switch (activeTab) {
      case "phrases":
        return QUICK_PHRASES;
      case "needs":
        return NEEDS_WORDS;
      case "people":
        return PEOPLE_WORDS;
      case "actions":
        return ACTION_WORDS;
      case "vowels":
        return VOWELS_LIST;
      case "syllables":
        return SYLLABLES_LIST;
      case "custom":
        return customWordsList;
      default:
        return QUICK_PHRASES;
    }
  };

  return (
    <Card className="border-2 border-primary/30 shadow-xl overflow-hidden bg-gradient-to-br from-card via-card/90 to-primary/5">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-primary via-accent to-primary p-4 sm:p-5 text-primary-foreground">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0 shadow-inner">
              <Sparkles className="h-6 w-6 text-white animate-pulse" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold font-heading tracking-wide">
                {language === "kn" ? "ವಾಕ್ಯ ರಚನೆ & ಸಂವಹನ ಬೋರ್ಡ್" : "Sentence Formation Board"}
              </h2>
              <p className="text-xs text-white/80">
                {language === "kn"
                  ? "ಪದಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ → ವಾಕ್ಯ ರಚಿಸಿ → ಜೋರಾಗಿ ಓದಿ"
                  : "Select words, syllables & phrases to form sentences and speak aloud"}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setAutoSpeakOnTap(!autoSpeakOnTap)}
              className="text-xs gap-1.5 bg-white/20 hover:bg-white/30 text-white border-0"
              title="Toggle automatic audio playback when tapping a word"
            >
              {autoSpeakOnTap ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">
                {autoSpeakOnTap
                  ? language === "kn" ? "ಧ್ವನಿ ಚಾಲ್ತಿಯಲ್ಲಿದೆ" : "Tap Sound On"
                  : language === "kn" ? "ಧ್ವನಿ ಬಂದ್" : "Tap Sound Off"}
              </span>
            </Button>
          </div>
        </div>
      </div>

      <CardContent className="p-4 sm:p-6 space-y-6">
        {/* ================= ACTIVE SENTENCE STRIP ================= */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5 text-primary" />
              {language === "kn" ? "ರಚಿಸಿದ ವಾಕ್ಯ (Current Sentence)" : "Formed Sentence"}
            </label>
            {selectedWords.length > 0 && (
              <Badge variant="outline" className="text-[11px] font-mono">
                {selectedWords.length} {selectedWords.length === 1 ? "word" : "words"}
              </Badge>
            )}
          </div>

          <div className="min-h-[100px] p-4 rounded-2xl border-2 border-primary/30 bg-background/80 backdrop-blur-sm shadow-inner flex flex-col justify-between transition-all">
            {/* Word Chips Container */}
            <div className="flex flex-wrap items-center gap-2 min-h-[48px]">
              {selectedWords.length === 0 ? (
                <p className="text-sm text-muted-foreground/60 italic flex items-center gap-2 select-none">
                  <span>💡</span>
                  {language === "kn"
                    ? "ಕೆಳಗಿನ ಪದಗಳು, ಸ್ವರಗಳು ಅಥವಾ ವಾಕ್ಯಗಳನ್ನು ಮುಟ್ಟಿ ಇಲ್ಲಿ ವಾಕ್ಯ ರಚಿಸಿ..."
                    : "Tap any words, vowels, or phrases below to build your sentence..."}
                </p>
              ) : (
                <AnimatePresence>
                  {selectedWords.map((wordItem, index) => (
                    <motion.div
                      key={`${wordItem.id}-${index}`}
                      layout
                      initial={{ opacity: 0, scale: 0.8, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="group relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-primary/15 to-accent/15 border border-primary/30 hover:border-primary transition-all shadow-sm cursor-pointer"
                      onClick={() => speakKannada(wordItem.kannada)}
                      title="Click to hear word"
                    >
                      {wordItem.emoji && <span className="text-base">{wordItem.emoji}</span>}
                      <div className="flex flex-col">
                        <span className="font-bold text-sm leading-tight text-foreground">
                          {wordItem.kannada}
                        </span>
                        <span className="text-[9px] text-muted-foreground leading-none">
                          {wordItem.english}
                        </span>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveAtIndex(index);
                        }}
                        className="ml-1 p-0.5 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                        aria-label="Remove word"
                        title="Remove this word"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>

            {/* Assembled Meanings Subtext */}
            {selectedWords.length > 0 && (
              <div className="mt-3 pt-2 border-t border-border/50 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs text-muted-foreground">
                <span className="italic truncate max-w-md">
                  Meaning: "{assembledEnglishMeaning}"
                </span>
                <span className="text-[10px] font-mono text-primary font-semibold">
                  Kannada: {assembledKannadaSentence}
                </span>
              </div>
            )}
          </div>

          {/* Action Control Buttons (Avaz AAC Bar) */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {/* Primary Read Out Loud Button */}
            <Button
              size="lg"
              onClick={handleReadOutLoud}
              disabled={selectedWords.length === 0 || isSpeaking}
              className="gap-2 font-bold shadow-md hover:shadow-lg bg-gradient-to-r from-primary to-accent text-primary-foreground min-w-[160px] sm:min-w-[200px]"
            >
              <Volume2 className={`h-5 w-5 ${isSpeaking ? "animate-bounce text-amber-300" : ""}`} />
              {language === "kn" ? "ಜೋರಾಗಿ ಓದಿ" : "Read Out Loud"}
            </Button>

            {/* Edit & Control Actions */}
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={handleRemoveLast}
                disabled={selectedWords.length === 0}
                className="gap-1 text-xs border-muted-foreground/30 hover:bg-destructive/10 hover:text-destructive"
                title="Remove last added word"
              >
                <CornerDownLeft className="h-3.5 w-3.5" />
                {language === "kn" ? "ಕೊನೆಯ ಪದ ತೆಗೆಯಿರಿ" : "Remove Word"}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleClearAll}
                disabled={selectedWords.length === 0}
                className="gap-1 text-xs border-muted-foreground/30 hover:bg-destructive/10 hover:text-destructive"
                title="Clear complete sentence"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {language === "kn" ? "ತೆರವುಗೊಳಿಸಿ" : "Clear All"}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleCopySentence}
                disabled={selectedWords.length === 0}
                className="gap-1 text-xs"
                title="Copy sentence text"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                {language === "kn" ? "ನಕಲಿಸಿ" : "Copy"}
              </Button>

              <Button
                variant="default"
                size="sm"
                onClick={() => setShowAddCustom(!showAddCustom)}
                className="gap-1.5 text-xs bg-success hover:bg-success/90 text-success-foreground"
              >
                <Plus className="h-3.5 w-3.5" />
                {language === "kn" ? "ಪದ ಸೇರಿಸಿ" : "Add Word"}
              </Button>
            </div>
          </div>
        </div>

        {/* ================= ADD CUSTOM WORD FORM MODAL ================= */}
        <AnimatePresence>
          {showAddCustom && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="p-4 rounded-2xl border-2 border-dashed border-success/50 bg-success/5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="font-heading font-bold text-sm flex items-center gap-2 text-success-foreground">
                  <Plus className="h-4 w-4" />
                  {language === "kn" ? "ನಿಮ್ಮ ಸ್ವಂತ ಪದ / ವಾಕ್ಯ ಸೇರಿಸಿ" : "Add Custom Word or Phrase"}
                </h4>
                <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => setShowAddCustom(false)}>
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                    {language === "kn" ? "ಎಮೋಜಿ" : "Emoji (Optional)"}
                  </label>
                  <Input
                    value={customEmoji}
                    onChange={(e) => setCustomEmoji(e.target.value)}
                    placeholder="💬"
                    maxLength={2}
                    className="text-center text-lg bg-background"
                  />
                </div>

                <div className="sm:col-span-1">
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                    {language === "kn" ? "ಕನ್ನಡ ಪದ *" : "Kannada Word *"}
                  </label>
                  <Input
                    value={customKannada}
                    onChange={(e) => setCustomKannada(e.target.value)}
                    placeholder={language === "kn" ? "ಉದಾ: ನನಗೆ ಕಾಫಿ ಬೇಕು" : "e.g. ಕಾಫಿ / Coffee"}
                    className="bg-background"
                  />
                </div>

                <div className="sm:col-span-1">
                  <label className="text-[11px] font-semibold text-muted-foreground mb-1 block">
                    {language === "kn" ? "ಇಂಗ್ಲಿಷ್ ಅರ್ಥ" : "English Meaning"}
                  </label>
                  <Input
                    value={customEnglish}
                    onChange={(e) => setCustomEnglish(e.target.value)}
                    placeholder="e.g. Coffee"
                    className="bg-background"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <Button size="sm" variant="ghost" onClick={() => setShowAddCustom(false)}>
                  {language === "kn" ? "ರದ್ದು" : "Cancel"}
                </Button>
                <Button size="sm" onClick={handleSaveCustomWord} className="bg-success text-success-foreground hover:bg-success/90">
                  <Check className="h-4 w-4 mr-1" />
                  {language === "kn" ? "ಸೇರಿಸಿ & ಸೇರಿಸಿ" : "Save & Add to Sentence"}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ================= WORD SELECTION AAC GRID CATEGORIES ================= */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-bold text-base flex items-center gap-2">
              <Grid className="h-4 w-4 text-primary" />
              {language === "kn" ? "ಸಂವಹನ ಪದಕೋಶ (Vocabulary Grid)" : "Word & Phrase Library"}
            </h3>
            <span className="text-xs text-muted-foreground">
              {language === "kn" ? "ವರ್ಗ ಆಯ್ಕೆಮಾಡಿ:" : "Select Category:"}
            </span>
          </div>

          {/* Navigation Category Tabs */}
          <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-muted/50 border">
            <CategoryTabBtn
              active={activeTab === "phrases"}
              onClick={() => setActiveTab("phrases")}
              icon={<Zap className="h-3.5 w-3.5 text-amber-500" />}
              labelKn="ತಕ್ಷಣದ ವಾಕ್ಯಗಳು"
              labelEn="Quick Phrases"
              badge={QUICK_PHRASES.length}
            />
            <CategoryTabBtn
              active={activeTab === "needs"}
              onClick={() => setActiveTab("needs")}
              icon={<HeartPulse className="h-3.5 w-3.5 text-rose-500" />}
              labelKn="ಅಗತ್ಯಗಳು"
              labelEn="Needs & Items"
              badge={NEEDS_WORDS.length}
            />
            <CategoryTabBtn
              active={activeTab === "people"}
              onClick={() => setActiveTab("people")}
              icon={<User className="h-3.5 w-3.5 text-blue-500" />}
              labelKn="ಜನರು"
              labelEn="People & Pronouns"
              badge={PEOPLE_WORDS.length}
            />
            <CategoryTabBtn
              active={activeTab === "actions"}
              onClick={() => setActiveTab("actions")}
              icon={<BookOpen className="h-3.5 w-3.5 text-emerald-500" />}
              labelKn="ಕ್ರಿಯೆಗಳು"
              labelEn="Actions & Verbs"
              badge={ACTION_WORDS.length}
            />
            <CategoryTabBtn
              active={activeTab === "vowels"}
              onClick={() => setActiveTab("vowels")}
              icon={<span className="font-bold text-xs text-purple-600">ಅ</span>}
              labelKn="ಸ್ವರಗಳು"
              labelEn="Vowels"
              badge={VOWELS_LIST.length}
            />
            <CategoryTabBtn
              active={activeTab === "syllables"}
              onClick={() => setActiveTab("syllables")}
              icon={<span className="font-bold text-xs text-teal-600">ಕ</span>}
              labelKn="ಕಾಗುಣಿತ"
              labelEn="Syllables"
              badge={SYLLABLES_LIST.length}
            />
            {customWordsList.length > 0 && (
              <CategoryTabBtn
                active={activeTab === "custom"}
                onClick={() => setActiveTab("custom")}
                icon={<Tag className="h-3.5 w-3.5 text-primary" />}
                labelKn="ನನ್ನ ಪದಗಳು"
                labelEn="Custom Words"
                badge={customWordsList.length}
              />
            )}
          </div>

          {/* Interactive Tiles Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 pt-2">
            {getCategoryItems().map((item, idx) => (
              <motion.button
                key={`${item.id}-${idx}`}
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleAddWord(item)}
                className="group p-3 rounded-2xl border-2 border-border/60 hover:border-primary/60 bg-card hover:bg-accent/10 transition-all shadow-sm hover:shadow-md text-left flex items-center gap-3 relative overflow-hidden"
              >
                {item.emoji ? (
                  <span className="text-2xl sm:text-3xl shrink-0 select-none group-hover:scale-110 transition-transform">
                    {item.emoji}
                  </span>
                ) : (
                  <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0 text-base">
                    {item.kannada[0]}
                  </div>
                )}
                
                <div className="min-w-0 flex-1">
                  <p className="font-bold font-heading text-sm text-foreground leading-tight truncate">
                    {item.kannada}
                  </p>
                  <p className="text-[10px] text-muted-foreground truncate mt-0.5">
                    {item.english}
                  </p>
                </div>

                <div className="opacity-0 group-hover:opacity-100 transition-opacity text-primary shrink-0">
                  <Plus className="h-4 w-4" />
                </div>
              </motion.button>
            ))}
          </div>

          {activeTab === "custom" && customWordsList.length === 0 && (
            <div className="text-center py-8 text-muted-foreground space-y-2">
              <Tag className="h-8 w-8 mx-auto text-muted-foreground/50" />
              <p className="text-sm">
                {language === "kn"
                  ? "ಇನ್ನೂ ಯಾವುದೇ ಕಸ್ಟಮ್ ಪದಗಳಿಲ್ಲ. ಮೇಲಿನ 'ಪದ ಸೇರಿಸಿ' ಬಟನ್ ಬಳಸಿ!"
                  : "No custom words yet. Click 'Add Word' above to create one!"}
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function CategoryTabBtn({
  active,
  onClick,
  icon,
  labelKn,
  labelEn,
  badge,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  labelKn: string;
  labelEn: string;
  badge?: number;
}) {
  const { language } = useLanguage();
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
        active
          ? "bg-background text-primary shadow-sm border border-border"
          : "text-muted-foreground hover:text-foreground hover:bg-background/50"
      }`}
    >
      {icon}
      <span>{language === "kn" ? labelKn : labelEn}</span>
      {typeof badge === "number" && (
        <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${active ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
          {badge}
        </span>
      )}
    </button>
  );
}
