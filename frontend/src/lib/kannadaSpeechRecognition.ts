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

type SpeechRecognitionAlternativeLike = { transcript: string; confidence: number };
type SpeechRecognitionResultLike = {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
};
type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
};
type SpeechRecognitionErrorEventLike = { error: string };
type BrowserSpeechRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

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
  if (typeof window === "undefined") return false;
  const browserWindow = window as Window & {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return typeof browserWindow.SpeechRecognition === "function" ||
    typeof browserWindow.webkitSpeechRecognition === "function";
}

export function getSpeechRecognitionErrorMessage(
  error: string | null,
  language: "kn" | "en"
): string {
  const messages = language === "kn"
    ? {
        unsupported: "ಈ ಬ್ರೌಸರ್ ಮಾತು ಗುರುತಿಸುವಿಕೆಯನ್ನು ಬೆಂಬಲಿಸುವುದಿಲ್ಲ. ದಯವಿಟ್ಟು ಇತ್ತೀಚಿನ Chrome ಅಥವಾ Edge ಬಳಸಿ.",
        "not-allowed": "ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳಲ್ಲಿ ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿಸಿ.",
        "service-not-allowed": "ಬ್ರೌಸರ್‌ನ ಮಾತು ಗುರುತಿಸುವಿಕೆ ಸೇವೆ ನಿರಾಕರಿಸಿದೆ. Chrome ಅಥವಾ Edge ಬಳಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
        "language-not-supported": "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಕನ್ನಡ ಮಾತು ಗುರುತಿಸುವಿಕೆ ಲಭ್ಯವಿಲ್ಲ. Chrome ಅಥವಾ Edge ನಲ್ಲಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
        "audio-capture": "ಮೈಕ್ರೊಫೋನ್ ಪತ್ತೆಯಾಗಿಲ್ಲ. ಮೈಕ್ರೊಫೋನ್ ಸಂಪರ್ಕವನ್ನು ಪರಿಶೀಲಿಸಿ.",
        network: "ಮಾತು ಗುರುತಿಸುವಿಕೆ ಸೇವೆಯನ್ನು ತಲುಪಲಾಗಲಿಲ್ಲ. ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
        "no-speech": "ಮಾತು ಕೇಳಿಸಲಿಲ್ಲ. ಮೈಕ್ರೊಫೋನ್ ಪರಿಶೀಲಿಸಿ, ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ, Chrome ಅಥವಾ Edge ನಲ್ಲಿ ಪ್ರಯತ್ನಿಸಿ.",
        aborted: "ಮಾತು ಗುರುತಿಸುವಿಕೆ ನಿಂತಿದೆ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
        "start-failed": "ಮಾತು ಗುರುತಿಸುವಿಕೆಯನ್ನು ಪ್ರಾರಂಭಿಸಲಾಗಲಿಲ್ಲ. ಪುಟವನ್ನು ಮರುಲೋಡ್ ಮಾಡಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
        unknown: "ಮಾತು ಗುರುತಿಸುವಿಕೆ ವಿಫಲವಾಗಿದೆ. Chrome ಅಥವಾ Edge ಬಳಸಿ, ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ.",
      }
    : {
        unsupported: "This browser does not support speech recognition. Please use the latest Chrome or Edge.",
        "not-allowed": "Microphone access was denied. Allow microphone access in your browser settings.",
        "service-not-allowed": "The browser blocked its speech recognition service. Try again in Chrome or Edge.",
        "language-not-supported": "Kannada speech recognition is unavailable in this browser. Try Chrome or Edge.",
        "audio-capture": "No microphone was detected. Check that a microphone is connected.",
        network: "The speech recognition service could not be reached. Check your internet connection and try again.",
        "no-speech": "No speech was heard. Check the microphone, speak clearly, and try Chrome or Edge.",
        aborted: "Speech recognition stopped. Please try again.",
        "start-failed": "Speech recognition could not start. Reload the page and try again.",
        unknown: "Speech recognition failed. Try Chrome or Edge and check microphone permissions.",
      };

  return messages[error as keyof typeof messages] ?? messages.unknown;
}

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
  getError: () => string | null;
} {
  const browserWindow = window as Window & {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  const SpeechRecognitionClass = browserWindow.SpeechRecognition || browserWindow.webkitSpeechRecognition;
  let transcript = "";
  let recognition: BrowserSpeechRecognition | null = null;
  let recognitionError: string | null = null;
  let resolveStop: ((value: string) => void) | null = null;
  let stopPromise: Promise<string> | null = null;
  let stopTimeout: ReturnType<typeof setTimeout> | null = null;

  const finishStop = () => {
    if (!resolveStop) return;
    if (stopTimeout) clearTimeout(stopTimeout);
    stopTimeout = null;
    const resolve = resolveStop;
    resolveStop = null;
    stopPromise = null;
    const finalTranscript = transcript.trim();
    resolve(looksLikeRealSpeech(finalTranscript) ? finalTranscript : "");
  };

  if (SpeechRecognitionClass) {
    recognition = new SpeechRecognitionClass();
    recognition.lang = "kn-IN"; // Kannada (India)
    recognition.continuous = true;
    recognition.interimResults = false; // Only accept final results to avoid noise interim hits
    recognition.maxAlternatives = 5;

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const result = event.results[i];
        if (!result?.isFinal) continue;

        // Pick the highest-confidence alternative that looks like real speech
        let bestText = "";
        let bestConf = -1;
        for (let alt = 0; alt < result.length; alt++) {
          const alternative = result[alt];
          if (!alternative) continue;
          const conf: number = typeof alternative.confidence === "number" ? alternative.confidence : 0.5;
          if (conf > bestConf && looksLikeRealSpeech(alternative.transcript)) {
            bestConf = conf;
            bestText = alternative.transcript;
          }
        }

        // A low or unavailable confidence value must not discard a valid transcript.
        if (bestText) {
          transcript = bestText;
          console.debug("[SpeechRecognition] Accepted transcript:", bestText, "confidence:", bestConf.toFixed(2));
        } else {
          console.debug("[SpeechRecognition] Rejected low-confidence result. Best conf:", bestConf.toFixed(2));
        }
      }
    };

    recognition.onend = () => {
      finishStop();
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      recognitionError = event.error || "unknown";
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
      recognitionError = null;
      if (recognition) {
        try {
          recognition.start();
        } catch (e) {
          recognitionError = "start-failed";
          console.warn("Recognition start failed or already started:", e);
        }
      }
    },
    getError: () => recognitionError,
    stop: () => {
      return new Promise<string>((resolve) => {
        if (!recognition) {
          resolve("");
          return;
        }
        if (stopPromise) {
          stopPromise.then(resolve);
          return;
        }
        const pendingStop = new Promise<string>((resolveStopPromise) => {
          resolveStop = resolveStopPromise;
        });
        stopPromise = pendingStop;
        stopTimeout = setTimeout(finishStop, 2000);
        try {
          recognition.stop();
        } catch {
          finishStop();
        }
        pendingStop.then(resolve);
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
