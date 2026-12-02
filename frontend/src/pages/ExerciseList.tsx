import React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useLanguage } from "@/contexts/LanguageContext";
import { NavHeader } from "@/components/NavHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getExercisesByCategory, type Category } from "@/data/exercises";

export default function ExerciseList() {
  const { category } = useParams<{ category: string }>();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const cat = category as Category;
  const items = getExercisesByCategory(cat);

  const difficultyColor: Record<string, string> = {
    beginner: "bg-success/15 text-success border-success/20",
    intermediate: "bg-warning/15 text-warning border-warning/20",
    advanced: "bg-destructive/15 text-destructive border-destructive/20",
  };

  return (
    <div className="min-h-screen flex flex-col">
      <NavHeader title={t(`cat.${cat}`)} showBack backTo="/patient" />
      <main className="flex-1 container mx-auto px-4 py-6 max-w-2xl">
        <div className="space-y-3">
          {items.map((ex, i) => (
            <motion.div
              key={ex.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card
                className="card-hover cursor-pointer"
                onClick={() => navigate(`/exercise/${ex.id}`)}
              >
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold text-xl shrink-0">
                    {ex.kannadaText.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold font-heading text-lg truncate">{ex.kannadaText}</p>
                    <p className="text-sm text-muted-foreground">{ex.transliteration} — {ex.englishMeaning}</p>
                  </div>
                  <Badge variant="outline" className={difficultyColor[ex.difficulty]}>
                    {t(`common.${ex.difficulty}`)}
                  </Badge>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </main>
    </div>
  );
}
