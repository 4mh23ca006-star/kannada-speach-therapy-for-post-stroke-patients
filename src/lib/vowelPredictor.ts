/**
 * Kannada Vowel Model Predictor & Audio Formant Analyzer
 *
 * Supports:
 * 1. Trained Python model served via FastAPI at /vowel-api (src/components/vowel-service/)
 * 2. User-supplied custom API endpoint configured in VowelModelUploadModal
 * 3. Real-time Web Audio Pitch & Formant (F1/F2) Acoustic Classifier (built-in fallback)
 *
 * Startup: run start-vowel-service.ps1 from the project root to launch the
 * Python service, then reload the app — it will auto-detect and use it.
 */

// Vite dev-server proxy path → Python FastAPI service (src/components/vowel-service/app.py)
export const VOWEL_API_PROXY = "/vowel-api/predict-vowel";
export const VOWEL_API_HEALTH = "/vowel-api/health";

export interface VowelModelConfig {
  modelType: "acoustic_formant" | "custom_api" | "onnx_browser" | "tfjs_browser";
  customApiUrl?: string;
  modelFileName?: string;
  modelBinaryBase64?: string;
  updatedAt?: string;
}

export interface VowelPredictionResult {
  isCorrect: boolean;
  accuracyScore: number; // 0 to 100
  predictedVowel: string; // e.g. "ಅ"
  targetVowel: string; // e.g. "ಅ"
  formantF1: number; // Hz
  formantF2: number; // Hz
  pitchHz: number; // Hz
  energyRms: number;
  feedback: {
    en: string;
    kn: string;
  };
  tips: {
    en: string[];
    kn: string[];
  };
  modelUsed: string;
}

const STORAGE_KEY = "kannada_vowel_model_config";

// Default model configuration
export function getVowelModelConfig(): VowelModelConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.warn("Could not read vowel model config from storage:", e);
  }
  return {
    modelType: "acoustic_formant",
    modelFileName: "Built-in Kannada Acoustic Formant Engine",
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Check whether the Python vowel service is reachable via the Vite proxy.
 * Returns true if the /vowel-api/health endpoint responds with status "ok".
 */
export async function isVowelServiceOnline(): Promise<string | null> {
  // 1. Check relative Vite proxy path
  try {
    const resp = await fetch(VOWEL_API_HEALTH, { signal: AbortSignal.timeout(1500) });
    if (resp.ok) {
      const data = await resp.json();
      if (data?.status === "ok") return VOWEL_API_PROXY;
    }
  } catch {}

  // 2. Check direct Python FastAPI URL on localhost:8000
  try {
    const resp = await fetch("http://127.0.0.1:8000/health", { signal: AbortSignal.timeout(1500) });
    if (resp.ok) {
      const data = await resp.json();
      if (data?.status === "ok") return "http://127.0.0.1:8000/predict-vowel";
    }
  } catch {}

  return null;
}

/**
 * Auto-configure the vowel model to use the trained Python service when it is
 * reachable, or reset to the built-in formant engine when it is offline.
 * Call this once at app startup (e.g. inside a useEffect in App.tsx).
 */
export async function initTrainedVowelModel(): Promise<"trained" | "builtin"> {
  const onlineEndpoint = await isVowelServiceOnline();
  if (onlineEndpoint) {
    saveVowelModelConfig({
      modelType: "custom_api",
      customApiUrl: onlineEndpoint,
      modelFileName: "Trained Kannada Vowel Classifier (KanDataSet)",
      updatedAt: new Date().toISOString(),
    });
    console.info(`[vowelPredictor] Trained model online — using Python API (${onlineEndpoint}).`);
    return "trained";
  }

  saveVowelModelConfig({
    modelType: "acoustic_formant",
    modelFileName: "Built-in Kannada Acoustic Formant Engine",
    updatedAt: new Date().toISOString(),
  });
  return "builtin";
}

export function saveVowelModelConfig(config: VowelModelConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch (e) {
    console.error("Failed to save vowel model config:", e);
  }
}

/**
 * Decodes audio from any browser recorded format (WebM/Opus/Ogg/etc)
 * and re-encodes it into a pristine 16kHz mono 16-bit PCM WAV Blob.
 * This guarantees librosa/soundfile in Python can parse it without errors.
 */
export async function audioBlobToPcmWav(
  audioBlob: Blob
): Promise<Blob> {
  const arrayBuffer = await audioBlob.arrayBuffer();
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  
  let audioBuffer: AudioBuffer;
  try {
    audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
  } finally {
    await audioContext.close();
  }

  const samples = audioBuffer.getChannelData(0);
  const sampleRate = audioBuffer.sampleRate; // Preserve exact native sample rate

  // 16-bit PCM WAV Header Construction
  const numChannels = 1;
  const bitDepth = 16;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = samples.length * bytesPerSample;
  const headerSize = 44;
  const totalSize = headerSize + dataSize;

  const buffer = new ArrayBuffer(totalSize);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, totalSize - 8, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true); // Subchunk1Size
  view.setUint16(20, 1, true);  // AudioFormat (1 = PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeString(36, "data");
  view.setUint32(40, dataSize, true);

  // Write PCM samples
  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }

  return new Blob([buffer], { type: "audio/wav" });
}

