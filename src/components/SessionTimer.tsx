import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Timer, Coffee, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";

/**
 * Tracks active practice time. After FATIGUE_THRESHOLD seconds, shows a calm
 * "take a break" prompt overlay. Patient can dismiss or pause.
 */
const FATIGUE_THRESHOLD = 10 * 60; // 10 minutes

export function SessionTimer({ onPause }: { onPause?: () => void }) {
  const { language } = useLanguage();
  const [seconds, setSeconds] = useState(0);
  const [paused, setPaused] = useState(false);
  const [fatiguePrompted, setFatiguePrompted] = useState(false);
  const [showFatigue, setShowFatigue] = useState(false);
  const ref = useRef<number | null>(null);

  useEffect(() => {
    if (paused) return;
    ref.current = window.setInterval(() => {
      setSeconds((s) => {
        const next = s + 1;
        if (!fatiguePrompted && next >= FATIGUE_THRESHOLD) {
          setShowFatigue(true);
          setFatiguePrompted(true);
        }
        return next;
      });
    }, 1000);
    return () => {
      if (ref.current) window.clearInterval(ref.current);
    };
  }, [paused, fatiguePrompted]);

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  const elapsedMin = Math.floor(seconds / 60);

  return (
    <>
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-background/60 border border-border/60 backdrop-blur text-xs font-semibold">
        <Timer className={`h-3.5 w-3.5 ${paused ? "text-muted-foreground" : "text-primary"}`} />
        <span className="tabular-nums">
          {mm}:{ss}
        </span>
        <button
          onClick={() => {
            setPaused((p) => !p);
            onPause?.();
          }}
          className="text-[10px] uppercase tracking-wider text-muted-foreground hover:text-foreground"
        >
          {paused
            ? (language === "kn" ? "ಪುನಃ" : "Resume")
            : (language === "kn" ? "ವಿರಾಮ" : "Pause")}
        </button>
      </div>

      <AnimatePresence>
        {showFatigue && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="glass-card max-w-sm w-full p-6 text-center space-y-4 relative"
            >
              <button
                onClick={() => setShowFatigue(false)}
                className="absolute top-3 right-3 text-muted-foreground hover:text-foreground"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-warning/30 to-warning/5 flex items-center justify-center mx-auto">
                <Coffee className="h-7 w-7 text-warning" />
              </div>
              <h3 className="font-heading font-extrabold text-lg">
                {language === "kn" ? "ಸ್ವಲ್ಪ ವಿರಾಮ ತೆಗೆದುಕೊಳ್ಳಿ" : "Time for a short break"}
              </h3>
              <p className="text-sm text-muted-foreground">
                {language === "kn"
                  ? `ನೀವು ${elapsedMin} ನಿಮಿಷಗಳಿಂದ ಅಭ್ಯಾಸ ಮಾಡುತ್ತಿದ್ದೀರಿ. ಸ್ವಲ್ಪ ವಿಶ್ರಮಿಸಿ.`
                  : `You've been practising for ${elapsedMin} minutes. Resting helps your brain consolidate.`}
              </p>
              <div className="flex gap-2 pt-1">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setShowFatigue(false);
                    setPaused(false);
                  }}
                >
                  {language === "kn" ? "ಮುಂದುವರಿಸಿ" : "Keep going"}
                </Button>
                <Button
                  className="flex-1"
                  onClick={() => {
                    setShowFatigue(false);
                    setPaused(true);
                    onPause?.();
                  }}
                >
                  {language === "kn" ? "ವಿರಾಮ" : "Take a break"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
