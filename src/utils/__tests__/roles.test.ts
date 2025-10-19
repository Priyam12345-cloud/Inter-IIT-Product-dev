import { loadRolesForTest, getRole } from '../roles';

const seasonCsv = `player_id,season,role
p_alice,2025,BAT
p_bob,2025,BOWL
`;
const globalCsv = `player_id,role
p_x,WK
`;

loadRolesForTest(seasonCsv, globalCsv);

if (getRole('p_alice', '2025-01-01') !== 'BAT') {
  console.error('Season role mapping failed for p_alice');
  process.exit(2);
}
if (getRole('p_x') !== 'WK') {
  console.error('Global role mapping failed for p_x');
  process.exit(3);
}

console.log('Roles test passed');
