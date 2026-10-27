"""
Inference wrapper for the trained vowel classifier.

Usage:
    from infer import VowelClassifier
    clf = VowelClassifier()
    label, confidence, all_probs = clf.predict("/path/to/some_clip.wav")

Designed to be imported once (loads the model a single time) and reused
across requests in a FastAPI app — instantiate VowelClassifier() at
server startup, not per-request.
"""
import joblib
import numpy as np

from extract_features import extract_features

MODEL_PATH = "./vowel_model.joblib"


class VowelClassifier:
    def __init__(self, model_path: str = MODEL_PATH):
        bundle = joblib.load(model_path)
        self.model = bundle["model"]
        self.scaler = bundle["scaler"]
        self.label_encoder = bundle["label_encoder"]
        self.model_name = bundle["model_name"]

    def predict(self, wav_path: str):
        """Returns (predicted_label, confidence, {label: prob, ...})."""
        feats = extract_features(wav_path).reshape(1, -1)
        feats_s = self.scaler.transform(feats)

        if hasattr(self.model, "predict_proba"):
            probs = self.model.predict_proba(feats_s)[0]
        else:
            # fallback if a model without predict_proba is ever swapped in
            pred_idx = self.model.predict(feats_s)[0]
            probs = np.zeros(len(self.label_encoder.classes_))
            probs[pred_idx] = 1.0

        pred_idx = int(np.argmax(probs))
        label = self.label_encoder.inverse_transform([pred_idx])[0]
        confidence = float(probs[pred_idx])
        all_probs = {
            cls: float(p) for cls, p in zip(self.label_encoder.classes_, probs)
        }
        return label, confidence, all_probs


if __name__ == "__main__":
    import sys

    clf = VowelClassifier()
    test_path = sys.argv[1] if len(sys.argv) > 1 else (
        "/home/claude/kan_extract/KannadaLettersRecognition_MachineLearning/"
        "KanDataSet/aa/aa77.wav"
    )
    label, conf, probs = clf.predict(test_path)
    print(f"Predicted: {label}  (confidence {conf:.3f})")
    top3 = sorted(probs.items(), key=lambda x: -x[1])[:3]
    print("Top-3:", top3)
