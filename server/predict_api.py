from fastapi import FastAPI
from pydantic import BaseModel
import joblib
import os
import pandas as pd
import shap
from typing import List
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# CORS configuration

# Allow all localhost and 127.0.0.1 ports for CORS
origins = [
    *(f"http://localhost:{port}" for port in range(1, 65536)),
    *(f"http://127.0.0.1:{port}" for port in range(1, 65536)),
    "http://localhost",
    "http://127.0.0.1",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MODEL_DIR = os.path.join(os.getcwd(), 'model_artifacts')
MODEL_PATH = os.path.join(MODEL_DIR, 'ProductUI_Model.pkl')

model = None
model_columns = None  # To store expected columns
explainer = None


class PlayerRequest(BaseModel):
    player_id: str
    mu_fp_10: float
    std_fp_10: float
    last_fp: float
    credits: float
    role: str
    match_date: str


class PredictionResponse(BaseModel):
    player_id: str
    predicted_fp: float


class Attribution(BaseModel):
    feature: str
    value: float


class AttributionResponse(BaseModel):
    player_id: str
    attributions: List[Attribution]


@app.on_event("startup")
def load_model():
    global model, model_columns, explainer
    if os.path.exists(MODEL_PATH):
        model = joblib.load(MODEL_PATH)
        if hasattr(model, 'feature_name_'):
            model_columns = model.feature_name_
        explainer = shap.TreeExplainer(model)
        print("Model and SHAP explainer loaded successfully.")
    else:
        print("Warning: Model artifact not found.")


@app.post("/predict_batch", response_model=List[PredictionResponse])
def predict_batch(players: List[PlayerRequest]):
    if model is None:
        return [{"player_id": p.player_id, "predicted_fp": 0} for p in players]

    try:
        df = pd.DataFrame([p.dict() for p in players])
        player_ids = df['player_id'].tolist()
        
        df = df.drop(columns=['player_id', 'match_date'])
        df = pd.get_dummies(df, columns=["role"], dtype=float)

        if model_columns:
            for col in model_columns:
                if col not in df.columns:
                    df[col] = 0
            df = df[model_columns]
        
        predictions = model.predict(df)

        response = [
            {"player_id": pid, "predicted_fp": float(pred)}
            for pid, pred in zip(player_ids, predictions)
        ]
        return response
    except Exception as e:
        print(f"Error during prediction: {e}")
        return [{"player_id": p.player_id, "predicted_fp": 0} for p in players]


@app.post("/predict_attributions", response_model=List[AttributionResponse])
def predict_attributions(players: List[PlayerRequest]):
    if model is None or explainer is None:
        return [
            {"player_id": p.player_id, "attributions": []} for p in players
        ]

    try:
        df = pd.DataFrame([p.dict() for p in players])
        player_ids = df['player_id'].tolist()

        # Feature engineering must be identical to training
        df_processed = df.drop(columns=['player_id', 'match_date'])
        df_processed = pd.get_dummies(
            df_processed, columns=["role"], dtype=float
        )

        if model_columns:
            for col in model_columns:
                if col not in df_processed.columns:
                    df_processed[col] = 0
            df_processed = df_processed[model_columns]

        shap_values = explainer.shap_values(df_processed)

        responses = []
        for i, player_id in enumerate(player_ids):
            # Get feature names and their corresponding SHAP values
            feature_values = {
                model_columns[j]: shap_values[i, j]
                for j in range(len(model_columns))
            }
            
            # Sort by absolute value and take top 5
            top_5_features = sorted(
                feature_values.items(),
                key=lambda item: abs(item[1]),
                reverse=True
            )[:5]

            attributions = [
                {"feature": feature, "value": value}
                for feature, value in top_5_features
            ]
            responses.append({
                "player_id": player_id, "attributions": attributions
            })
        
        return responses

    except Exception as e:
        print(f"Error during attribution: {e}")
        return [
            {"player_id": p.player_id, "attributions": []} for p in players
        ]


@app.post("/predict")
def predict(player: PlayerRequest):
    if model is None:
        return {"error": "model not loaded"}
    df = pd.DataFrame([player.dict()])
    df = pd.get_dummies(df, columns=["role"], dtype=float)
    
    if model_columns:
        for col in model_columns:
            if col not in df.columns:
                df[col] = 0
        df = df[model_columns]

    preds = model.predict(df)
    return {"predicted_fp": float(preds[0])}
