import fs from 'fs';
import path from 'path';
import { calculateCredits, buildRolePoolComposites } from '../src/utils/credits-calculator';
import { getRole } from '../src/utils/roles';

const HIST_FILE = path.join(process.cwd(), 'src', 'data', 'player_histories.json');
const OUT_FILE = path.join(process.cwd(), 'src', 'data', 'player_credits.json');

function readJSON(p: string) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function main() {
  if (!fs.existsSync(HIST_FILE)) {
    console.error('player_histories.json not found at', HIST_FILE);
    process.exit(1);
  }

  const histories: Record<string, Array<{ match_date: string; fp: number }>> = readJSON(HIST_FILE);

  // Build per-role histories (player_id -> array of fp numbers)
  const roleHistories: Record<string, Record<string, number[]>> = {};
  const playerLatestDate: Record<string, string> = {};

  for (const [pid, arr] of Object.entries(histories)) {
    if (!arr || arr.length === 0) continue;
    // arr already sorted ascending
    const fps = arr.map(x => x.fp);
    const latestDate = arr[arr.length - 1].match_date;
    playerLatestDate[pid] = latestDate;
    const role = getRole(pid, latestDate) || getRole(pid) || undefined;
    const roleKey = role || 'BAT';
    if (!roleHistories[roleKey]) roleHistories[roleKey] = {};
    roleHistories[roleKey][pid] = fps;
  }

  // For each role, build composites pool
  const rolePools: Record<string, number[]> = {};
  for (const [role, histMap] of Object.entries(roleHistories)) {
    rolePools[role] = buildRolePoolComposites(histMap);
  }

  // Now compute credits per player
  const creditsOut: Record<string, number> = {};
  for (const [pid, arr] of Object.entries(histories)) {
    const fps = arr.map(x => x.fp);
    const latestDate = playerLatestDate[pid];
    const role = getRole(pid, latestDate) || getRole(pid) || 'BAT';
    const pool = rolePools[role] || [];
    const roleMedianDefaults: Record<string, number> = { WK: 8.5, BAT: 8.0, AR: 7.8, BOWL: 7.5 };
    const credits = calculateCredits(fps, role as any);
    creditsOut[pid] = credits;
  }

  fs.writeFileSync(OUT_FILE, JSON.stringify(creditsOut, null, 2), 'utf8');
  console.log('Wrote player credits to', OUT_FILE);
}

main();
