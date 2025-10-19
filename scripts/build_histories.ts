import fs from 'fs';
import path from 'path';
import { scoreMatch } from '../src/utils/scorer';

// Support common locations; prefer src/data/Input_Matches_DATA if present
const MATCH_DIR_CANDIDATES = [
  path.join(process.cwd(), 'src', 'data', 'Input_Matches_DATA'),
  path.join(process.cwd(), 'data', 'matches'),
  path.join(process.cwd(), 'data', 'input_matches'),
];

const MATCH_DIR = MATCH_DIR_CANDIDATES.find(p => fs.existsSync(p));

if (!MATCH_DIR) {
    console.error('Could not find a valid match data directory. Searched:', MATCH_DIR_CANDIDATES);
    process.exit(1);
}
const OUT = path.join(process.cwd(), 'src', 'data', 'player_histories.json');

function readJSON(file: string) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    return null;
  }
}

function main() {
  if (!MATCH_DIR) {
    console.error('Could not find a valid match data directory. Searched:', MATCH_DIR_CANDIDATES);
    process.exit(1);
  }
  console.log('Using match directory:', MATCH_DIR);
  const files = fs.readdirSync(MATCH_DIR).filter(f => f.endsWith('.json'));
  if (files.length === 0) {
    console.warn('No match JSONs found in', MATCH_DIR);
    return;
  }

  // player_id -> array of { match_date, fp }
  const histories: Record<string, Array<{ match_date: string; fp: number }>> = {};

  for (const f of files) {
    const full = path.join(MATCH_DIR, f);
    const match = readJSON(full);
    if (!match || !match.info) continue;
    const pts = scoreMatch(match);
    const date = (match.info.dates && match.info.dates[0]) || '1970-01-01';
    for (const [pid, fp] of Object.entries(pts)) {
      if (!histories[pid]) histories[pid] = [];
      histories[pid].push({ match_date: date, fp: fp as number });
    }
  }

  // sort histories by match_date ascending
  for (const pid of Object.keys(histories)) {
    histories[pid].sort((a, b) => new Date(a.match_date).getTime() - new Date(b.match_date).getTime());
  }

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(histories, null, 2), 'utf8');
  console.log('Wrote player histories to', OUT);
}

main();
