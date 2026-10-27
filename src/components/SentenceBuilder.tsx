import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Volume2, Plus, X, Eraser, Undo2, MessageSquareText } from "lucide-react";
import { pictureCards } from "@/data/pictureCards";
import { speakKannada, speakEnglish } from "@/lib/speak";

type Tile = { id: string; kn: string; en: string; emoji?: string };

const coreGroups: { key: string; labelEn: string; labelKn: string; tiles: Tile[] }[] = [
  {
    key: "people",
    labelEn: "People",
    labelKn: "ವ್ಯಕ್ತಿಗಳು",
    tiles: [
      { id: "c1", emoji: "🙋", kn: "ನಾನು", en: "I" },
      { id: "c2", emoji: "👉", kn: "ನೀವು", en: "You" },
      { id: "c3", emoji: "👩", kn: "ಅಮ್ಮ", en: "Mother" },
      { id: "c4", emoji: "👨", kn: "ಅಪ್ಪ", en: "Father" },
      { id: "c5", emoji: "🧑‍⚕️", kn: "ವೈದ್ಯರು", en: "Doctor" },
      { id: "c6", emoji: "👨‍👩‍👧", kn: "ಅವರು", en: "They" },
    ],
  },
  {
    key: "actions",
    labelEn: "Actions",
    labelKn: "ಕ್ರಿಯೆಗಳು",
    tiles: [
      { id: "a1", emoji: "🤲", kn: "ಬೇಕು", en: "want" },
      { id: "a2", emoji: "🚫", kn: "ಬೇಡ", en: "do not want" },
      { id: "a3", emoji: "🍽️", kn: "ತಿನ್ನಬೇಕು", en: "eat" },
      { id: "a4", emoji: "🥤", kn: "ಕುಡಿಯಬೇಕು", en: "drink" },
      { id: "a5", emoji: "🚶", kn: "ಹೋಗಬೇಕು", en: "go" },
      { id: "a6", emoji: "🛌", kn: "ಮಲಗಬೇಕು", en: "sleep" },
      { id: "a7", emoji: "🗣️", kn: "ಮಾತನಾಡಬೇಕು", en: "talk" },
      { id: "a8", emoji: "🆘", kn: "ಸಹಾಯ ಮಾಡಿ", en: "help me" },
    ],
  },
  {
    key: "feelings",
    labelEn: "Feelings",
    labelKn: "ಭಾವನೆಗಳು",
    tiles: [
      { id: "f1", emoji: "😊", kn: "ಸಂತೋಷ", en: "happy" },
      { id: "f2", emoji: "😢", kn: "ದುಃಖ", en: "sad" },
      { id: "f3", emoji: "🤕", kn: "ನೋವು", en: "pain" },
      { id: "f4", emoji: "😴", kn: "ಆಯಾಸ", en: "tired" },
      { id: "f5", emoji: "😨", kn: "ಭಯ", en: "afraid" },
      { id: "f6", emoji: "🥰", kn: "ಚೆನ್ನಾಗಿದೆ", en: "good" },
    ],
  },
  {
    key: "quick",
    labelEn: "Quick words",
    labelKn: "ತ್ವರಿತ ಪದಗಳು",
    tiles: [
      { id: "q1", emoji: "✅", kn: "ಹೌದು", en: "yes" },
      { id: "q2", emoji: "❌", kn: "ಇಲ್ಲ", en: "no" },
      { id: "q3", emoji: "🙏", kn: "ಧನ್ಯವಾದ", en: "thank you" },
      { id: "q4", emoji: "👋", kn: "ನಮಸ್ಕಾರ", en: "hello" },
      { id: "q5", emoji: "⏱️", kn: "ಈಗ", en: "now" },
      { id: "q6", emoji: "❓", kn: "ಎಲ್ಲಿ", en: "where" },
      { id: "q7", emoji: "🙇", kn: "ದಯವಿಟ್ಟು", en: "please" },
      { id: "q8", emoji: "🤏", kn: "ಸ್ವಲ್ಪ", en: "a little" },
    ],
  },
  {
    key: "vowels",
    labelEn: "Letters / syllables",
    labelKn: "ಅಕ್ಷರಗಳು",
    tiles: [
      { id: "v1", kn: "ಅ", en: "a" },
      { id: "v2", kn: "ಆ", en: "aa" },
      { id: "v3", kn: "ಇ", en: "i" },
      { id: "v4", kn: "ಈ", en: "ee" },
      { id: "v5", kn: "ಉ", en: "u" },
      { id: "v6", kn: "ಎ", en: "e" },
      { id: "v7", kn: "ಒ", en: "o" },
      { id: "v8", kn: "ಕ", en: "ka" },
      { id: "v9", kn: "ಮ", en: "ma" },
      { id: "v10", kn: "ಪ", en: "pa" },
    ],
  },
];

