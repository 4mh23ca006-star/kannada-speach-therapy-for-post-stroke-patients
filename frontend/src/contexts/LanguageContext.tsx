import React, { createContext, useContext, useState, useCallback, ReactNode } from "react";

type Language = "en" | "kn";

const translations: Record<string, Record<Language, string>> = {
  // Home
  "home.title": { en: "Kannada Speech Therapy", kn: "ಕನ್ನಡ ಮಾತು ಚಿಕಿತ್ಸೆ" },
  "home.subtitle": { en: "AI-powered speech recovery for post-stroke patients", kn: "ಪಾರ್ಶ್ವವಾಯು ರೋಗಿಗಳಿಗೆ AI ಆಧಾರಿತ ಮಾತು ಚೇತರಿಕೆ" },
  "home.patient": { en: "I am a Patient", kn: "ನಾನು ರೋಗಿ" },
  "home.therapist": { en: "I am a Therapist", kn: "ನಾನು ಚಿಕಿತ್ಸಕ" },
  "home.description": { en: "Practice Kannada sounds, words, and sentences with real-time AI feedback to rebuild your speech skills.", kn: "ನಿಮ್ಮ ಮಾತಿನ ಕೌಶಲ್ಯಗಳನ್ನು ಮರುನಿರ್ಮಿಸಲು ನೈಜ-ಸಮಯ AI ಪ್ರತಿಕ್ರಿಯೆಯೊಂದಿಗೆ ಕನ್ನಡ ಶಬ್ದಗಳು, ಪದಗಳು ಮತ್ತು ವಾಕ್ಯಗಳನ್ನು ಅಭ್ಯಾಸ ಮಾಡಿ." },

  // Auth
  "auth.login": { en: "Log In", kn: "ಲಾಗ್ ಇನ್" },
  "auth.signup": { en: "Sign Up", kn: "ಸೈನ್ ಅಪ್" },
  "auth.email": { en: "Email", kn: "ಇಮೇಲ್" },
  "auth.password": { en: "Password", kn: "ಪಾಸ್‌ವರ್ಡ್" },
  "auth.name": { en: "Full Name", kn: "ಪೂರ್ಣ ಹೆಸರು" },
  "auth.age": { en: "Age", kn: "ವಯಸ್ಸು" },
  "auth.condition": { en: "Condition", kn: "ಸ್ಥಿತಿ" },
  "auth.role": { en: "I am a", kn: "ನಾನು" },
  "auth.patient": { en: "Patient", kn: "ರೋಗಿ" },
  "auth.therapist": { en: "Therapist", kn: "ಚಿಕಿತ್ಸಕ" },
  "auth.noAccount": { en: "Don't have an account?", kn: "ಖಾತೆ ಇಲ್ಲವೇ?" },
  "auth.hasAccount": { en: "Already have an account?", kn: "ಈಗಾಗಲೇ ಖಾತೆ ಇದೆಯೇ?" },
  "auth.logout": { en: "Log Out", kn: "ಲಾಗ್ ಔಟ್" },

  // Nav
  "nav.home": { en: "Home", kn: "ಮುಖಪುಟ" },
  "nav.dashboard": { en: "Dashboard", kn: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್" },
  "nav.progress": { en: "My Progress", kn: "ನನ್ನ ಪ್ರಗತಿ" },
  "nav.language": { en: "ಕನ್ನಡ", kn: "English" },

  // Categories
  "cat.vowels": { en: "Vowels", kn: "ಸ್ವರಗಳು" },
  "cat.consonants": { en: "Consonants", kn: "ವ್ಯಂಜನಗಳು" },
  "cat.words": { en: "Words", kn: "ಪದಗಳು" },
  "cat.sentences": { en: "Sentences", kn: "ವಾಕ್ಯಗಳು" },
  "cat.vowels.desc": { en: "Practice basic Kannada vowel sounds", kn: "ಮೂಲ ಕನ್ನಡ ಸ್ವರ ಶಬ್ದಗಳ ಅಭ್ಯಾಸ" },
  "cat.consonants.desc": { en: "Master Kannada consonant pronunciation", kn: "ಕನ್ನಡ ವ್ಯಂಜನ ಉಚ್ಚಾರಣೆಯಲ್ಲಿ ಪ್ರಾವೀಣ್ಯತೆ" },
  "cat.words.desc": { en: "Practice common Kannada words", kn: "ಸಾಮಾನ್ಯ ಕನ್ನಡ ಪದಗಳ ಅಭ್ಯಾಸ" },
  "cat.sentences.desc": { en: "Build full Kannada sentences", kn: "ಪೂರ್ಣ ಕನ್ನಡ ವಾಕ್ಯಗಳ ರಚನೆ" },

  // Exercise
  "exercise.speak": { en: "Tap to Speak", kn: "ಮಾತನಾಡಲು ಒತ್ತಿ" },
  "exercise.stop": { en: "Stop Recording", kn: "ರೆಕಾರ್ಡಿಂಗ್ ನಿಲ್ಲಿಸಿ" },
  "exercise.recording": { en: "Recording...", kn: "ರೆಕಾರ್ಡ್ ಆಗುತ್ತಿದೆ..." },
  "exercise.analyzing": { en: "Analyzing your speech...", kn: "ನಿಮ್ಮ ಮಾತನ್ನು ವಿಶ್ಲೇಷಿಸಲಾಗುತ್ತಿದೆ..." },
  "exercise.tryAgain": { en: "Try Again", kn: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ" },
  "exercise.next": { en: "Continue to Next →", kn: "ಮುಂದಿನದಕ್ಕೆ →" },
  "exercise.score": { en: "Your Score", kn: "ನಿಮ್ಮ ಅಂಕ" },
  "exercise.feedback": { en: "Feedback", kn: "ಪ್ರತಿಕ್ರಿಯೆ" },
  "exercise.tips": { en: "Tips to Improve", kn: "ಸುಧಾರಿಸಲು ಸಲಹೆಗಳು" },
  "exercise.great": { en: "Great job! 🏆", kn: "ಅದ್ಭುತ ಕೆಲಸ! 🏆" },
  "exercise.transliteration": { en: "Transliteration", kn: "ಲಿಪ್ಯಂತರ" },
  "exercise.meaning": { en: "Meaning", kn: "ಅರ್ಥ" },
  "exercise.tryAgainBanner": { en: "Let's try that again", kn: "ಮತ್ತೊಮ್ಮೆ ಪ್ರಯತ್ನಿಸೋಣ" },
  "exercise.weHeard": { en: "We heard", kn: "ನಾವು ಕೇಳಿದ್ದು" },
  "exercise.wordsStartingWith": { en: "Words starting with", kn: "ನಿಂದ ಪ್ರಾರಂಭವಾಗುವ ಪದಗಳು" },
  "exercise.categoryComplete": { en: "Category Complete!", kn: "ವರ್ಗ ಪೂರ್ಣಗೊಂಡಿದೆ!" },
  "exercise.categoryCompleteDesc": { en: "Wonderful! You've finished every exercise in this category.", kn: "ಅದ್ಭುತ! ನೀವು ಈ ವರ್ಗದ ಎಲ್ಲ ಅಭ್ಯಾಸಗಳನ್ನು ಮುಗಿಸಿದ್ದೀರಿ." },
  "exercise.nextCategory": { en: "Continue to next category", kn: "ಮುಂದಿನ ವರ್ಗಕ್ಕೆ ಮುಂದುವರಿಯಿರಿ" },
  "exercise.allMastered": { en: "All Categories Mastered! 🎉", kn: "ಎಲ್ಲ ವರ್ಗಗಳು ಪೂರ್ಣಗೊಂಡಿವೆ! 🎉" },
  "exercise.allMasteredDesc": { en: "Amazing work — you've completed Vowels, Consonants, Words and Sentences. Keep practicing on the dashboard!", kn: "ಅದ್ಭುತ ಕೆಲಸ — ನೀವು ಸ್ವರಗಳು, ವ್ಯಂಜನಗಳು, ಪದಗಳು ಮತ್ತು ವಾಕ್ಯಗಳನ್ನು ಮುಗಿಸಿದ್ದೀರಿ. ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಲ್ಲಿ ಅಭ್ಯಾಸ ಮುಂದುವರಿಸಿ!" },
  "exercise.backToDashboard": { en: "Back to Dashboard", kn: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗೆ ಹಿಂತಿರುಗಿ" },

  // Progress
  "progress.title": { en: "Your Progress", kn: "ನಿಮ್ಮ ಪ್ರಗತಿ" },
  "progress.totalSessions": { en: "Total Sessions", kn: "ಒಟ್ಟು ಅವಧಿಗಳು" },
  "progress.totalAttempts": { en: "Total Attempts", kn: "ಒಟ್ಟು ಪ್ರಯತ್ನಗಳು" },
  "progress.avgScore": { en: "Average Score", kn: "ಸರಾಸರಿ ಅಂಕ" },
  "progress.weeklyScores": { en: "Weekly Score Trend", kn: "ಸಾಪ್ತಾಹಿಕ ಅಂಕ ಪ್ರವೃತ್ತಿ" },
  "progress.byCategory": { en: "Scores by Category", kn: "ವರ್ಗದ ಪ್ರಕಾರ ಅಂಕಗಳು" },

  // Therapist
  "therapist.title": { en: "Therapist Dashboard", kn: "ಚಿಕಿತ್ಸಕ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್" },
  "therapist.patients": { en: "Your Patients", kn: "ನಿಮ್ಮ ರೋಗಿಗಳು" },
  "therapist.sessions": { en: "Sessions", kn: "ಅವಧಿಗಳು" },
  "therapist.lastSeen": { en: "Last seen", kn: "ಕೊನೆಯ ಭೇಟಿ" },
  "therapist.viewDetails": { en: "View Details", kn: "ವಿವರಗಳನ್ನು ನೋಡಿ" },

  // Clinical
  "nav.appointments": { en: "Appointments", kn: "ಭೇಟಿಗಳು" },
  "nav.myAppointments": { en: "My Appointments", kn: "ನನ್ನ ಭೇಟಿಗಳು" },
  "nav.messages": { en: "Messages", kn: "ಸಂದೇಶಗಳು" },
  "nav.assessments": { en: "Assessments", kn: "ಮೌಲ್ಯಮಾಪನ" },
  "nav.schedule": { en: "Schedule", kn: "ವೇಳಾಪಟ್ಟಿ" },
  "nav.records": { en: "Records", kn: "ದಾಖಲೆಗಳು" },
  "nav.notes": { en: "Notes", kn: "ಟಿಪ್ಪಣಿಗಳು" },
  "nav.history": { en: "Activity", kn: "ಚಟುವಟಿಕೆ" },
  "tab.overview": { en: "Overview", kn: "ಅವಲೋಕನ" },

  // Common
  "common.back": { en: "Back", kn: "ಹಿಂದೆ" },
  "common.loading": { en: "Loading...", kn: "ಲೋಡ್ ಆಗುತ್ತಿದೆ..." },
  "common.error": { en: "Something went wrong", kn: "ಏನೋ ತಪ್ಪಾಗಿದೆ" },
  "common.noData": { en: "No data yet", kn: "ಇನ್ನೂ ಡೇಟಾ ಇಲ್ಲ" },
  "common.beginner": { en: "Beginner", kn: "ಆರಂಭಿಕ" },
  "common.intermediate": { en: "Intermediate", kn: "ಮಧ್ಯಮ" },
  "common.advanced": { en: "Advanced", kn: "ಮುಂದುವರಿದ" },
};

interface LanguageContextType {
  language: Language;
  toggleLanguage: () => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(
    () => (localStorage.getItem("kst-lang") as Language) || "en"
  );

  const toggleLanguage = useCallback(() => {
    setLanguage((prev) => {
      const next = prev === "en" ? "kn" : "en";
      localStorage.setItem("kst-lang", next);
      return next;
    });
  }, []);

  const t = useCallback(
    (key: string) => translations[key]?.[language] ?? key,
    [language]
  );

  return (
    <LanguageContext.Provider value={{ language, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
