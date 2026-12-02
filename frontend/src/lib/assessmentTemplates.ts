import type { Bilingual, Lang } from "@/data/assessmentBank";
import { localizedSeverity, THERAPIST_CATEGORIES } from "@/data/assessmentBank";

export interface AssessmentTemplateInput {
  title: string;
  category: string;
  severity: string | null;
  score: number | null;
  maxScore: number | null;
  therapistName?: string | null;
}

export interface AssessmentMessage {
  title: Bilingual;
  body: Bilingual;
  nextSteps: Bilingual[];
}

/** Consistent, encouraging clinical tone per severity band. */
const TONE: Record<string, Bilingual> = {
  Minimal: {
    en: "Your results look strong. Keep the routine steady.",
    kn: "ನಿಮ್ಮ ಫಲಿತಾಂಶ ಚೆನ್ನಾಗಿದೆ. ಈಗಿನ ಅಭ್ಯಾಸವನ್ನು ಹಾಗೆಯೇ ಮುಂದುವರಿಸಿ.",
  },
  Mild: {
    en: "You are making steady progress with a few areas to polish.",
    kn: "ನೀವು ಸ್ಥಿರವಾಗಿ ಪ್ರಗತಿ ಸಾಧಿಸುತ್ತಿದ್ದೀರಿ; ಕೆಲವು ಕಡೆ ಸ್ವಲ್ಪ ಸುಧಾರಣೆ ಬೇಕು.",
  },
  Moderate: {
    en: "There is clear room to improve. Short, daily practice will help most.",
    kn: "ಸುಧಾರಣೆಗೆ ಸ್ಪಷ್ಟ ಅವಕಾಶವಿದೆ. ಪ್ರತಿದಿನ ಸ್ವಲ್ಪ ಹೊತ್ತು ಅಭ್ಯಾಸ ಹೆಚ್ಚು ಸಹಾಯ ಮಾಡುತ್ತದೆ.",
  },
  "Moderately Severe": {
    en: "This area needs focused work. We will slow the pace and build it up together.",
    kn: "ಈ ವಿಭಾಗಕ್ಕೆ ಹೆಚ್ಚಿನ ಗಮನ ಬೇಕು. ನಾವು ನಿಧಾನವಾಗಿ, ಜೊತೆಯಾಗಿ ಕಟ್ಟೋಣ.",
  },
  Severe: {
    en: "This area needs close support. Please keep sessions regular — small steps count.",
    kn: "ಈ ವಿಭಾಗಕ್ಕೆ ಹತ್ತಿರದ ಬೆಂಬಲ ಬೇಕು. ಸೆಷನ್‌ಗಳನ್ನು ನಿಯಮಿತವಾಗಿ ಇಡಿ — ಸಣ್ಣ ಹೆಜ್ಜೆಗಳೇ ಮುಖ್ಯ.",
  },
};

