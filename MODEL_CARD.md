# Model Card: Player Fantasy Point Prediction

## Model Details

- **Model Type**: Gradient Boosted Decision Tree
- **Implementation**: LightGBM (`LGBMRegressor`)
- **Training Date**: 2025-10-19
- **Objective**: Predict the total fantasy points a player will score in an upcoming cricket match.

## Intended Use

This model is designed to be the core of the Dream11 Fantasy Cricket Team Builder application. It provides the point predictions that are fed into a constraints solver to generate an optimal fantasy team. The primary users are fantasy cricket players looking for a data-driven edge.

## Training Data

- **Source**: Cricsheet match data, processed into player-level historical performance summaries.
- **Dataset**: `player_histories.json`, `player_credits.json`, `player_roles_by_season.csv`
- **Splitting Strategy**: Time-based split. The model was trained on the first 80% of the data (chronologically) and validated on the most recent 20%. This prevents data leakage and ensures the model is evaluated on its ability to predict future performance.

## Features

The model was trained on the following features:

- `mu_fp_10`: Average fantasy points over the last 10 matches.
- `std_fp_10`: Standard deviation of fantasy points over the last 10 matches.
- `count`: Number of matches played in the recent history (up to 10).
- `last_fp`: Fantasy points scored in the most recent match.
- `credits`: The player's assigned credit value.
- `role`: The player's primary role (BAT, BOWL, AR, WK), one-hot encoded.
- `date_ord`: The ordinal representation of the match date, to capture time-based trends.

## Evaluation

- **Metric**: L2 (Mean Squared Error) on the validation set.
- **Early Stopping**: Training was performed with 20 early stopping rounds, meaning it stopped when the validation score did not improve for 20 consecutive iterations.
- **Result**: The best iteration achieved a validation L2 score of **1000.67**.

## Ethical Considerations & Limitations

- **Bias**: The model is trained on historical data, which may contain biases. For example, players who have had a few recent high-scoring games may be over-valued. The model does not account for external factors like injuries, weather, or pitch conditions.
- **Fairness**: The model's predictions are based purely on performance data and should not be used to make judgments about a player's real-world ability or worth. It is a tool for a fantasy sports game, not a definitive measure of a player.
- **Over-reliance**: Users should treat the model's predictions as one data point among many. Other factors, such as personal judgment and qualitative analysis, are still important for making final team selections.

## Explainability

- **Method**: SHAP (SHapley Additive exPlanations) using the `TreeExplainer`.
- **Implementation**: The backend API includes a `/predict_attributions` endpoint that provides the top 5 features contributing to each player's prediction, allowing users to understand the "why" behind the model's output.