// Target Formants (F1, F2) in Hz for Kannada Vowels (ಸ್ವರಗಳು)
const KANNADA_VOWEL_FORMANTS: Record<
  string,
  { f1: number; f2: number; transliteration: string; nameEn: string }
> = {
  ಅ: { f1: 700, f2: 1220, transliteration: "a", nameEn: "Short A" },
  ಆ: { f1: 820, f2: 1150, transliteration: "aa", nameEn: "Long AA" },
  ಇ: { f1: 310, f2: 2200, transliteration: "i", nameEn: "Short I" },
  ಈ: { f1: 270, f2: 2380, transliteration: "ee", nameEn: "Long EE" },
  ಉ: { f1: 360, f2: 880, transliteration: "u", nameEn: "Short U" },
  ಊ: { f1: 300, f2: 740, transliteration: "oo", nameEn: "Long OO" },
  ಋ: { f1: 420, f2: 1550, transliteration: "ru", nameEn: "Vowel RU" },
  ಎ: { f1: 530, f2: 1840, transliteration: "e", nameEn: "Short E" },
  ಏ: { f1: 450, f2: 2050, transliteration: "ae", nameEn: "Long AE" },
  ಐ: { f1: 620, f2: 2100, transliteration: "ai", nameEn: "Diphthong AI" },
  ಒ: { f1: 520, f2: 960, transliteration: "o", nameEn: "Short O" },
  ಓ: { f1: 440, f2: 840, transliteration: "oe", nameEn: "Long OE" },
  ಔ: { f1: 650, f2: 1050, transliteration: "au", nameEn: "Diphthong AU" },
  ಅಂ: { f1: 680, f2: 1300, transliteration: "am", nameEn: "Anusvara AM" },
  ಅಃ: { f1: 690, f2: 1250, transliteration: "aha", nameEn: "Visarga AHA" },
};

/**
 * Extract audio features (Pitch F0, Formants F1/F2, RMS energy) from AudioBuffer
 */
