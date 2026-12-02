"""
Standalone vowel-classifier microservice for kannada-speak-aid.

Runs independently of the Express server in backend/server/ — this is a
separate Python process that the frontend calls directly (via the
"Python API Server" option in VowelModelUploadModal.tsx), not something
routed through Express.

Endpoint contract matches what src/lib/vowelPredictor.ts already sends
and expects (see the "custom_api" branch of predictVowelPronunciation):
  Request:  multipart/form-data with fields "file" (wav) and "target_vowel"
  Response: JSON with is_correct, accuracy_score, predicted_vowel,
            feedback_en, feedback_kn (tips_en/tips_kn optional)

Run with:
    uvicorn app:app --host 127.0.0.1 --port 8000
Then in the app's Vowel Model Settings > Python API Server tab, enter:
    http://127.0.0.1:8000/predict-vowel
"""
import shutil
import sys
import tempfile
from pathlib import Path

# Ensure UTF-8 output on Windows console
if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from infer import VowelClassifier

app = FastAPI()

# Loosen for local dev; restrict to your actual frontend origin in production.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

from extract_features import check_audio_activity

_classifier = VowelClassifier()

# ---------------------------------------------------------------------------
# LABEL MAPPING - roman-script model classes (KanDataSet folder names) ->
# Kannada vowel characters used by the frontend's KANNADA_VOWEL_FORMANTS map.
# ---------------------------------------------------------------------------
MODEL_LABEL_TO_KANNADA = {
    "a": "ಅ",
    "aa": "ಆ",
    "aha": "ಅಃ",
    "ai": "ಐ",
    "am": "ಅಂ",
    "au": "ಔ",
    "e": "ಇ",
    "ee": "ಈ",
    "o": "ಒ",
    "oo": "ಓ",
    "ru": "ಋ",
    "u": "ಉ",
    "uu": "ಊ",
    "ye": "ಎ",
    "yee": "ಏ",
}
KANNADA_TO_MODEL_LABEL = {v: k for k, v in MODEL_LABEL_TO_KANNADA.items()}


@app.post("/predict-vowel")
async def predict_vowel(file: UploadFile = File(...), target_vowel: str = Form(...)):
    if target_vowel not in KANNADA_TO_MODEL_LABEL:
        raise HTTPException(
            400,
            f"target_vowel '{target_vowel}' has no confirmed mapping to a "
            f"trained model class yet - see MODEL_LABEL_TO_KANNADA in app.py.",
        )

    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        shutil.copyfileobj(file.file, tmp)
        tmp_path = tmp.name

    try:
        # Check if the audio is silence / no voice
        has_voice = check_audio_activity(tmp_path)
        if not has_voice:
            return {
                "is_correct": False,
                "accuracy_score": 0,
                "predicted_vowel": "",
                "target_vowel": target_vowel,
                "feedback_en": "No speech detected. Please speak clearly into the microphone.",
                "feedback_kn": "ಯಾವುದೇ ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮೈಕ್ರೊಫೋನ್‌ನಲ್ಲಿ ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ.",
                "tips_en": ["Make sure your microphone is not muted.", "Speak closer to the microphone and try again."],
                "tips_kn": ["ಮೈಕ್ರೊಫೋನ್ ಸರಿಯಾಗಿ ಕೆಲಸ ಮಾಡುತ್ತಿದೆಯೇ ಎಂದು ಪರಿಶೀಲಿಸಿ.", "ಮೈಕ್ರೊಫೋನ್‌ಗೆ ಹತ್ತಿರವಾಗಿ ಮಾತನಾಡಿ."],
            }

        pred_label, confidence, all_probs = _classifier.predict(tmp_path)
    except Exception as e:
        raise HTTPException(500, f"Inference failed: {e}")
    finally:
        Path(tmp_path).unlink(missing_ok=True)

    predicted_vowel = MODEL_LABEL_TO_KANNADA.get(pred_label, pred_label)
    is_correct = (predicted_vowel == target_vowel)
    accuracy_score = round(confidence * 100) if is_correct else max(10, round(confidence * 40))

    try:
        top3 = sorted(all_probs.items(), key=lambda x: -x[1])[:3]
        top3_str = ", ".join([f"'{MODEL_LABEL_TO_KANNADA.get(k, k)}': {v*100:.1f}%" for k, v in top3])
        print(f"[Vowel AI Service] Target: '{target_vowel}' | Predicted: '{predicted_vowel}' | Top-3: [{top3_str}] (Correct: {is_correct})")
    except Exception:
        pass

    if is_correct:
        feedback_en = f"Excellent! Correctly pronounced '{target_vowel}' ({confidence*100:.0f}% match)."
        feedback_kn = f"ಅತ್ಯುತ್ತಮ! '{target_vowel}' ಸ್ವರವನ್ನು ಸರಿಯಾಗಿ ಉಚ್ಚರಿಸಿದ್ದೀರಿ ({confidence*100:.0f}% ನಿಖರತೆ)."
        tips_en = ["Great vocal resonance. Keep up the consistent hold!"]
        tips_kn = ["ಉತ್ತಮ ಉಚ್ಚಾರಣೆ. ಇದೇ ರೀತಿ ಅಭ್ಯಾಸ ಮುಂದುವರಿಸಿ!"]
    else:
        feedback_en = f"Detected sound '{predicted_vowel}' instead of target '{target_vowel}'."
        feedback_kn = f"ಗುರಿ ಸ್ವರ '{target_vowel}' ಬದಲಿಗೆ '{predicted_vowel}' ಎಂದು ಕೇಳಿಸುತ್ತಿದೆ."
        tips_en = ["Adjust your tongue placement and mouth opening for this vowel."]
        tips_kn = ["ಈ ಸ್ವರಕ್ಕಾಗಿ ಬಾಯಿಯ ತೆರೆಯುವಿಕೆ ಮತ್ತು ನಾಲಿಗೆಯ ಸ್ಥಾನವನ್ನು ಸರಿಹೊಂದಿಸಿ."]

    return {
        "is_correct": is_correct,
        "accuracy_score": accuracy_score,
        "predicted_vowel": predicted_vowel,
        "target_vowel": target_vowel,
        "feedback_en": feedback_en,
        "feedback_kn": feedback_kn,
        "tips_en": tips_en,
        "tips_kn": tips_kn,
    }


@app.get("/health")
async def health():
    return {"status": "ok", "model_classes": list(MODEL_LABEL_TO_KANNADA.values())}