/** Category-specific next steps, tuned by severity. */
const STEPS: Record<string, { easy: Bilingual[]; hard: Bilingual[] }> = {
  articulation: {
    easy: [
      { en: "Practise 10 words daily in Words practice.", kn: "ಪದ ಅಭ್ಯಾಸದಲ್ಲಿ ಪ್ರತಿದಿನ 10 ಪದಗಳನ್ನು ಅಭ್ಯಾಸ ಮಾಡಿ." },
      { en: "Move on to Sentences twice this week.", kn: "ಈ ವಾರ ಎರಡು ಬಾರಿ ವಾಕ್ಯ ಅಭ್ಯಾಸಕ್ಕೆ ಮುಂದುವರಿಯಿರಿ." },
    ],
    hard: [
      { en: "Start with Vowels for 5 minutes before any word practice.", kn: "ಪದ ಅಭ್ಯಾಸಕ್ಕೂ ಮೊದಲು 5 ನಿಮಿಷ ಸ್ವರಗಳಿಂದ ಪ್ರಾರಂಭಿಸಿ." },
      { en: "Repeat each word 3 times slowly, listening to the model first.", kn: "ಮೊದಲು ಮಾದರಿ ಕೇಳಿ, ನಂತರ ಪ್ರತಿ ಪದವನ್ನು ನಿಧಾನವಾಗಿ 3 ಬಾರಿ ಪುನರಾವರ್ತಿಸಿ." },
    ],
  },
  fluency: {
    easy: [
      { en: "Read one short paragraph aloud each day.", kn: "ಪ್ರತಿದಿನ ಒಂದು ಸಣ್ಣ ಪ್ಯಾರಾವನ್ನು ಗಟ್ಟಿಯಾಗಿ ಓದಿ." },
      { en: "Use Sentence Builder to make 3 sentences.", kn: "ವಾಕ್ಯ ರಚನೆಯಲ್ಲಿ 3 ವಾಕ್ಯಗಳನ್ನು ರಚಿಸಿ." },
    ],
    hard: [
      { en: "Do the breathing exercise before speaking practice.", kn: "ಮಾತಿನ ಅಭ್ಯಾಸಕ್ಕೂ ಮೊದಲು ಉಸಿರಾಟದ ವ್ಯಾಯಾಮ ಮಾಡಿ." },
      { en: "Keep sentences to 3–4 words this week.", kn: "ಈ ವಾರ ವಾಕ್ಯಗಳನ್ನು 3–4 ಪದಗಳಿಗೆ ಸೀಮಿತಗೊಳಿಸಿ." },
    ],
  },
  comprehension: {
    easy: [
      { en: "Try Matching game once a day.", kn: "ದಿನಕ್ಕೊಮ್ಮೆ ಜೋಡಿ ಆಟ ಆಡಿ." },
      { en: "Describe one photo aloud to a family member.", kn: "ಒಂದು ಚಿತ್ರವನ್ನು ಮನೆಯವರಿಗೆ ವಿವರಿಸಿ." },
    ],
    hard: [
      { en: "Use Picture Naming with the emoji categories.", kn: "ಎಮೋಜಿ ವರ್ಗಗಳೊಂದಿಗೆ ಚಿತ್ರ ಸಂವಹನ ಬಳಸಿ." },
      { en: "Ask for one instruction at a time at home.", kn: "ಮನೆಯಲ್ಲಿ ಒಂದೊಂದೇ ಸೂಚನೆ ಕೇಳಿ." },
    ],
  },
  naming: {
    easy: [
      { en: "Complete 15 Picture Naming cards daily.", kn: "ಪ್ರತಿದಿನ 15 ಚಿತ್ರ ಸಂವಹನ ಕಾರ್ಡ್‌ಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ." },
      { en: "Name 5 objects around your home aloud.", kn: "ಮನೆಯಲ್ಲಿನ 5 ವಸ್ತುಗಳನ್ನು ಗಟ್ಟಿಯಾಗಿ ಹೆಸರಿಸಿ." },
    ],
    hard: [
      { en: "Use the first-letter hint before saying the word.", kn: "ಪದ ಹೇಳುವ ಮೊದಲು ಮೊದಲ ಅಕ್ಷರದ ಸುಳಿವು ಬಳಸಿ." },
      { en: "Stay on one category (fruits, animals) for a whole session.", kn: "ಒಂದು ಸೆಷನ್‌ನಲ್ಲಿ ಒಂದೇ ವರ್ಗದಲ್ಲಿ (ಹಣ್ಣು, ಪ್ರಾಣಿ) ಇರಿ." },
    ],
  },
  oral_motor: {
    easy: [
      { en: "Continue oral-motor exercises 5 minutes a day.", kn: "ದಿನಕ್ಕೆ 5 ನಿಮಿಷ ಮುಖ ಸ್ನಾಯು ವ್ಯಾಯಾಮ ಮುಂದುವರಿಸಿ." },
    ],
    hard: [
      { en: "Do oral-motor exercises twice a day, 3 minutes each.", kn: "ದಿನಕ್ಕೆ ಎರಡು ಬಾರಿ, ತಲಾ 3 ನಿಮಿಷ ಮುಖ ಸ್ನಾಯು ವ್ಯಾಯಾಮ ಮಾಡಿ." },
      { en: "Rest whenever the jaw feels tired.", kn: "ದವಡೆ ಆಯಾಸವಾದಾಗ ವಿಶ್ರಾಂತಿ ಪಡೆಯಿರಿ." },
    ],
  },
  general: {
    easy: [
      { en: "Keep your daily practice streak going.", kn: "ನಿಮ್ಮ ದೈನಂದಿನ ಅಭ್ಯಾಸ ಸರಣಿಯನ್ನು ಮುಂದುವರಿಸಿ." },
    ],
    hard: [
      { en: "Practise 10 minutes a day, split into two short sessions.", kn: "ದಿನಕ್ಕೆ 10 ನಿಮಿಷ, ಎರಡು ಸಣ್ಣ ಸೆಷನ್‌ಗಳಾಗಿ ಅಭ್ಯಾಸ ಮಾಡಿ." },
    ],
  },
};

