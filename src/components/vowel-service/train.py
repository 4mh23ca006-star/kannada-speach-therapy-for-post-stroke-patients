"""
Training script for Kannada Vowel Recognition Model.

This script trains a high-accuracy classifier (SVM, MLP Neural Network, Random Forest)
on extracted acoustic MFCC features and exports 'vowel_model.joblib' for real-time inference.

How to Use:
1. Put your recorded .wav audio files in dataset folders:
   KanDataSet/
     ├── a/       (ಅ recordings - e.g. a_01.wav, a_02.wav, ...)
     ├── aa/      (ಆ recordings)
     ├── e/       (ಎ recordings)
     ├── ee/      (ಈ recordings)
     ├── i/       (ಇ recordings)
     ├── o/       (ಒ recordings)
     ├── oo/      (ಊ recordings)
     ├── u/       (ಉ recordings)
     └── ...
2. Run feature extraction:
   python extract_features.py
3. Run this training script:
   python train.py
"""

import os
import numpy as np
import joblib
from sklearn.model_selection import train_test_split, cross_val_score, GridSearchCV
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.svm import SVC
from sklearn.ensemble import RandomForestClassifier
from sklearn.neural_network import MLPClassifier
from sklearn.metrics import classification_report, accuracy_score, confusion_matrix

FEATURES_PATH = "./features.npz"
MODEL_SAVE_PATH = "./vowel_model.joblib"


def train():
    if not os.path.exists(FEATURES_PATH):
        print(f"[Error] '{FEATURES_PATH}' not found!")
        print("Please run 'python extract_features.py' first.")
        return

    print("Loading extracted audio features...")
    data = np.load(FEATURES_PATH)
    X = data["X"]
    y = data["y"]
    classes = data["classes"]

    print(f"Loaded {X.shape[0]} audio samples across {len(classes)} vowel classes.")
    print(f"Classes: {', '.join(classes)}")

    # Encode labels
    label_encoder = LabelEncoder()
    y_encoded = label_encoder.fit_transform(y)

    # Split dataset (80% train, 20% test, stratified)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y_encoded, test_size=0.20, random_state=42, stratify=y_encoded
    )

    # Feature standard scaling
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    print("\nTraining & evaluating models across algorithms...")

    models = {
        "SVM (RBF Kernel)": SVC(kernel="rbf", C=10.0, gamma="scale", probability=True, random_state=42),
        "MLP (Neural Network)": MLPClassifier(hidden_layer_sizes=(128, 64), max_iter=500, activation="relu", random_state=42),
        "Random Forest": RandomForestClassifier(n_estimators=150, max_depth=15, random_state=42)
    }

    best_model_name = ""
    best_accuracy = 0.0
    best_model = None

    for name, clf in models.items():
        clf.fit(X_train_scaled, y_train)
        preds = clf.predict(X_test_scaled)
        acc = accuracy_score(y_test, preds)
        cv_scores = cross_val_score(clf, scaler.transform(X), y_encoded, cv=5)
        print(f"  * {name:25s} | Test Acc: {acc*100:.2f}% | 5-Fold CV: {cv_scores.mean()*100:.2f}% (+/- {cv_scores.std()*100:.2f}%)")

        if cv_scores.mean() > best_accuracy:
            best_accuracy = cv_scores.mean()
            best_model_name = name
            best_model = clf

    print(f"\n>> Best Model Selected: {best_model_name} with {best_accuracy*100:.2f}% accuracy")

    # Detailed evaluation of the winning model
    y_pred = best_model.predict(X_test_scaled)
    print("\nClassification Report:")
    print(classification_report(y_test, y_pred, target_names=label_encoder.classes_))

    # Save model bundle
    bundle = {
        "model": best_model,
        "scaler": scaler,
        "label_encoder": label_encoder,
        "model_name": best_model_name,
        "feature_dim": X.shape[1]
    }

    joblib.dump(bundle, MODEL_SAVE_PATH)
    print(f"\nModel successfully saved to: {MODEL_SAVE_PATH}")
    print("Ready for live inference with FastAPI service.")


if __name__ == "__main__":
    train()
