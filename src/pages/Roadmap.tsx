import React from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { NavHeader } from "@/components/NavHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ArrowRight, Sparkles } from "lucide-react";

interface Stage {
  num: number;
  en: string;
  kn: string;
  descEn: string;
  descKn: string;
  to?: string;
  emoji: string;
  color: string;
}

const stages: Stage[] = [
  {
    num: 1,
    en: "Vowels",
    kn: "ಸ್ವರಗಳು",
    descEn: "Master 15 Kannada vowel sounds (ಅ, ಆ, ಇ…).",
    descKn: "15 ಕನ್ನಡ ಸ್ವರಗಳ ಅಭ್ಯಾಸ.",
    to: "/exercises/vowels",
    emoji: "ಅ",
    color: "from-primary/15 to-primary/5",
  },
  {
    num: 2,
    en: "Consonants",
    kn: "ವ್ಯಂಜನಗಳು",
    descEn: "Practice 32 consonants with example words.",
    descKn: "32 ವ್ಯಂಜನಗಳ ಅಭ್ಯಾಸ.",
    to: "/exercises/consonants",
    emoji: "ಕ",
    color: "from-accent/15 to-accent/5",
  },
  {
    num: 3,
    en: "Words",
    kn: "ಪದಗಳು",
    descEn: "Build everyday vocabulary — family, food, body.",
    descKn: "ದೈನಂದಿನ ಪದಗಳು.",
    to: "/exercises/words",
    emoji: "📚",
    color: "from-success/15 to-success/5",
  },
  {
    num: 4,
    en: "Phrases",
    kn: "ವಾಕ್ಯಾಂಶಗಳು",
    descEn: "Combine 2–3 word phrases for needs and feelings.",
    descKn: "2–3 ಪದಗಳ ವಾಕ್ಯಾಂಶ.",
    to: "/picture-naming",
    emoji: "💬",
    color: "from-warning/15 to-warning/5",
  },
  {
    num: 5,
    en: "Sentences",
    kn: "ವಾಕ್ಯಗಳು",
    descEn: "Form full sentences with grammar and tone.",
    descKn: "ಪೂರ್ಣ ವಾಕ್ಯ ರಚನೆ.",
    to: "/exercises/sentences",
    emoji: "ವಾಕ್ಯ",
    color: "from-primary/20 to-accent/10",
  },
  {
    num: 6,
    en: "Conversation",
    kn: "ಸಂಭಾಷಣೆ",
    descEn: "Hold real conversations — fluent everyday speech.",
    descKn: "ಸ್ವತಂತ್ರ ಸಂಭಾಷಣೆ.",
    emoji: "🗣️",
    color: "from-success/20 to-primary/10",
  },
];

export default function Roadmap() {
  const { language } = useLanguage();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-background to-secondary/20">
      <NavHeader title={language === "kn" ? "ಫ್ಲುಯೆಂಟ್ ಸ್ಪೀಕರ್ ಮಾರ್ಗ" : "Fluency Roadmap"} showBack backTo="/patient" />
      <main className="flex-1 container mx-auto px-4 py-8 max-w-2xl">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <div className="text-center space-y-2">
            <Sparkles className="h-8 w-8 text-primary mx-auto" />
            <h2 className="text-2xl md:text-3xl font-extrabold font-heading">
              {language === "kn" ? "ನಿಮ್ಮ ಚೇತರಿಕೆಯ ಪಯಣ" : "Your Path to Fluency"}
            </h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              {language === "kn"
                ? "ಒಂದು ಹಂತದಿಂದ ಮುಂದಿನ ಹಂತಕ್ಕೆ — ಪ್ರತಿ ಹಂತ ನಿಮ್ಮನ್ನು ನಿರರ್ಗಳ ಮಾತಿಗೆ ಕರೆದೊಯ್ಯುತ್ತದೆ."
                : "Six progressive stages designed to take you from single sounds to fluent everyday conversation."}
            </p>
          </div>

          <div className="relative">
            {/* Vertical connector line */}
            <div className="absolute left-7 top-8 bottom-8 w-0.5 bg-gradient-to-b from-primary/40 via-accent/40 to-success/40" />

            <div className="space-y-4">
              {stages.map((s, i) => (
                <motion.div
                  key={s.num}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className="relative pl-16"
                >
                  {/* Stage number circle */}
                  <div className="absolute left-0 top-2 w-14 h-14 rounded-full bg-gradient-to-br from-primary to-accent text-primary-foreground font-bold text-xl flex items-center justify-center shadow-lg ring-4 ring-background">
                    {s.num}
                  </div>
                  <Card className={`border-2 bg-gradient-to-br ${s.color} card-hover`}>
                    <CardContent className="p-4 sm:p-5">
                      <div className="flex items-start gap-3">
                        <div className="text-3xl shrink-0">{s.emoji}</div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-extrabold font-heading text-lg">
                            {language === "kn" ? s.kn : s.en}
                          </h3>
                          <p className="text-sm text-muted-foreground mt-0.5">
                            {language === "kn" ? s.descKn : s.descEn}
                          </p>
                          {s.to && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="mt-3 gap-2"
                              onClick={() => navigate(s.to!)}
                            >
                              {language === "kn" ? "ಪ್ರಾರಂಭಿಸಿ" : "Start"}
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          {!s.to && (
                            <p className="text-xs text-muted-foreground mt-3 flex items-center gap-1">
                              <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                              {language === "kn" ? "ಎಲ್ಲಾ ಹಂತಗಳ ನಂತರ ತಲುಪಲಾಗುತ್ತದೆ" : "Reached after completing all prior stages"}
                            </p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
