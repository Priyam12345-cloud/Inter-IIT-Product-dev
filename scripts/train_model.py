"""
Train a simple LightGBM model to predict per-player fantasy points.

Usage:
  python scripts/train_model.py

Produces:
  - model_artifacts/ProductUI_Model.pkl
  - outputs/model_eval.csv (validation predictions)

Notes: requires Python packages listed in server/requirements.txt
"""
import os
import json
from datetime import datetime
import joblib
import lightgbm as lgb
import numpy as np
import pandas as pd
from lightgbm import LGBMRegressor


ROOT = os.getcwd()
HIST = os.path.join(ROOT, 'src', 'data', 'player_histories.json')
ROLES = os.path.join(ROOT, 'src', 'data', 'player_roles_by_season.csv')
GLOBAL_ROLES = os.path.join(ROOT, 'src', 'data', 'player_roles_global.csv')
PLAYER_CREDITS = os.path.join(ROOT, 'src', 'data', 'player_credits.json')
OUT_MODEL = os.path.join(ROOT, 'model_artifacts', 'ProductUI_Model.pkl')
OUT_EVAL = os.path.join(ROOT, 'outputs', 'model_eval.csv')

os.makedirs(os.path.dirname(OUT_MODEL), exist_ok=True)
os.makedirs(os.path.dirname(OUT_EVAL), exist_ok=True)


def load_histories():
    """Load player histories from JSON."""
    with open(HIST, 'r', encoding='utf8') as f:
        return json.load(f)


def load_roles():
    """Load seasonal and global player roles from CSVs."""
    r = pd.read_csv(ROLES)
    g = pd.read_csv(GLOBAL_ROLES)
    return r, g


def load_credits():
    """Load player credits from JSON."""
    with open(PLAYER_CREDITS, 'r', encoding='utf8') as f:
        return json.load(f)


def build_dataset(histories, roles_df, global_df, credits):
    """Construct a time-aware dataset from raw data sources."""
    rows = []
    for pid, recs in histories.items():
        # recs: list of {match_date, fp}
        if len(recs) < 2:
            continue
        for i in range(1, len(recs)):
            target_date = recs[i]['match_date']
            # features from up to previous 10 matches
            prev = recs[max(0, i - 10):i]
            fps = [r['fp'] for r in prev]
            
            mu = np.mean(fps)
            std = np.std(fps, ddof=1) if len(fps) > 1 else 0.0
            count = len(fps)
            last_fp = fps[-1]

            season = pd.to_datetime(target_date).year
            role_row = roles_df[
                (roles_df['player_id'] == pid) & (roles_df['season'] == season)
            ]
            if len(role_row) == 0:
                role_row = global_df[global_df['player_id'] == pid]
            
            role = role_row['role'].values[0] if len(role_row) > 0 else 'BAT'
            credit = credits.get(pid, None)

            rows.append({
                'player_id': pid,
                'match_date': target_date,
                'mu_fp_10': mu,
                'std_fp_10': std,
                'count': count,
                'last_fp': last_fp,
                'role': role,
                'credits': credit if credit is not None else np.nan,
                'target_fp': recs[i]['fp']
            })
            
    df = pd.DataFrame(rows)
    # drop rows with missing credits, as they can't be used in the app
    df = df.dropna(subset=['credits'])
    return df


def featurize(df: pd.DataFrame):
    """Apply feature engineering to the dataset."""
    # role one-hot
    df = pd.get_dummies(df, columns=['role'], dtype=float)
    # date -> ordinal
    df['date_ord'] = pd.to_datetime(df['match_date']).map(datetime.toordinal)
    
    X = df.drop(columns=['player_id', 'match_date', 'target_fp'])
    y = df['target_fp']
    return X, y, df


def main():
    """Main training pipeline."""
    histories = load_histories()
    roles_df, global_df = load_roles()
    credits = load_credits()
    
    print('Building dataset...')
    df = build_dataset(histories, roles_df, global_df, credits)
    X, y, df_full = featurize(df)

    # Time-based split: use date_ord quantile to prevent data leakage
    thresh = df_full['date_ord'].quantile(0.8)
    train_idx = df_full['date_ord'] <= thresh
    X_train, X_val = X[train_idx], X[~train_idx]
    y_train, y_val = y[train_idx], y[~train_idx]

    print(f'Training set: {X_train.shape}, Validation set: {X_val.shape}')

    # Train using scikit-learn API to support early stopping
    model = LGBMRegressor(
        n_estimators=200, objective='regression', verbosity=-1
    )
    
    model.fit(
        X_train,
        y_train,
        eval_set=[(X_val, y_val)],
        callbacks=[lgb.early_stopping(stopping_rounds=20)],
    )

    # Save model
    joblib.dump(model, OUT_MODEL)
    print('Saved model to', OUT_MODEL)

    # Evaluate and save predictions
    preds = model.predict(X_val)
    out = df_full[~train_idx].copy()
    out['predicted_fp'] = preds
    out.to_csv(OUT_EVAL, index=False)
    print('Wrote evaluation to', OUT_EVAL)


if __name__ == '__main__':
    main()
