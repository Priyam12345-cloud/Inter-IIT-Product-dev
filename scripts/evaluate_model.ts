import fs from 'fs';
import path from 'path';
import { solveTeamSelection } from '../src/utils/constraints-solver';
import { Player, Role } from '../src/types/cricket';

const ROOT = process.cwd();
const EVAL_INPUT_PATH = path.join(ROOT, 'outputs', 'model_eval.csv');
const EVAL_OUTPUT_PATH = path.join(ROOT, 'outputs', 'eval_summary.csv');

interface EvalRow {
  player_id: string;
  match_date: string;
  credits: number;
  role_AR: number;
  role_BAT: number;
  role_BOWL: number;
  role_WK: number;
  target_fp: number;
  predicted_fp: number;
}

function getRoleFromRow(row: EvalRow): Role {
  if (row.role_AR === 1) return 'AR';
  if (row.role_BAT === 1) return 'BAT';
  if (row.role_BOWL === 1) return 'BOWL';
  if (row.role_WK === 1) return 'WK';
  return 'BAT'; // Fallback
}

function parseCSV(filePath: string): EvalRow[] {
  const content = fs.readFileSync(filePath, 'utf-8');
  const [header, ...lines] = content.trim().split('\n');
  const columnNames = header.split(',');

  return lines.map(line => {
    const values = line.split(',');
    const row: any = {};
    columnNames.forEach((col, i) => {
      const value = parseFloat(values[i]);
      row[col] = isNaN(value) ? values[i] : value;
    });
    return row as EvalRow;
  });
}

async function main() {
  console.log('Starting model evaluation...');
  const evalData = parseCSV(EVAL_INPUT_PATH);

  const matches = new Map<string, EvalRow[]>();
  evalData.forEach(row => {
    if (!matches.has(row.match_date)) {
      matches.set(row.match_date, []);
    }
    matches.get(row.match_date)!.push(row);
  });

  const summary: any[] = [];
  console.log(`Found ${matches.size} matches to evaluate.`);

  for (const [match_date, rows] of matches.entries()) {
    // We need at least 11 players to form a team
    if (rows.length < 11) continue;

    const players: Player[] = rows.map(row => ({
      player_id: row.player_id,
      name: row.player_id, // Name is not in the data, use ID
      team: 'Unknown', // Team is not in the data
      role: getRoleFromRow(row),
      credits: row.credits,
      predicted_fp: row.predicted_fp,
    }));

    // 1. Get Predicted XI
    const predictedResult = solveTeamSelection(players);

    // 2. Get Actual Dream XI (using target_fp as predicted_fp)
    const actualPlayers = players.map(p => ({ ...p, predicted_fp: rows.find(r => r.player_id === p.player_id)!.target_fp }));
    const actualResult = solveTeamSelection(actualPlayers);

    if (predictedResult.success && actualResult.success) {
      const predictedTeamIds = new Set(predictedResult.team.players.map(p => p.player_id));
      const actualTeamIds = new Set(actualResult.team.players.map(p => p.player_id));
      
      const commonPlayers = [...predictedTeamIds].filter(id => actualTeamIds.has(id));
      
      summary.push({
        match_date,
        common_players_count: commonPlayers.length,
        predicted_xi_total_fp: predictedResult.team.totalPredictedFP,
        dream_xi_total_fp: actualResult.team.totalPredictedFP,
        predicted_xi_total_credits: predictedResult.team.totalCredits,
        dream_xi_total_credits: actualResult.team.totalCredits,
      });
    }
  }

  if (summary.length > 0) {
    const csvHeader = Object.keys(summary[0]).join(',');
    const csvBody = summary.map(row => Object.values(row).join(',')).join('\n');
    fs.writeFileSync(EVAL_OUTPUT_PATH, `${csvHeader}\n${csvBody}`);
    console.log(`Evaluation summary saved to ${EVAL_OUTPUT_PATH}`);

    const avgCommon = summary.reduce((acc, row) => acc + row.common_players_count, 0) / summary.length;
    console.log(`\nAverage common players between predicted and dream XI: ${avgCommon.toFixed(2)} / 11`);
  } else {
    console.log('Could not generate evaluation summary. No valid matches found.');
  }
}

main().catch(console.error);
