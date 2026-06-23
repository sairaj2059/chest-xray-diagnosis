import os
import cv2
import numpy as np
import tensorflow as tf
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)  # allow requests from frontend opened as file:// or different port

# ── Config ────────────────────────────────────────────────────────────────────
MODEL_PATH = os.environ.get("MODEL_PATH", "./models/chest_xray_final.keras")
IMG_SIZE   = 224

LABELS = [
    "Atelectasis", "Cardiomegaly", "Consolidation", "Edema",
    "Effusion", "Emphysema", "Fibrosis", "Hernia",
    "Infiltration", "Mass", "Nodule", "Pleural_Thickening",
    "Pneumonia", "Pneumothorax"
]

# Load once at startup — not per request
print(f"Loading model from {MODEL_PATH} ...")
model = tf.keras.models.load_model(MODEL_PATH, compile=False)
print("Model ready.")


# ── Preprocessing — must match training exactly ───────────────────────────────
def preprocess(file_bytes: bytes) -> np.ndarray:
    arr = np.frombuffer(file_bytes, np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_GRAYSCALE)
    if img is None:
        raise ValueError("Could not decode image.")
    img = cv2.resize(img, (IMG_SIZE, IMG_SIZE)).astype(np.float32)
    img = (img - img.mean()) / (img.std() + 1e-8)   # samplewise normalization
    img_rgb = np.stack([img, img, img], axis=-1)     # grayscale → 3-channel
    return img_rgb[np.newaxis]                        # (1, 224, 224, 3)


# ── Routes ────────────────────────────────────────────────────────────────────
@app.route("/health")
def health():
    return jsonify({"status": "ok"})


@app.route("/predict", methods=["POST"])
def predict():
    if "image" not in request.files:
        return jsonify({"error": "No image field in request."}), 400

    file = request.files["image"]
    if file.filename == "":
        return jsonify({"error": "Empty filename."}), 400

    try:
        tensor = preprocess(file.read())
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    probs = model.predict(tensor, verbose=0)[0]  # shape: (14,)

    predictions = sorted(
        [{"label": label, "probability": round(float(prob), 4)}
         for label, prob in zip(LABELS, probs)],
        key=lambda x: x["probability"],
        reverse=True
    )

    # Flag as "No Finding" if all probs are low (threshold: no class > 0.3)
    top_prob = predictions[0]["probability"]
    finding  = top_prob >= 0.3

    return jsonify({
        "predictions": predictions,
        "finding_detected": finding,
        "top_finding": predictions[0]["label"] if finding else "No Finding"
    })


if __name__ == "__main__":
    app.run(debug=False, host="0.0.0.0", port=5000)