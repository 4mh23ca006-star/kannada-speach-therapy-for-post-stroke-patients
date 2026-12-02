import { hasAccuracyResult, isPracticeEvent } from "@/lib/practiceData";

export interface ProgressAttempt {
  category: string | null;
  accuracy_score: number | null;
  is_correct: boolean | null;
}

interface CategorySummary {
  category: string;
  attempts: number;
  correct: number;
  accuracy: number;
}

const CATEGORY_NAMES: Record<string, { en: string; kn: string }> = {
  vowels: { en: "Vowels", kn: "ಸ್ವರಗಳು" },
  consonants: { en: "Consonants", kn: "ವ್ಯಂಜನಗಳು" },
  words: { en: "Words", kn: "ಪದಗಳು" },
  sentences: { en: "Sentences", kn: "ವಾಕ್ಯಗಳು" },
  picture_naming: { en: "Picture Naming", kn: "ಚಿತ್ರ ಗುರುತಿಸುವಿಕೆ" },
  matching: { en: "Matching", kn: "ಹೊಂದಾಣಿಕೆ" },
};

function summarize(attempts: ProgressAttempt[]) {
  const practice = attempts.filter(isPracticeEvent);
  const scored = practice.filter(hasAccuracyResult);
  const correct = scored.filter((attempt) => attempt.is_correct).length;
  const categories = new Map<string, { attempts: number; correct: number }>();

  for (const attempt of scored) {
    const category = attempt.category ?? "practice";
    const summary = categories.get(category) ?? { attempts: 0, correct: 0 };
    summary.attempts += 1;
    if (attempt.is_correct) summary.correct += 1;
    categories.set(category, summary);
  }

  const categorySummaries: CategorySummary[] = Array.from(categories, ([category, value]) => ({
    category,
    attempts: value.attempts,
    correct: value.correct,
    accuracy: Math.round((value.correct / value.attempts) * 100),
  }));

  return {
    practiceCount: practice.length,
    scoredCount: scored.length,
    accuracy: scored.length ? Math.round((correct / scored.length) * 100) : null,
    categories: categorySummaries,
  };
}

function categoryName(category: string, isKn: boolean) {
  const name = CATEGORY_NAMES[category];
  return name ? (isKn ? name.kn : name.en) : (isKn ? "ಅಭ್ಯಾಸ" : "practice");
}

