# Dream11 Fantasy Cricket Team Builder

This project is an ML-powered web application that helps users build optimal fantasy cricket teams for Dream11. It uses a LightGBM model to predict player performance and a sophisticated constraints solver to select the best possible team based on Dream11's rules.

## Features

- **ML-Powered Predictions**: Predicts fantasy points for each player using a model trained on historical data.
- **Optimal Team Selection**: A powerful constraints solver finds the highest-scoring team that adheres to all of Dream11's rules (budget, roles, team composition).
- **Explainable AI (XAI)**: Integrated SHAP (SHapley Additive exPlanations) values to explain *why* the model made its predictions for each player.
- **Interactive UI**: A modern, responsive user interface built with React, TypeScript, and Shadcn/UI.
- **Demo Mode**: Includes a "Load Demo Match" feature to quickly see the application in action without needing to provide a data file.

## Tech Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, Shadcn/UI, Recharts
- **Backend**: Python, FastAPI, Uvicorn
- **Machine Learning**: LightGBM, Pandas, Scikit-learn, SHAP
- **Core Logic**: TypeScript for data processing, credit calculation, and constraints solving.

## How to Run

### Prerequisites

- Node.js (v18 or higher)
- Python (v3.9 or higher)

### 1. Setup

Clone the repository and install all dependencies.

```bash
# Install frontend dependencies
npm install

# Create a Python virtual environment and activate it
python -m venv .venv
# On Windows
.venv\\Scripts\\activate
# On macOS/Linux
source .venv/bin/activate

# Install backend dependencies
pip install -r server/requirements.txt
```

### 2. Train the Model

Run the training script to generate the model artifact.

```bash
python scripts/train_model.py
```

This will create `model_artifacts/ProductUI_Model.pkl`.

### 3. Run the Servers

You need to run two servers in separate terminals: the backend API and the frontend development server.

**Terminal 1: Backend (FastAPI)**

```bash
uvicorn server.predict_api:app --host 0.0.0.0 --port 8000
```

**Terminal 2: Frontend (Vite)**

```bash
npm run dev
```

The application will be available at `http://localhost:5173` (or the next available port).

### 4. Evaluate the Model (Optional)

To generate a summary of the model's performance against a validation set, run the evaluation script.

```bash
npm run evaluate
```

This will produce `outputs/eval_summary.csv`, which compares the model's predicted "Dream Team" against the actual best team for a set of matches.

## Project Structure

```
.
├── model_artifacts/      # Trained ML model
├── outputs/              # Evaluation results
├── public/               # Static assets (e.g., demo_match.json)
├── server/               # FastAPI backend code
├── scripts/              # Python and TS scripts for training and evaluation
├── src/
│   ├── components/       # React components
│   ├── types/            # TypeScript type definitions
│   └── utils/            # Core application logic
├── README.md
└── MODEL_CARD.md
```
