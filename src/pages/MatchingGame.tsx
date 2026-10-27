import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { NavHeader } from "@/components/NavHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RotateCcw, Trophy, Sparkles, ShoppingBasket } from "lucide-react";
import { pictureCards } from "@/data/pictureCards";
import { speakKannada } from "@/lib/speak";
import { logAttempt } from "@/lib/logAttempt";
import { cn } from "@/lib/utils";

interface Tile {
  uid: string;
  cardId: string;
  emoji: string;
  kannada: string;
  flipped: boolean;
  matched: boolean;
}

interface CollectedItem {
  cardId: string;
  emoji: string;
  kannada: string;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const PAIR_COUNT = 6;

function buildBoard(): Tile[] {
  const picks = shuffle(pictureCards).slice(0, PAIR_COUNT);
  const tiles: Tile[] = [];
  picks.forEach((c) => {
    tiles.push(
      { uid: c.id + "-a", cardId: c.id, emoji: c.emoji, kannada: c.kannada, flipped: false, matched: false },
      { uid: c.id + "-b", cardId: c.id, emoji: c.emoji, kannada: c.kannada, flipped: false, matched: false }
    );
  });
  return shuffle(tiles);
}

export default function MatchingGame() {
  const { language } = useLanguage();
  const { user } = useAuth();
  const [tiles, setTiles] = useState<Tile[]>(() => buildBoard());
  const [first, setFirst] = useState<string | null>(null);
  const [second, setSecond] = useState<string | null>(null);
  const [moves, setMoves] = useState(0);
  const [busy, setBusy] = useState(false);
  const [collected, setCollected] = useState<CollectedItem[]>([]);
  const [justCollected, setJustCollected] = useState<string | null>(null);

  const completed = useMemo(() => tiles.length > 0 && tiles.every((t) => t.matched), [tiles]);

  useEffect(() => {
    if (!first || !second) return;
    setBusy(true);
    setMoves((m) => m + 1);
    const a = tiles.find((t) => t.uid === first)!;
    const b = tiles.find((t) => t.uid === second)!;
    const isMatch = a.cardId === b.cardId;
    if (user) {
      logAttempt({
        patientId: user.id,
        category: "matching",
        exerciseId: a.cardId,
        exerciseText: `${a.emoji} ${a.kannada}`,
        accuracyScore: isMatch ? 100 : 50,
        isCorrect: isMatch,
      });
    }
    if (isMatch) {
      speakKannada(a.kannada);
      setTimeout(() => {
        setTiles((ts) =>
          ts.map((t) => (t.cardId === a.cardId ? { ...t, matched: true, flipped: true } : t))
        );
        // Drop into the basket — game continues until ALL pairs found
        setCollected((c) =>
          c.find((x) => x.cardId === a.cardId)
            ? c
            : [...c, { cardId: a.cardId, emoji: a.emoji, kannada: a.kannada }]
        );
        setJustCollected(a.cardId);
        setTimeout(() => setJustCollected(null), 900);
        setFirst(null);
        setSecond(null);
        setBusy(false);
      }, 600);
    } else {
      setTimeout(() => {
        setTiles((ts) =>
          ts.map((t) =>
            t.uid === first || t.uid === second ? { ...t, flipped: false } : t
          )
        );
        setFirst(null);
        setSecond(null);
        setBusy(false);
      }, 1100);
    }
  }, [first, second]);

  const flip = (uid: string) => {
    if (busy) return;
    const tile = tiles.find((t) => t.uid === uid);
    if (!tile || tile.flipped || tile.matched) return;
    setTiles((ts) => ts.map((t) => (t.uid === uid ? { ...t, flipped: true } : t)));
    speakKannada(tile.kannada);
    if (!first) setFirst(uid);
    else if (!second) setSecond(uid);
  };

  const reset = () => {
    setTiles(buildBoard());
    setFirst(null);
    setSecond(null);
    setMoves(0);
    setBusy(false);
    setCollected([]);
  };

  const accuracy =
    moves > 0 ? Math.round((collected.length / moves) * 100) : 0;

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-background to-secondary/20">
      <NavHeader
        title={language === "kn" ? "ಜೋಡಿ ಆಟ" : "Matching Game"}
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
            {language === "kn" ? "ಚಿತ್ರಗಳ ಜೋಡಿ ಹುಡುಕಿ" : "Find the matching pairs"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {language === "kn"
              ? "ಪ್ರತಿ ಜೋಡಿಯನ್ನು ಬಾಸ್ಕೆಟ್‌ಗೆ ಸೇರಿಸಿ — ಎಲ್ಲಾ ಜೋಡಿಗಳು ಸೇರುವವರೆಗೆ ಆಡಿ."
              : "Drop each matched pair into the basket — keep going until all pairs are collected."}
          </p>
        </motion.div>

        {/* Collected basket */}
        <Card className="border-2 border-primary/30 bg-gradient-to-br from-primary/5 to-accent/5">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-2">
              <ShoppingBasket className="h-5 w-5 text-primary" />
              <h3 className="font-bold font-heading text-sm">
                {language === "kn" ? "ಸಂಗ್ರಹಿಸಿದ ಜೋಡಿಗಳು" : "Collected Pairs"}
              </h3>
              <Badge variant="secondary" className="ml-auto">
                {collected.length}/{PAIR_COUNT}
              </Badge>
            </div>
            <div className="grid grid-cols-6 gap-2 min-h-[68px]">
              {Array.from({ length: PAIR_COUNT }).map((_, i) => {
                const item = collected[i];
                return (
                  <motion.div
                    key={i}
                    layout
                    className={cn(
                      "aspect-square rounded-xl border-2 border-dashed flex flex-col items-center justify-center text-2xl",
                      item
                        ? "bg-success/15 border-success border-solid shadow-sm"
                        : "bg-background/50 border-border/50"
                    )}
                  >
                    {item && (
                      <motion.div
                        initial={{ scale: 0, rotate: -180 }}
                        animate={{
                          scale: justCollected === item.cardId ? [1.4, 1] : 1,
                          rotate: 0,
                        }}
                        transition={{ type: "spring", stiffness: 220 }}
                        className="text-center leading-none"
                      >
                        <div>{item.emoji}</div>
                        <div className="text-[9px] font-medium text-foreground/70 mt-0.5 truncate w-full px-0.5">
                          {item.kannada}
                        </div>
                      </motion.div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 text-sm font-medium">
            <span>
              {language === "kn" ? "ಚಲನೆಗಳು" : "Moves"}:{" "}
              <span className="font-mono">{moves}</span>
            </span>
            <span className="text-muted-foreground">·</span>
            <span className="flex items-center gap-1 text-success">
              <Sparkles className="h-3.5 w-3.5" />
              {accuracy}%
            </span>
          </div>
          <Button size="sm" variant="outline" onClick={reset} className="gap-1.5">
            <RotateCcw className="h-4 w-4" />
            {language === "kn" ? "ಮರುಹೊಂದಿಸಿ" : "New Game"}
          </Button>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
          {tiles.map((t) => (
            <motion.button
              key={t.uid}
              whileTap={{ scale: 0.95 }}
              onClick={() => flip(t.uid)}
              animate={t.matched ? { scale: [1, 0.85, 0], opacity: [1, 1, 0] } : { scale: 1, opacity: 1 }}
              transition={{ duration: t.matched ? 0.6 : 0.2 }}
              className={cn(
                "aspect-square rounded-2xl border-2 flex items-center justify-center text-4xl sm:text-5xl font-bold transition-colors shadow-sm",
                t.matched
                  ? "bg-success/15 border-success pointer-events-none"
                  : t.flipped
                  ? "bg-card border-primary"
                  : "bg-gradient-to-br from-primary to-accent border-primary text-primary-foreground hover:opacity-90"
              )}
              style={{ visibility: t.matched ? "hidden" : "visible" }}
            >
              {t.flipped || t.matched ? (
                <div className="text-center leading-tight">
                  <div>{t.emoji}</div>
                  <div className="text-xs sm:text-sm font-medium text-foreground/70 mt-1 px-1">
                    {t.kannada}
                  </div>
                </div>
              ) : (
                <span>?</span>
              )}
            </motion.button>
          ))}
        </div>

        <AnimatePresence>
          {completed && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            >
              <Card className="max-w-sm border-2 border-primary shadow-2xl">
                <CardContent className="p-8 text-center space-y-3">
                  <Trophy className="h-16 w-16 text-warning mx-auto" />
                  <h3 className="text-2xl font-extrabold font-heading">
                    {language === "kn" ? "ಅಭಿನಂದನೆಗಳು! 🎉" : "Well done! 🎉"}
                  </h3>
                  <p className="text-muted-foreground">
                    {language === "kn"
                      ? `${PAIR_COUNT} ಜೋಡಿಗಳು · ${moves} ಚಲನೆಗಳು · ${accuracy}% ನಿಖರತೆ`
                      : `${PAIR_COUNT} pairs · ${moves} moves · ${accuracy}% accuracy`}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 py-2">
                    {collected.map((c) => (
                      <span key={c.cardId} className="text-2xl">{c.emoji}</span>
                    ))}
                  </div>
                  <Button onClick={reset} size="lg" className="w-full gap-2">
                    <RotateCcw className="h-5 w-5" />
                    {language === "kn" ? "ಮತ್ತೊಮ್ಮೆ ಆಡಿ" : "Play Again"}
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