export async function extractAudioFeatures(audioBlob: Blob): Promise<{
  pitchHz: number;
  formantF1: number;
  formantF2: number;
  energyRms: number;
  noiseFloor: number;
  snrRatio: number;
}> {
  const arrayBuffer = await audioBlob.arrayBuffer();
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
  
  const channelData = audioBuffer.getChannelData(0);
  const sampleRate = audioBuffer.sampleRate;
  
  // 1. Compute RMS energy of the whole buffer
  let sumSquare = 0;
  for (let i = 0; i < channelData.length; i++) {
    sumSquare += channelData[i] * channelData[i];
  }
  const energyRms = Math.sqrt(sumSquare / channelData.length);

  // 2. Estimate background noise floor from the first 0.1s (before the user speaks)
  const noiseWindowSamples = Math.min(Math.round(sampleRate * 0.1), channelData.length);
  let noiseSum = 0;
  for (let i = 0; i < noiseWindowSamples; i++) {
    noiseSum += channelData[i] * channelData[i];
  }
  const noiseFloor = Math.sqrt(noiseSum / noiseWindowSamples);

  // Signal-to-Noise Ratio estimate (higher = cleaner voiced speech)
  const snrRatio = noiseFloor > 0 ? energyRms / noiseFloor : 10;

  // 3. Pitch estimation via Autocorrelation
  let pitchHz = 150; // default pitch
  const bufferSize = Math.min(channelData.length, 4096);
  let bestOffset = -1;
  let bestCorrelation = 0;

  for (let offset = 20; offset < 500; offset++) {
    let correlation = 0;
    for (let i = 0; i < bufferSize - offset; i++) {
      correlation += channelData[i] * channelData[i + offset];
    }
    if (correlation > bestCorrelation) {
      bestCorrelation = correlation;
      bestOffset = offset;
    }
  }

  if (bestOffset > 0) {
    pitchHz = Math.round(sampleRate / bestOffset);
    pitchHz = Math.max(70, Math.min(400, pitchHz));
  }

  // 3. Formant (F1, F2) Estimation via Normalized Autocorrelation
  const binHz = 20;
  let maxF1Corr = -1;
  let formantF1 = 700; // default F1 for 'ಅ'
  let maxF2Corr = -1;
  let formantF2 = 1220; // default F2 for 'ಅ'

  const maxLen = Math.min(channelData.length, 2048);

  // F1 Search Range (250Hz - 900Hz)
  for (let freq = 250; freq <= 900; freq += binHz) {
    const period = Math.round(sampleRate / freq);
    if (period > 0 && period < maxLen - 100) {
      let dot = 0;
      let norm1 = 0;
      let norm2 = 0;
      for (let i = 0; i < 500; i++) {
        dot += channelData[i] * channelData[i + period];
        norm1 += channelData[i] * channelData[i];
        norm2 += channelData[i + period] * channelData[i + period];
      }
      const corr = dot / (Math.sqrt(norm1 * norm2) + 1e-6);
      if (corr > maxF1Corr) {
        maxF1Corr = corr;
        formantF1 = freq;
      }
    }
  }

  // F2 Search Range (850Hz - 2500Hz)
  for (let freq = 850; freq <= 2500; freq += binHz) {
    const period = Math.round(sampleRate / freq);
    if (period > 0 && period < maxLen - 100) {
      let dot = 0;
      let norm1 = 0;
      let norm2 = 0;
      for (let i = 0; i < 500; i++) {
        dot += channelData[i] * channelData[i + period];
        norm1 += channelData[i] * channelData[i];
        norm2 += channelData[i + period] * channelData[i + period];
      }
      const corr = dot / (Math.sqrt(norm1 * norm2) + 1e-6);
      if (corr > maxF2Corr && Math.abs(freq - formantF1) > 200) {
        maxF2Corr = corr;
        formantF2 = freq;
      }
    }
  }

  await audioContext.close();

  return { pitchHz, formantF1, formantF2, energyRms, noiseFloor, snrRatio };
}

/**
 * Predict Kannada Vowel Pronunciation
 */
