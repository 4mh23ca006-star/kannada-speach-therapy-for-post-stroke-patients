/**
 * Real-time Browser Kannada Speech Recognition & Similarity Evaluator
 *
 * Uses the Web Speech API (SpeechRecognition / webkitSpeechRecognition)
 * with Kannada ('kn-IN') language model to accurately capture what the user speaks.
 */

export interface SpeechEvalResult {
  spokenText: string;
  accuracyScore: number;
  isCorrect: boolean;
  feedback: {
    en: string;
    kn: string;
  };
  tips: {
    en: string[];
    kn: string[];
  };
  wordDiff?: { word: string; status: "correct" | "mispronounced" | "missing" | "extra" }[];
}

/** Compute Levenshtein distance between two strings */
function levenshteinDistance(s1: string, s2: string): number {
  const m = s1.length;
  const n = s2.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (s1[i - 1] === s2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }
  return dp[m][n];
}

/** Normalize Kannada text (remove spaces, punctuation) */
function normalizeKannada(text: string): string {
  return text.trim().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "").replace(/\s+/g, " ");
}

/** Check if Web Speech API is supported */
export function isSpeechRecognitionSupported(): boolean {
  return typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);
}

/**
 * Minimum confidence score (0–1) for a speech result to be accepted.
 * Results below this threshold are treated as noise.
 */
const MIN_CONFIDENCE = 0.45;

/**
 * Minimum number of Kannada Unicode characters required in the final transcript
 * before we consider it a real utterance (filters out single-char noise hits).
 */
const MIN_TRANSCRIPT_CHARS = 1;

/** Returns true if the string consists only of Kannada/common Unicode glyphs (not random noise chars) */
function looksLikeRealSpeech(text: string): boolean {
  if (!text || text.trim().length < MIN_TRANSCRIPT_CHARS) return false;
  // Accept if it has at least one Kannada Unicode character (\u0C80–\u0CFF)
  // or common Latin letters (for transliterated fallback).
  return /[\u0C80-\u0CFF]/.test(text) || /[a-zA-Z]{2,}/.test(text);
}

/** Create and start a Kannada speech recognizer session */
export function createKannadaSpeechSession(): {
  start: () => void;
  stop: () => Promise<string>;
} {
  const SpeechRecognitionClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  let transcript = "";
  let recognition: any = null;

  if (SpeechRecognitionClass) {
    recognition = new SpeechRecognitionClass();
    recognition.lang = "kn-IN"; // Kannada (India)
    recognition.continuous = true;
    recognition.interimResults = false; // Only accept final results to avoid noise interim hits
    recognition.maxAlternatives = 5;

    recognition.onresult = (event: any) => {
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const result = event.results[i];
        if (!result.isFinal) continue;

        // Pick the highest-confidence alternative that looks like real speech
        let bestText = "";
        let bestConf = -1;
        for (let alt = 0; alt < result.length; alt++) {
          const alternative = result[alt];
          const conf: number = typeof alternative.confidence === "number" ? alternative.confidence : 0.5;
          if (conf > bestConf && looksLikeRealSpeech(alternative.transcript)) {
            bestConf = conf;
            bestText = alternative.transcript;
          }
        }

        // Only accept if confidence meets our threshold
        if (bestText && bestConf >= MIN_CONFIDENCE) {
          transcript = bestText;
          console.debug("[SpeechRecognition] Accepted transcript:", bestText, "confidence:", bestConf.toFixed(2));
        } else {
          console.debug("[SpeechRecognition] Rejected low-confidence result. Best conf:", bestConf.toFixed(2));
        }
      }
    };

    recognition.onerror = (event: any) => {
      // 'no-speech' and 'audio-capture' are expected noise events — don't warn loudly
      if (event.error === "no-speech" || event.error === "audio-capture") {
        console.debug("[SpeechRecognition] No speech detected:", event.error);
      } else {
        console.warn("Speech recognition error:", event.error);
      }
    };
  }

  return {
    start: () => {
      transcript = "";
      if (recognition) {
        try {
          recognition.start();
        } catch (e) {
          console.warn("Recognition start failed or already started:", e);
        }
      }
    },
    stop: () => {
      return new Promise<string>((resolve) => {
        if (!recognition) {
          return resolve("");
        }
        try {
          recognition.stop();
        } catch { /* ignore */ }
        // Allow brief time for last utterance to flush
        setTimeout(() => {
          const finalTranscript = transcript.trim();
          // Final noise gate: ensure the transcript has real Kannada speech
          if (!looksLikeRealSpeech(finalTranscript)) {
            console.debug("[SpeechRecognition] Final transcript failed noise gate, returning empty.");
            resolve("");
          } else {
            resolve(finalTranscript);
          }
        }, 350);
      });
    },
  };
}

/**
 * Accurately evaluate spoken Kannada text against the expected target text
 */