const REVIEW: Bilingual = {
  en: "Review this with your therapist in your next session.",
  kn: "ಮುಂದಿನ ಸೆಷನ್‌ನಲ್ಲಿ ಇದನ್ನು ನಿಮ್ಮ ಚಿಕಿತ್ಸಕರೊಂದಿಗೆ ಚರ್ಚಿಸಿ.",
};

export function categoryLabel(value: string, lang: Lang): string {
  return THERAPIST_CATEGORIES.find((c) => c.value === value)?.label[lang] ?? value;
}

export interface TemplateOverride {
  tone_en?: string | null;
  tone_kn?: string | null;
  next_steps_en?: string[] | null;
  next_steps_kn?: string[] | null;
  closing_en?: string | null;
  closing_kn?: string | null;
}

function pairs(en?: string[] | null, kn?: string[] | null): Bilingual[] | null {
  const e = (en ?? []).filter((s) => s.trim());
  const k = (kn ?? []).filter((s) => s.trim());
  const len = Math.max(e.length, k.length);
  if (len === 0) return null;
  return Array.from({ length: len }, (_, i) => ({
    en: e[i] ?? k[i] ?? "",
    kn: k[i] ?? e[i] ?? "",
  }));
}

export function buildAssessmentMessage(
  input: AssessmentTemplateInput,
  override?: TemplateOverride | null
): AssessmentMessage {
  const sev = input.severity ?? "Mild";
  const base = TONE[sev] ?? TONE.Mild;
  const tone: Bilingual = {
    en: override?.tone_en?.trim() || base.en,
    kn: override?.tone_kn?.trim() || base.kn,
  };
  const hard = sev === "Moderate" || sev === "Moderately Severe" || sev === "Severe";
  const steps = STEPS[input.category] ?? STEPS.general;
  const custom = pairs(override?.next_steps_en, override?.next_steps_kn);
  const closing: Bilingual = {
    en: override?.closing_en?.trim() || REVIEW.en,
    kn: override?.closing_kn?.trim() || REVIEW.kn,
  };
  const nextSteps = [...(custom ?? (hard ? steps.hard : steps.easy)), closing];

  const scoreLine =
    input.score !== null
      ? {
          en: `Score ${input.score}${input.maxScore ? ` / ${input.maxScore}` : ""} · ${sev}.`,
          kn: `ಅಂಕ ${input.score}${input.maxScore ? ` / ${input.maxScore}` : ""} · ${localizedSeverity(sev, "kn")}.`,
        }
      : { en: `Result: ${sev}.`, kn: `ಫಲಿತಾಂಶ: ${localizedSeverity(sev, "kn")}.` };

  return {
    title: {
      en: `New assessment: ${input.title}`,
      kn: `ಹೊಸ ಮೌಲ್ಯಮಾಪನ: ${input.title}`,
    },
    body: {
      en: `${categoryLabel(input.category, "en")} · ${scoreLine.en} ${tone.en}`,
      kn: `${categoryLabel(input.category, "kn")} · ${scoreLine.kn} ${tone.kn}`,
    },
    nextSteps,
  };
}


export function formatAssessmentNotification(m: AssessmentMessage, lang: Lang) {
  const steps = m.nextSteps.map((s, i) => `${i + 1}. ${s[lang]}`).join("\n");
  return {
    title: m.title[lang],
    body: `${m.body[lang]}\n\n${lang === "kn" ? "ಮುಂದಿನ ಹೆಜ್ಜೆಗಳು" : "Next steps"}:\n${steps}`,
  };
}
