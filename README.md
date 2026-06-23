# Chest X-Ray Diagnosis

Multi-label pathology detection across 14 conditions using DenseNet121 on NIH ChestX-ray14.

## Architecture

```
Input X-Ray → Flask API (/predict) → DenseNet121 → 14 probability scores → Frontend UI
```

## Project Structure

```
chest-xray-diagnosis/
├── train.ipynb          # Kaggle training notebook
├── backend/
│   ├── app.py           # Flask inference server
│   └── requirements.txt
├── frontend/
│   ├── index.html       # Upload + results UI
│   ├── style.css
│   └── script.js
└── assets/
    └── .gitkeep
```

## Running Locally

**1. Train or download the model**

Train on Kaggle using `train.ipynb`, then download `chest_xray_final.h5` from the output.

**2. Start the backend**

```bash
cd backend
pip install -r requirements.txt
mkdir models && mv /path/to/chest_xray_final.h5 models/
python app.py
```

Server starts at `http://localhost:5000`.

**3. Open the frontend**

Open `frontend/index.html` directly in your browser — no build step needed.

**4. Use it**

Upload a frontal chest X-ray (.png or .jpg) and click **Run Diagnosis**.

## Pathology Classes (14)

Atelectasis · Cardiomegaly · Consolidation · Edema · Effusion · Emphysema · Fibrosis · Hernia · Infiltration · Mass · Nodule · Pleural_Thickening · Pneumonia · Pneumothorax

## API

```
POST /predict
  Content-Type: multipart/form-data
  Body: image=<file>

Response:
  {
    "predictions": [{"label": "Effusion", "probability": 0.82}, ...],
    "finding_detected": true,
    "top_finding": "Effusion"
  }

GET /health → {"status": "ok"}
```

## Dataset

> Wang X, et al. "ChestX-ray8: Hospital-scale Chest X-ray Database and Benchmarks." CVPR 2017.
> Available on [Kaggle](https://www.kaggle.com/datasets/nih-chest-xrays/data).

> **Disclaimer:** For research use only. Not a clinical diagnostic tool.