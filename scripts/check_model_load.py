import joblib
import pandas as pd
import os

MODEL = os.path.join(os.getcwd(), 'model_artifacts', 'ProductUI_Model.pkl')
EVAL = os.path.join(os.getcwd(), 'outputs', 'model_eval.csv')

def main():
    print('Model exists:', os.path.exists(MODEL))
    m = joblib.load(MODEL)
    print('Loaded model:', type(m))
    df = pd.read_csv(EVAL)
    print('Eval rows:', len(df))
    sample = df.iloc[0:1].copy()
    for c in ['target_fp','player_id','match_date']:
        if c in sample.columns:
            sample = sample.drop(columns=[c])
    pred = m.predict(sample)
    print('Sample prediction:', float(pred[0]))

if __name__ == '__main__':
    main()
