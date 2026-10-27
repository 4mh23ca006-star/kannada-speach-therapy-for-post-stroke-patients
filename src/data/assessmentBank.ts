export type AssessmentType = "PHQ9" | "GAD7" | "SPEECH";
export type Lang = "en" | "kn";

export interface Bilingual {
  en: string;
  kn: string;
}

export interface AssessmentDef {
  type: AssessmentType;
  title: Bilingual;
  intro: Bilingual;
  questions: Bilingual[];
  options: { value: number; label: Bilingual }[];
}

const FREQ_OPTIONS = [
  { value: 0, label: { en: "Not at all", kn: "ಇಲ್ಲವೇ ಇಲ್ಲ" } },
  { value: 1, label: { en: "Several days", kn: "ಕೆಲವು ದಿನಗಳು" } },
  { value: 2, label: { en: "More than half the days", kn: "ಅರ್ಧಕ್ಕಿಂತ ಹೆಚ್ಚು ದಿನ" } },
  { value: 3, label: { en: "Nearly every day", kn: "ಬಹುತೇಕ ಪ್ರತಿದಿನ" } },
];

const DIFFICULTY_OPTIONS = [
  { value: 0, label: { en: "No difficulty", kn: "ಯಾವುದೇ ತೊಂದರೆ ಇಲ್ಲ" } },
  { value: 1, label: { en: "Mild difficulty", kn: "ಸ್ವಲ್ಪ ತೊಂದರೆ" } },
  { value: 2, label: { en: "Moderate difficulty", kn: "ಮಧ್ಯಮ ತೊಂದರೆ" } },
  { value: 3, label: { en: "Severe difficulty", kn: "ತೀವ್ರ ತೊಂದರೆ" } },
];

export const PHQ9: AssessmentDef = {
  type: "PHQ9",
  title: { en: "PHQ-9 Depression Screen", kn: "PHQ-9 ಖಿನ್ನತೆ ತಪಾಸಣೆ" },
  intro: {
    en: "Over the last 2 weeks, how often have you been bothered by the following?",
    kn: "ಕಳೆದ 2 ವಾರಗಳಲ್ಲಿ, ಈ ಕೆಳಗಿನವುಗಳಿಂದ ನೀವು ಎಷ್ಟು ಬಾರಿ ತೊಂದರೆಗೊಳಗಾಗಿದ್ದೀರಿ?",
  },
  options: FREQ_OPTIONS,
  questions: [
    { en: "Little interest or pleasure in doing things", kn: "ಯಾವುದೇ ಕೆಲಸದಲ್ಲಿ ಆಸಕ್ತಿ ಅಥವಾ ಸಂತೋಷ ಕಡಿಮೆಯಾಗಿರುವುದು" },
    { en: "Feeling down, depressed, or hopeless", kn: "ಬೇಸರ, ಖಿನ್ನತೆ ಅಥವಾ ನಿರಾಶೆ ಅನಿಸುವುದು" },
    { en: "Trouble falling or staying asleep, or sleeping too much", kn: "ನಿದ್ದೆ ಬಾರದಿರುವುದು, ನಿದ್ದೆ ತುಂಡಾಗುವುದು ಅಥವಾ ಅತಿಯಾಗಿ ನಿದ್ರಿಸುವುದು" },
    { en: "Feeling tired or having little energy", kn: "ಆಯಾಸ ಅಥವಾ ಶಕ್ತಿ ಕಡಿಮೆ ಅನಿಸುವುದು" },
    { en: "Poor appetite or overeating", kn: "ಹಸಿವು ಕಡಿಮೆಯಾಗುವುದು ಅಥವಾ ಅತಿಯಾಗಿ ತಿನ್ನುವುದು" },
    { en: "Feeling bad about yourself, or that you are a failure", kn: "ನಿಮ್ಮ ಬಗ್ಗೆ ಕೆಟ್ಟದಾಗಿ ಅನಿಸುವುದು ಅಥವಾ ನೀವು ಸೋತವರು ಎಂಬ ಭಾವನೆ" },
    { en: "Trouble concentrating on things", kn: "ಯಾವುದೇ ವಿಷಯದ ಮೇಲೆ ಗಮನ ಕೇಂದ್ರೀಕರಿಸಲು ತೊಂದರೆ" },
    { en: "Moving or speaking slowly, or being restless", kn: "ನಿಧಾನವಾಗಿ ಚಲಿಸುವುದು/ಮಾತನಾಡುವುದು ಅಥವಾ ಚಡಪಡಿಕೆ" },
    { en: "Thoughts that you would be better off dead, or of hurting yourself", kn: "ಸಾಯುವುದೇ ಒಳ್ಳೆಯದು ಅಥವಾ ನಿಮಗೆ ನೀವೇ ಹಾನಿ ಮಾಡಿಕೊಳ್ಳುವ ಆಲೋಚನೆಗಳು" },
  ],
};