export function SentenceBuilder() {
  const { language } = useLanguage();
  const kn = language === "kn";
  const [sentence, setSentence] = useState<Tile[]>([]);
  const [group, setGroup] = useState<string>("people");
  const [custom, setCustom] = useState("");
  const [extra, setExtra] = useState<Tile[]>([]);

  const pictureGroups = useMemo(() => {
    const cats = Array.from(new Set(pictureCards.map((c) => c.category)));
    return cats.map((cat) => ({
      key: `pic-${cat}`,
      labelEn: cat.charAt(0).toUpperCase() + cat.slice(1),
      labelKn: cat,
      tiles: pictureCards
        .filter((c) => c.category === cat)
        .map<Tile>((c) => ({ id: c.id, kn: c.kannada, en: c.english, emoji: c.emoji })),
    }));
  }, []);

  const groups = useMemo(() => {
    const all = [...coreGroups, ...pictureGroups];
    if (extra.length) {
      all.push({
        key: "mine",
        labelEn: "My words",
        labelKn: "ನನ್ನ ಪದಗಳು",
        tiles: extra,
      });
    }
    return all;
  }, [pictureGroups, extra]);

  const active = groups.find((g) => g.key === group) ?? groups[0];

  const text = sentence.map((t) => (kn ? t.kn : t.en)).join(" ");

  const speak = () => {
    if (!text.trim()) return;
    if (kn) speakKannada(text, { rate: 0.8 });
    else speakEnglish(text, { rate: 0.9 });
  };

  const addWord = (t: Tile) => {
    setSentence((s) => [...s, { ...t, id: `${t.id}-${Date.now()}` }]);
  };

  const addCustom = () => {
    const v = custom.trim();
    if (!v) return;
    const t: Tile = { id: `x-${Date.now()}`, kn: v, en: v, emoji: "⭐" };
    setExtra((e) => [...e, t]);
    setSentence((s) => [...s, { ...t, id: `${t.id}-s` }]);
    setCustom("");
  };

  return (
    <section className="glass-card p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-10 w-10 rounded-xl glass-accent flex items-center justify-center shrink-0">
            <MessageSquareText className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <h3 className="font-heading font-bold text-sm">
              {kn ? "ವಾಕ್ಯ ರಚನೆ" : "Sentence Builder"}
            </h3>
            <p className="text-[11px] text-muted-foreground truncate">
              {kn
                ? "ಪದಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ, ವಾಕ್ಯ ಮಾಡಿ, ಜೋರಾಗಿ ಹೇಳಿಸಿ"
                : "Tap words to build a sentence, then speak it out loud"}
            </p>
          </div>
        </div>
      </div>

      {/* Sentence strip */}
      <div className="rounded-2xl border border-border/50 bg-background/40 p-3 min-h-[76px]">
        <AnimatePresence initial={false}>
          {sentence.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4 text-center">
              {kn ? "ಕೆಳಗಿನ ಪದಗಳನ್ನು ಒತ್ತಿ…" : "Tap words below to start…"}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {sentence.map((t, i) => (
                <motion.button
                  key={t.id + i}
                  layout
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  onClick={() => setSentence((s) => s.filter((_, idx) => idx !== i))}
                  className="group flex items-center gap-1.5 rounded-xl bg-primary/15 border border-primary/30 px-3 py-2 text-sm font-semibold"
                  title={kn ? "ತೆಗೆದುಹಾಕಲು ಒತ್ತಿ" : "Tap to remove"}
                >
                  {t.emoji && <span>{t.emoji}</span>}
                  <span>{kn ? t.kn : t.en}</span>
                  <X className="h-3 w-3 opacity-50 group-hover:opacity-100" />
                </motion.button>
              ))}
            </div>
          )}
        </AnimatePresence>
      </div>

      {text && (
        <p className="text-base font-heading font-bold px-1 leading-snug">{text}</p>
      )}

      {/* Controls */}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={speak} disabled={!text} className="gap-1.5">
          <Volume2 className="h-4 w-4" />
          {kn ? "ಜೋರಾಗಿ ಓದಿ" : "Speak"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="gap-1.5"
          disabled={!sentence.length}
          onClick={() => setSentence((s) => s.slice(0, -1))}
        >
          <Undo2 className="h-4 w-4" />
          {kn ? "ಹಿಂದಿನದು ತೆಗೆ" : "Remove last"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="gap-1.5"
          disabled={!sentence.length}
          onClick={() => setSentence([])}
        >
          <Eraser className="h-4 w-4" />
          {kn ? "ಎಲ್ಲ ಅಳಿಸಿ" : "Clear"}
        </Button>
      </div>

      {/* Add word */}
      <div className="flex gap-2">
        <Input
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addCustom()}
          placeholder={kn ? "ಹೊಸ ಪದ ಸೇರಿಸಿ" : "Add your own word"}
          className="h-9 text-sm"
        />
        <Button size="sm" variant="secondary" onClick={addCustom} className="gap-1.5 shrink-0">
          <Plus className="h-4 w-4" />
          {kn ? "ಸೇರಿಸಿ" : "Add"}
        </Button>
      </div>

      {/* Category tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {groups.map((g) => (
          <Badge
            key={g.key}
            onClick={() => setGroup(g.key)}
            className={`cursor-pointer whitespace-nowrap px-3 py-1.5 text-[11px] font-semibold ${
              active?.key === g.key
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/70"
            }`}
          >
            {kn ? g.labelKn : g.labelEn}
          </Badge>
        ))}
      </div>

      {/* Word bank */}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
        {active?.tiles.map((t) => (
          <motion.button
            key={t.id}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => addWord(t)}
            className="glass-card p-3 flex flex-col items-center gap-1 text-center"
          >
            {t.emoji && <span className="text-xl leading-none">{t.emoji}</span>}
            <span className="text-[12px] font-semibold leading-tight break-words">
              {kn ? t.kn : t.en}
            </span>
          </motion.button>
        ))}
      </div>
    </section>
  );
}