export function buildProgressNudge(
  recentAttempts: ProgressAttempt[],
  previousAttempts: ProgressAttempt[],
  isKn: boolean
) {
  const recent = summarize(recentAttempts);
  const previous = summarize(previousAttempts);

  if (recent.practiceCount === 0) {
    if (previous.practiceCount > 0) {
      return {
        title: isKn ? "ಮತ್ತೆ ಪ್ರಾರಂಭಿಸೋಣ" : "Ready to practise again?",
        body: isKn
          ? `ಕಳೆದ ವಾರ ನೀವು ${previous.practiceCount} ಅಭ್ಯಾಸಗಳನ್ನು ಮಾಡಿದ್ದೀರಿ. ಇಂದು ಸಣ್ಣ ಅಭ್ಯಾಸದಿಂದ ಮತ್ತೆ ಪ್ರಾರಂಭಿಸಿ.`
          : `You completed ${previous.practiceCount} practice activities last week. Restart with a short session today.`,
      };
    }

    return {
      title: isKn ? "ಅಭ್ಯಾಸ ಪ್ರಾರಂಭಿಸೋಣ" : "Let's start practising",
      body: isKn
        ? "ಸ್ವರಗಳಿಂದ 5 ನಿಮಿಷ ಪ್ರಾರಂಭಿಸಿ — ಸಣ್ಣ ಹೆಜ್ಜೆಗಳೇ ಮುಖ್ಯ."
        : "Begin with 5 minutes of Vowels — small steps matter most.",
    };
  }

  if (recent.scoredCount === 0) {
    return {
      title: isKn ? "ಅಭ್ಯಾಸ ದಾಖಲಿಸಲಾಗಿದೆ" : "Practice recorded",
      body: isKn
        ? `ಈ ವಾರ ${recent.practiceCount} ಅಭ್ಯಾಸಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಿದ್ದೀರಿ. ಮುಂದುವರಿಸಿ — ಈ ಚಟುವಟಿಕೆಗಳಿಗೆ ನಿಖರತೆ ಅಂಕವಿಲ್ಲ.`
        : `You completed ${recent.practiceCount} practice activities this week. Keep going; these activities do not receive an accuracy score.`,
    };
  }

  const focus = recent.categories
    .filter((category) => category.attempts >= 3)
    .sort((a, b) => a.accuracy - b.accuracy || a.category.localeCompare(b.category))[0];
  const previousAccuracy = previous.accuracy;
  const accuracyChange =
    previous.scoredCount >= 3 && previousAccuracy !== null && recent.accuracy !== null
      ? recent.accuracy - previousAccuracy
      : null;

  if (accuracyChange !== null && accuracyChange >= 10) {
    return {
      title: isKn ? "ನಿಮ್ಮ ಪ್ರಗತಿ ಹೆಚ್ಚಾಗಿದೆ!" : "Your accuracy is improving!",
      body: isKn
        ? `ಕಳೆದ ವಾರಕ್ಕಿಂತ ನಿಖರತೆ ${accuracyChange} ಅಂಕಗಳು ಹೆಚ್ಚಾಗಿದೆ. ${recent.practiceCount} ಅಭ್ಯಾಸಗಳನ್ನು ಮುಂದುವರಿಸಿ — ಚೆನ್ನಾಗಿದೆ!`
        : `Your accuracy is up ${accuracyChange} points from last week across ${recent.practiceCount} practice activities. Keep it up!`,
    };
  }

  if (focus && focus.accuracy < 70) {
    const name = categoryName(focus.category, isKn);
    return {
      title: isKn ? `${name} ಅಭ್ಯಾಸ ಸಲಹೆ` : `${name} practice tip`,
      body: isKn
        ? `${name} ನಲ್ಲಿ ${focus.attempts} ಪ್ರಯತ್ನಗಳಲ್ಲಿ ${focus.accuracy}% ಸರಿಯಾಗಿವೆ. ನಿಧಾನವಾಗಿ ಮತ್ತೆ ಅಭ್ಯಾಸ ಮಾಡಿ.`
        : `You got ${focus.accuracy}% correct in ${focus.attempts} ${name} attempts. Try a short, slower practice session.`,
    };
  }

  if (recent.accuracy !== null && recent.accuracy >= 80) {
    return {
      title: isKn ? "ಅದ್ಭುತ ಕೆಲಸ!" : "Excellent work!",
      body: isKn
        ? `ಈ ವಾರ ${recent.practiceCount} ಅಭ್ಯಾಸಗಳಲ್ಲಿ ${recent.accuracy}% ಸರಿಯಾಗಿವೆ. ಮುಂದಿನ ಅಭ್ಯಾಸಕ್ಕೆ ಸಿದ್ಧರಾಗಿದ್ದೀರಿ.`
        : `You got ${recent.accuracy}% correct across ${recent.practiceCount} practice activities this week. You are ready for your next challenge.`,
    };
  }

  const focusName = focus ? categoryName(focus.category, isKn) : null;
  return {
    title: isKn ? "ನಿಮ್ಮ ಪ್ರಗತಿ ಮುಂದುವರಿಯುತ್ತಿದೆ" : "You're building progress",
    body: isKn
      ? `ಈ ವಾರ ${recent.practiceCount} ಅಭ್ಯಾಸಗಳನ್ನು ಮಾಡಿದ್ದೀರಿ; ನಿಖರತೆ ${recent.accuracy}%. ${focusName ? `${focusName} ಅಭ್ಯಾಸವನ್ನು ಮುಂದುವರಿಸಿ.` : "ಸಣ್ಣ ಅಭ್ಯಾಸಗಳನ್ನು ಮುಂದುವರಿಸಿ."}`
      : `You completed ${recent.practiceCount} practice activities this week with ${recent.accuracy}% accuracy. ${focusName ? `Keep practising ${focusName}.` : "Keep up the short practice sessions."}`,
  };
}