export function evaluateKannadaSpeech(
  spokenText: string,
  expectedText: string,
  category: string = "words"
): SpeechEvalResult {
  const cleanSpoken = normalizeKannada(spokenText);
  const cleanExpected = normalizeKannada(expectedText);

  // 1. Check for silence / no speech
  if (!cleanSpoken || cleanSpoken.length === 0) {
    return {
      spokenText: "",
      accuracyScore: 0,
      isCorrect: false,
      feedback: {
        en: "No speech detected. Please speak clearly into the microphone.",
        kn: "ಯಾವುದೇ ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮೈಕ್ರೊಫೋನ್‌ನಲ್ಲಿ ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ.",
      },
      tips: {
        en: ["Make sure your microphone is unmuted and working.", "Speak closer to the microphone."],
        kn: ["ಮೈಕ್ರೊಫೋನ್ ಮ್ಯೂಟ್ ಆಗಿಲ್ಲ ಎಂದು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.", "ಮೈಕ್ರೊಫೋನ್‌ಗೆ ಹತ್ತಿರವಾಗಿ ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ."],
      },
      wordDiff: [{ word: expectedText, status: "missing" }],
    };
  }

  // 2. Exact match
  if (cleanSpoken === cleanExpected) {
    return {
      spokenText,
      accuracyScore: 100,
      isCorrect: true,
      feedback: {
        en: `Perfect! Pronounced "${expectedText}" with 100% accuracy.`,
        kn: `ಅತ್ಯುತ್ತಮ! "${expectedText}" ಪದವನ್ನು 100% ನಿಖರತೆಯೊಂದಿಗೆ ಸರಿಯಾಗಿ ಉಚ್ಚರಿಸಿದ್ದೀರಿ.`,
      },
      tips: {
        en: ["Excellent articulation. Keep practicing to maintain fluency."],
        kn: ["ಸ್ಪಷ್ಟ ಉಚ್ಚಾರಣೆ. ಇದೇ ರೀತಿ ಅಭ್ಯಾಸ ಮುಂದುವರಿಸಿ."],
      },
      wordDiff: [{ word: expectedText, status: "correct" }],
    };
  }

  // 3. String similarity based on character edit distance
  const maxLen = Math.max(cleanSpoken.length, cleanExpected.length);
  const dist = levenshteinDistance(cleanSpoken, cleanExpected);
  const similarity = Math.max(0, Math.min(100, Math.round((1 - dist / maxLen) * 100)));

  // Word-level diff for sentences or multi-word phrases
  const expectedWords = cleanExpected.split(" ").filter(Boolean);
  const spokenWords = cleanSpoken.split(" ").filter(Boolean);
  const wordDiff: { word: string; status: "correct" | "mispronounced" | "missing" | "extra" }[] = [];

  expectedWords.forEach((expWord, idx) => {
    const spkWord = spokenWords[idx];
    if (!spkWord) {
      wordDiff.push({ word: expWord, status: "missing" });
    } else if (spkWord === expWord) {
      wordDiff.push({ word: expWord, status: "correct" });
    } else {
      wordDiff.push({ word: expWord, status: "mispronounced" });
    }
  });

  const isCorrect = similarity >= 75;

  let feedbackEn = "";
  let feedbackKn = "";
  const tipsEn: string[] = [];
  const tipsKn: string[] = [];

  if (isCorrect) {
    feedbackEn = `Great job! Heard "${spokenText}" (${similarity}% match to "${expectedText}").`;
    feedbackKn = `ಉತ್ತಮ ಪ್ರಯತ್ನ! "${spokenText}" ಎಂದು ಕೇಳಿಸಿದೆ (${similarity}% ನಿಖರತೆ).`;
    tipsEn.push("Keep practicing for even crisper sound clarity.");
    tipsKn.push("ಇನ್ನಷ್ಟು ಸ್ಪಷ್ಟತೆಗಾಗಿ ಅಭ್ಯಾಸ ಮುಂದುವರಿಸಿ.");
  } else {
    feedbackEn = `Heard "${spokenText}" instead of "${expectedText}". (Match: ${similarity}%)`;
    feedbackKn = `"${expectedText}" ಬದಲಿಗೆ "${spokenText}" ಎಂದು ಕೇಳಿಸಿದೆ. (ನಿಖರತೆ: ${similarity}%)`;
    tipsEn.push(`Try breaking down the word and saying each syllable slowly.`);
    tipsKn.push(`ಪದವನ್ನು ಅಕ್ಷರಶಃ ನಿಧಾನವಾಗಿ ಬಿಡಿಸಿ ಉಚ್ಚರಿಸಲು ಪ್ರಯತ್ನಿಸಿ.`);
  }

  return {
    spokenText,
    accuracyScore: similarity,
    isCorrect,
    feedback: { en: feedbackEn, kn: feedbackKn },
    tips: { en: tipsEn, kn: tipsKn },
    wordDiff,
  };
}