export const GAD7: AssessmentDef = {
  type: "GAD7",
  title: { en: "GAD-7 Anxiety Screen", kn: "GAD-7 ಆತಂಕ ತಪಾಸಣೆ" },
  intro: {
    en: "Over the last 2 weeks, how often have you been bothered by the following?",
    kn: "ಕಳೆದ 2 ವಾರಗಳಲ್ಲಿ, ಈ ಕೆಳಗಿನವುಗಳಿಂದ ನೀವು ಎಷ್ಟು ಬಾರಿ ತೊಂದರೆಗೊಳಗಾಗಿದ್ದೀರಿ?",
  },
  options: FREQ_OPTIONS,
  questions: [
    { en: "Feeling nervous, anxious, or on edge", kn: "ಆತಂಕ, ಗಾಬರಿ ಅಥವಾ ಉದ್ವೇಗ ಅನಿಸುವುದು" },
    { en: "Not being able to stop or control worrying", kn: "ಚಿಂತೆಯನ್ನು ನಿಲ್ಲಿಸಲು ಅಥವಾ ನಿಯಂತ್ರಿಸಲು ಆಗದಿರುವುದು" },
    { en: "Worrying too much about different things", kn: "ಬೇರೆ ಬೇರೆ ವಿಷಯಗಳ ಬಗ್ಗೆ ಅತಿಯಾಗಿ ಚಿಂತಿಸುವುದು" },
    { en: "Trouble relaxing", kn: "ನಿರಾಳವಾಗಿರಲು ತೊಂದರೆ" },
    { en: "Being so restless that it is hard to sit still", kn: "ಸುಮ್ಮನೆ ಕೂರಲಾಗದಷ್ಟು ಚಡಪಡಿಕೆ" },
    { en: "Becoming easily annoyed or irritable", kn: "ಬೇಗನೆ ಸಿಟ್ಟು ಅಥವಾ ಕಿರಿಕಿರಿ ಬರುವುದು" },
    { en: "Feeling afraid as if something awful might happen", kn: "ಏನೋ ಕೆಟ್ಟದ್ದು ಸಂಭವಿಸಬಹುದು ಎಂಬ ಭಯ" },
  ],
};