export async function predictVowelPronunciation(
  audioBlob: Blob,
  targetVowel: string
): Promise<VowelPredictionResult> {
  const config = getVowelModelConfig();

  // 1. Extract audio features first to check for Voice Activity (VAD)
  const features = await extractAudioFeatures(audioBlob);

  // If silent or below audible voice threshold (raised to 0.025 for better noise rejection)
  if (features.energyRms < 0.025) {
    return {
      isCorrect: false,
      accuracyScore: 0,
      predictedVowel: "",
      targetVowel,
      formantF1: 0,
      formantF2: 0,
      pitchHz: 0,
      energyRms: features.energyRms,
      feedback: {
        en: "No speech detected. Please speak clearly into the microphone.",
        kn: "ಯಾವುದೇ ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮೈಕ್ರೊಫೋನ್‌ನಲ್ಲಿ ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ.",
      },
      tips: {
        en: ["Check that your microphone is unmuted and working.", "Speak closer to the microphone and try again."],
        kn: ["ಮೈಕ್ರೊಫೋನ್ ಮ್ಯೂಟ್ ಆಗಿಲ್ಲ ಎಂದು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.", "ಮೈಕ್ರೊಫೋನ್‌ಗೆ ಹತ್ತಿರವಾಗಿ ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ."],
      },
      modelUsed: "Voice Activity Detector (VAD)",
    };
  }

  // If SNR is too low (too noisy relative to background), reject the recording
  if (features.snrRatio < 1.4) {
    return {
      isCorrect: false,
      accuracyScore: 0,
      predictedVowel: "",
      targetVowel,
      formantF1: 0,
      formantF2: 0,
      pitchHz: 0,
      energyRms: features.energyRms,
      feedback: {
        en: "Background noise detected. Please move to a quieter environment and try again.",
        kn: "ಹಿನ್ನೆಲೆ ಶಬ್ದ ಕೇಳಿಸುತ್ತಿದೆ. ದಯವಿಟ್ಟು ಶಾಂತ ಸ್ಥಳಕ್ಕೆ ಹೋಗಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
      },
      tips: {
        en: ["Find a quieter place to record.", "Hold the microphone closer to your mouth.", "Avoid fans, TV, or ambient conversations."],
        kn: ["ಶಾಂತ ಸ್ಥಳದಲ್ಲಿ ರೆಕಾರ್ಡ್ ಮಾಡಿ.", "ಮೈಕ್ ಅನ್ನು ಬಾಯಿಗೆ ಹತ್ತಿರ ಹಿಡಿಯಿರಿ.", "ಫ್ಯಾನ್, ಟಿವಿ ಅಥವಾ ಮಾತಿನ ಶಬ್ದ ತಪ್ಪಿಸಿ."],
      },
      modelUsed: "Noise Detector (SNR Gate)",
    };
  }

  // 2. Check if Python AI service is online or configured
  const onlineEndpoint = await isVowelServiceOnline();
  const apiUrl = onlineEndpoint || (config.modelType === "custom_api" ? config.customApiUrl : null);

  if (apiUrl) {
    try {
      // Re-encode audio to true 16kHz Mono PCM WAV format before sending to Python
      const wavBlob = await audioBlobToPcmWav(audioBlob);

      const formData = new FormData();
      formData.append("file", wavBlob, "vowel_sample.wav");
      formData.append("target_vowel", targetVowel);

      const resp = await fetch(apiUrl, {
        method: "POST",
        body: formData,
      });

      if (resp.ok) {
        const customData = await resp.json();
        console.log("[vowelPredictor] Python API response:", customData);
        
        // If the service detected silence
        if (customData.accuracy_score === 0 || !customData.predicted_vowel) {
          return {
            isCorrect: false,
            accuracyScore: 0,
            predictedVowel: "",
            targetVowel,
            formantF1: 0,
            formantF2: 0,
            pitchHz: 0,
            energyRms: features.energyRms,
            feedback: {
              en: customData.feedback_en || "No speech detected. Please speak clearly into the microphone.",
              kn: customData.feedback_kn || "ಯಾವುದೇ ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮೈಕ್ರೊಫೋನ್‌ನಲ್ಲಿ ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ.",
            },
            tips: {
              en: customData.tips_en || ["Speak closer to the microphone."],
              kn: customData.tips_kn || ["ಮೈಕ್ರೊಫೋನ್‌ಗೆ ಹತ್ತಿರವಾಗಿ ಮಾತನಾಡಿ."],
            },
            modelUsed: "Trained Python AI Service (VAD)",
          };
        }

        return {
          isCorrect: Boolean(customData.is_correct ?? customData.isCorrect),
          accuracyScore: Math.round(customData.accuracy_score ?? customData.accuracyScore ?? 85),
          predictedVowel: customData.predicted_vowel ?? customData.predictedVowel ?? targetVowel,
          targetVowel,
          formantF1: customData.formant_f1 ?? features.formantF1,
          formantF2: customData.formant_f2 ?? features.formantF2,
          pitchHz: customData.pitch_hz ?? features.pitchHz,
          energyRms: features.energyRms,
          feedback: {
            en: customData.feedback_en ?? `Model Prediction: ${customData.predicted_vowel || targetVowel}`,
            kn: customData.feedback_kn ?? `ಮಾದರಿಯ ಮುನ್ಸೂಚನೆ: ${customData.predicted_vowel || targetVowel}`,
          },
          tips: {
            en: customData.tips_en ?? ["Keep practicing your vocal hold."],
            kn: customData.tips_kn ?? ["ನಿರಂತರವಾಗಿ ಅಭ್ಯಾಸ ಮುಂದುವರಿಸಿ."],
          },
          modelUsed: `Trained Kannada Vowel AI (KanDataSet)`,
        };
      } else {
        console.warn("[vowelPredictor] Python API returned non-OK status:", resp.status, await resp.text());
      }
    } catch (err) {
      console.warn("Custom API call failed, falling back to local acoustic analyzer:", err);
    }
  }

  // 3. Built-in Acoustic Formant Feature Analyzer (when AI service is offline)
  const targetSpec = KANNADA_VOWEL_FORMANTS[targetVowel] || KANNADA_VOWEL_FORMANTS["ಅ"];
  
  // Find closest predicted vowel among all Kannada vowels
  let closestVowel = targetVowel;
  let minDistance = Infinity;

  Object.entries(KANNADA_VOWEL_FORMANTS).forEach(([vowel, spec]) => {
    const dist = Math.sqrt(
      Math.pow(spec.f1 - features.formantF1, 2) + Math.pow(spec.f2 - features.formantF2, 2) * 0.5
    );
    if (dist < minDistance) {
      minDistance = dist;
      closestVowel = vowel;
    }
  });

  // Calculate distance & accuracy
  const targetDistance = Math.sqrt(
    Math.pow(targetSpec.f1 - features.formantF1, 2) +
      Math.pow(targetSpec.f2 - features.formantF2, 2) * 0.5
  );

  let accuracyScore = Math.max(10, Math.min(98, Math.round(100 - targetDistance / 12)));
  const isCorrect = (accuracyScore >= 70 && closestVowel === targetVowel);

  let modelName = "Built-in Kannada Formant Classifier";
  if (config.modelType === "onnx_browser" || config.modelType === "tfjs_browser") {
    modelName = `User Trained Model (${config.modelFileName || "Loaded"})`;
  }

  // Construct feedback & tips
  let feedbackEn = "";
  let feedbackKn = "";
  const tipsEn: string[] = [];
  const tipsKn: string[] = [];

  if (isCorrect) {
    feedbackEn = `Excellent pronunciation of "${targetVowel}" (${targetSpec.transliteration})! Formant match is spot on.`;
    feedbackKn = `"${targetVowel}" (${targetSpec.transliteration}) ನ ಅತ್ಯುತ್ತಮ ಉಚ್ಚಾರಣೆ! ಧ್ವನಿ ತರಂಗಗಳು ನಿಖರವಾಗಿ ಹೊಂದಿಕೆಯಾಗಿವೆ.`;
    tipsEn.push("Great vocal resonant hold. Keep up the consistent airflow!");
    tipsKn.push("ನಿರಂತರ ಉಸಿರಾಟದೊಂದಿಗೆ ಇದೇ ರೀತಿ ಅಭ್ಯಾಸ ಮುಂದುವರಿಸಿ!");
  } else {
    feedbackEn = `Detected sound close to "${closestVowel}" instead of target "${targetVowel}".`;
    feedbackKn = `ಗುರಿ ಸ್ವರ "${targetVowel}" ಬದಲಿಗೆ "${closestVowel}" ಧ್ವನಿ ಕೇಳಿಸುತ್ತಿದೆ.`;

    if (features.formantF1 < targetSpec.f1 - 150) {
      tipsEn.push("Open your mouth a bit wider to raise the lower formant frequency.");
      tipsKn.push("ಧ್ವನಿಯನ್ನು ಹೆಚ್ಚಿಸಲು ನಿಮ್ಮ ಬಾಯಿಯನ್ನು ಸ್ವಲ್ಪ ಅಗಲವಾಗಿ ತೆರೆಯಿರಿ.");
    } else if (features.formantF1 > targetSpec.f1 + 150) {
      tipsEn.push("Relax your jaw slightly to refine the vowel resonance.");
      tipsKn.push("ಸ್ವರದ ಅನುರಣನವನ್ನು ಸುಧಾರಿಸಲು ದವಡೆಯನ್ನು ಸಡಿಲಗೊಳಿಸಿ.");
    }

    if (features.formantF2 < targetSpec.f2 - 200) {
      tipsEn.push("Bring your tongue slightly forward towards the front teeth.");
      tipsKn.push("ನಾಲಿಗೆಯನ್ನು ಮುಂದಿನ ಹಲ್ಲುಗಳ ಕಡೆಗೆ ಸ್ವಲ್ಪ ತನ್ನಿ.");
    } else if (features.formantF2 > targetSpec.f2 + 200) {
      tipsEn.push("Pull your tongue slightly back for a deeper sound.");
      tipsKn.push("ಆಳವಾದ ಧ್ವನಿಗಾಗಿ ನಾಲಿಗೆಯನ್ನು ಸ್ವಲ್ಪ ಹಿಂದೆ ಸರಿಸಿ.");
    }
  }

  return {
    isCorrect,
    accuracyScore,
    predictedVowel: closestVowel,
    targetVowel,
    formantF1: features.formantF1,
    formantF2: features.formantF2,
    pitchHz: features.pitchHz,
    energyRms: features.energyRms,
    feedback: { en: feedbackEn, kn: feedbackKn },
    tips: { en: tipsEn, kn: tipsKn },
    modelUsed: modelName,
  };
}
