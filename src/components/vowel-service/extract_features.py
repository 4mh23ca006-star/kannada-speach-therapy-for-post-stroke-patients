"""
Extract features from the KanDataSet isolated-vowel recordings and save
them as a single .npz array, so training/inference don't need to re-run
librosa over 1,500 files every time.

Feature per clip: 13 MFCCs + delta + delta-delta, each mean+std pooled
across time -> 13*3*2 = 78-dim feature vector per clip.
This pooled-statistics representation is standard for short isolated-word
classification with classical ML models (SVM / RandomForest / MLP).
"""
import glob
import os

import librosa
import numpy as np

DATASET_DIR = "./KanDataSet"  # only needed if you re-run feature extraction/training
SR = 16000
N_MFCC = 13
OUT_PATH = "./features.npz"


def check_audio_activity(wav_path: str, min_rms: float = 0.012, min_peak: float = 0.035) -> bool:
    """Returns False if audio is silence, room background noise, or too quiet."""
    try:
        y, sr = librosa.load(wav_path, sr=SR, mono=True)
        if len(y) == 0:
            return False
        rms = float(np.sqrt(np.mean(y**2)))
        peak = float(np.max(np.abs(y)))
        return (rms >= min_rms and peak >= min_peak)
    except Exception:
        return False


def extract_features(wav_path: str) -> np.ndarray:
    y, sr = librosa.load(wav_path, sr=SR, mono=True)
    # Trim leading/trailing silence - isolated recordings often have padding
    y, _ = librosa.effects.trim(y, top_db=25)
    if len(y) < 400:  # guard against over-trimming near-silent clips
        y, sr = librosa.load(wav_path, sr=SR, mono=True)

    # Normalize peak volume so gain variations between mic & dataset clips don't skew MFCCs
    max_val = float(np.max(np.abs(y)))
    if max_val > 0:
        y = y / max_val

    # Apply pre-emphasis filter to balance formants and eliminate low-frequency microphone rumble
    y = librosa.effects.preemphasis(y, coef=0.97)

    # Extract MFCCs ignoring sub-100Hz rumble
    mfcc = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=N_MFCC, fmin=100.0)
    delta = librosa.feature.delta(mfcc)
    delta2 = librosa.feature.delta(mfcc, order=2)

    feats = []
    for block in (mfcc, delta, delta2):
        feats.append(block.mean(axis=1))
        feats.append(block.std(axis=1))
    return np.concatenate(feats)  # shape (78,)


def build_dataset():
    classes = sorted([d for d in os.listdir(DATASET_DIR) if os.path.isdir(os.path.join(DATASET_DIR, d))])
    X, y_labels, filenames = [], [], []

    print(f"Starting feature extraction from {len(classes)} classes in '{DATASET_DIR}'...")

    for i, label in enumerate(classes, 1):
        class_dir = os.path.join(DATASET_DIR, label)
        wavs = sorted(glob.glob(os.path.join(class_dir, "*.wav")))
        count = 0
        for wav_path in wavs:
            try:
                feats = extract_features(wav_path)
                X.append(feats)
                y_labels.append(label)
                filenames.append(os.path.basename(wav_path))
                count += 1
            except Exception as e:
                print(f"  skipped {wav_path}: {e}")
                continue
        print(f"  [{i}/{len(classes)}] Extracted {count} clips for class '{label}'")

    X = np.array(X, dtype=np.float32)
    y_labels = np.array(y_labels)
    filenames = np.array(filenames)
    print(f"\nExtracted {X.shape[0]} total clips, {X.shape[1]}-dim features, {len(classes)} classes.")
    np.savez(OUT_PATH, X=X, y=y_labels, filenames=filenames, classes=np.array(classes))
    print(f"Saved features to {OUT_PATH}")


if __name__ == "__main__":
    build_dataset()