export const SPEECH_SELF: AssessmentDef = {
  type: "SPEECH",
  title: { en: "Daily Communication Self-Check", kn: "ದೈನಂದಿನ ಸಂವಹನ ಸ್ವಯಂ-ಪರಿಶೀಲನೆ" },
  intro: {
    en: "Think about the last week. How much difficulty did you have with each of these?",
    kn: "ಕಳೆದ ವಾರವನ್ನು ನೆನಪಿಸಿಕೊಳ್ಳಿ. ಈ ಕೆಳಗಿನ ಪ್ರತಿಯೊಂದರಲ್ಲಿ ನಿಮಗೆ ಎಷ್ಟು ತೊಂದರೆ ಆಯಿತು?",
  },
  options: DIFFICULTY_OPTIONS,
  questions: [
    { en: "Saying single words clearly", kn: "ಒಂದೊಂದು ಪದವನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ಹೇಳುವುದು" },
    { en: "Making a full sentence", kn: "ಪೂರ್ಣ ವಾಕ್ಯ ರಚಿಸುವುದು" },
    { en: "Finding the word you want to say", kn: "ಹೇಳಬೇಕಾದ ಪದವನ್ನು ನೆನಪಿಸಿಕೊಳ್ಳುವುದು" },
    { en: "Being understood by family members", kn: "ಮನೆಯವರಿಗೆ ನಿಮ್ಮ ಮಾತು ಅರ್ಥವಾಗುವುದು" },
    { en: "Being understood by strangers", kn: "ಪರಿಚಯವಿಲ್ಲದವರಿಗೆ ನಿಮ್ಮ ಮಾತು ಅರ್ಥವಾಗುವುದು" },
    { en: "Speaking on the phone", kn: "ಫೋನಿನಲ್ಲಿ ಮಾತನಾಡುವುದು" },
    { en: "Tiredness of the mouth or jaw while speaking", kn: "ಮಾತನಾಡುವಾಗ ಬಾಯಿ ಅಥವಾ ದವಡೆ ಆಯಾಸ" },
    { en: "Confidence to start a conversation", kn: "ಸಂಭಾಷಣೆ ಪ್ರಾರಂಭಿಸುವ ಆತ್ಮವಿಶ್ವಾಸ" },
  ],
};

export const ASSESSMENTS: AssessmentDef[] = [PHQ9, GAD7, SPEECH_SELF];

export const SEVERITY_LABELS: Record<string, Bilingual> = {
  Minimal: { en: "Minimal", kn: "ಅತಿ ಕಡಿಮೆ" },
  Mild: { en: "Mild", kn: "ಸೌಮ್ಯ" },
  Moderate: { en: "Moderate", kn: "ಮಧ್ಯಮ" },
  "Moderately Severe": { en: "Moderately Severe", kn: "ಮಧ್ಯಮ-ತೀವ್ರ" },
  Severe: { en: "Severe", kn: "ತೀವ್ರ" },
};

export function severityFor(type: AssessmentType, score: number): string {
  if (type === "PHQ9") {
    if (score <= 4) return "Minimal";
    if (score <= 9) return "Mild";
    if (score <= 14) return "Moderate";
    if (score <= 19) return "Moderately Severe";
    return "Severe";
  }
  if (type === "GAD7") {
    if (score <= 4) return "Minimal";
    if (score <= 9) return "Mild";
    if (score <= 14) return "Moderate";
    return "Severe";
  }
  // SPEECH self-check: 0-24
  if (score <= 5) return "Minimal";
  if (score <= 11) return "Mild";
  if (score <= 17) return "Moderate";
  return "Severe";
}

export function localizedSeverity(sev: string | null, lang: Lang): string {
  if (!sev) return "—";
  return SEVERITY_LABELS[sev]?.[lang] ?? sev;
}

export const ASSESSMENT_TITLES: Record<string, Bilingual> = {
  PHQ9: PHQ9.title,
  GAD7: GAD7.title,
  SPEECH: SPEECH_SELF.title,
};

export const THERAPIST_CATEGORIES: { value: string; label: Bilingual }[] = [
  { value: "articulation", label: { en: "Articulation", kn: "ಉಚ್ಚಾರಣೆ" } },
  { value: "fluency", label: { en: "Fluency", kn: "ಸರಾಗತೆ" } },
  { value: "comprehension", label: { en: "Comprehension", kn: "ಗ್ರಹಿಕೆ" } },
  { value: "naming", label: { en: "Naming", kn: "ಹೆಸರಿಸುವಿಕೆ" } },
  { value: "oral_motor", label: { en: "Oral-motor", kn: "ಮುಖ ಸ್ನಾಯು" } },
  { value: "general", label: { en: "General clinical", kn: "ಸಾಮಾನ್ಯ ಕ್ಲಿನಿಕಲ್" } },
];
