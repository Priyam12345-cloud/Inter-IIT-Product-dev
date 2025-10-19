import { Player, Attribution } from '../types/cricket';

// Seeded random for consistent results
let seed = 12345;
function seededRandom() {
  const x = Math.sin(seed++) * 10000;
  return x - Math.floor(x);
}

// Mock ML predictor - in production, this would call your trained model
export function predictFantasyPoints(player: Player): number {
  // Use player_id to generate consistent predictions for same player
  seed = player.player_id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  
  // Base prediction factors
  const creditsFactor = player.credits * 6.5; // Credits contribute to base prediction
  
  // Role-based expected points
  const roleExpectation = {
    WK: 45,  // Wicket-keepers: batting + catches
    BAT: 55, // Batters: primarily batting
    AR: 60,  // All-rounders: batting + bowling
    BOWL: 50, // Bowlers: wickets + economy
  }[player.role] || 45;
  
  // Add variance based on role
  const roleVariance = {
    WK: 15,
    BAT: 20,
    AR: 25,  // Most variable
    BOWL: 18,
  }[player.role] || 15;
  
  // Combine factors
  const predicted = creditsFactor + roleExpectation + (seededRandom() - 0.5) * roleVariance;
  
  return Math.max(20, Math.round(predicted));
}

export function generateAttributions(player: Player): Attribution[] {
  // Mock feature attributions - in production, use SHAP/LIME
  const base = player.predicted_fp / 10;
  
  return [
    {
      feature: 'Recent Form (Last 10 matches)',
      value: Math.random(),
      impact: base * (2 + Math.random() * 3),
    },
    {
      feature: 'Venue Performance',
      value: Math.random(),
      impact: base * (1 + Math.random() * 2),
    },
    {
      feature: 'Opposition Match-up',
      value: Math.random(),
      impact: base * (0.5 + Math.random() * 1.5),
    },
    {
      feature: 'Strike Rate / Economy',
      value: Math.random(),
      impact: base * (1 + Math.random() * 2),
    },
    {
      feature: 'Consistency (Std Dev)',
      value: Math.random(),
      impact: base * (0.5 + Math.random()),
    },
  ].sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact));
}
