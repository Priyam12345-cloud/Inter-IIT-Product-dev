import { solveTeamSelection } from '../constraints-solver';
import { Player } from '../../types/cricket';
import { calculateCredits, detectPlayerRole } from '../credits-calculator';
import { predictFantasyPoints } from '../mock-predictor';

// Recreate sample players from Dashboard's sampleMatchData
const sampleNamesTeamA = [
  "Rohit Sharma",
  "Ishan Kishan",
  "Suryakumar Yadav",
  "Tilak Varma",
  "Tim David",
  "Hardik Pandya",
  "Jasprit Bumrah",
  "Piyush Chawla",
  "Jason Behrendorff",
  "Kumar Kartikeya",
  "Akash Madhwal",
];

const sampleNamesTeamB = [
  "Ruturaj Gaikwad",
  "Devon Conway",
  "Ajinkya Rahane",
  "Ambati Rayudu",
  "MS Dhoni",
  "Ravindra Jadeja",
  "Shivam Dube",
  "Deepak Chahar",
  "Tushar Deshpande",
  "Maheesh Theekshana",
  "Matheesha Pathirana",
];

const registry: Record<string, string> = {};
[...sampleNamesTeamA, ...sampleNamesTeamB].forEach((name, idx) => {
  registry[name] = `player-${idx}`;
});

const allPlayers: Player[] = [];

sampleNamesTeamA.forEach((name) => {
  const id = registry[name];
  const role = detectPlayerRole(name);
  const credits = calculateCredits([], role);
  const p: Player = {
    player_id: id,
    name,
    team: 'Mumbai Indians',
    role,
    credits,
    predicted_fp: 0,
  };
  p.predicted_fp = predictFantasyPoints(p);
  allPlayers.push(p);
});

sampleNamesTeamB.forEach((name) => {
  const id = registry[name];
  const role = detectPlayerRole(name);
  const credits = calculateCredits([], role);
  const p: Player = {
    player_id: id,
    name,
    team: 'Chennai Super Kings',
    role,
    credits,
    predicted_fp: 0,
  };
  p.predicted_fp = predictFantasyPoints(p);
  allPlayers.push(p);
});

const result = solveTeamSelection(allPlayers);
console.log('Solver success:', result.success);
if (!result.success) {
  console.error('Solver error:', result.error);
  // Dump role distribution for debugging
  const dist = allPlayers.reduce((acc: Record<string, number>, p) => {
    acc[p.role] = (acc[p.role] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  console.log('Role distribution in input:', dist);
  process.exit(2);
}
console.log('Selected players:', result.team!.players.length);
result.team!.players.forEach((p) => console.log(`${p.name} - ${p.role} - ${p.credits} - ${p.predicted_fp}`));

if (result.team!.players.length !== 11) {
  console.error('Expected 11 players');
  process.exit(3);
}

console.log('Test passed');
