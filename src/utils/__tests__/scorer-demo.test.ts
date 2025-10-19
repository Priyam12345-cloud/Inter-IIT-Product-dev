import { scoreMatch, computeDreamXIFromMatch } from '../scorer';
import { MatchData } from '../../types/cricket';

// Create a tiny synthetic match with two players and a few deliveries
const match: MatchData = {
  meta: {},
  info: {
    teams: ['A', 'B'],
    players: {
      A: ['Alice'],
      B: ['Bob'],
    },
    registry: {
      people: {
        Alice: 'p_alice',
        Bob: 'p_bob',
      },
    },
    dates: ['2025-01-01'],
  },
  innings: [
    {
      team: 'A',
      overs: [
        {
          over: 1,
          deliveries: [
            {
              batter: 'Alice',
              bowler: 'Bob',
              non_striker: '',
              runs: { batter: 4, extras: 0, total: 4 },
              extras: {},
            },
            {
              batter: 'Alice',
              bowler: 'Bob',
              non_striker: '',
              runs: { batter: 0, extras: 0, total: 0 },
              extras: {},
              wickets: [
                { kind: 'bowled', player_out: 'Alice', fielders: [] }
              ]
            }
          ]
        }
      ]
    }
  ]
};

const players = [
  { player_id: 'p_alice', name: 'Alice', team: 'A', role: 'BAT', credits: 8.0, predicted_fp: 0 },
  { player_id: 'p_bob', name: 'Bob', team: 'B', role: 'BOWL', credits: 8.0, predicted_fp: 0 },
];

const pts = scoreMatch(match);
console.log('Points:', pts);
if (!pts['p_alice'] || !pts['p_bob']) {
  console.error('Scoring failed to produce points for players');
  process.exit(2);
}

const constraints = {
  wk: { min: 0, max: 4 },
  bat: { min: 1, max: 6 },
  ar: { min: 0, max: 4 },
  bowl: { min: 1, max: 6 },
  maxFromOneTeam: 7,
  totalBudget: 200,
  teamSize: 2,
};

const res = computeDreamXIFromMatch(match, players as any, constraints as any);
console.log('Dream XI result:', res.success);
if (!res.success) {
  console.error('Dream XI selection failed', res.error);
  process.exit(3);
}

console.log('Scorer test passed');
