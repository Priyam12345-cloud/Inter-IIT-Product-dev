import { percentileToCredits, calculateCredits, buildRolePoolComposites, compositeScore } from '../credits-calculator';

// Test percentile bands mapping
const testPercentiles = [5, 25, 50, 75, 95];
console.log('Percentile to credits:');
for (const p of testPercentiles) {
  console.log(p, '->', percentileToCredits(p));
}

// Test newcomer clamp
const newcomer = calculateCredits([20], 'BAT' as any);
console.log('Newcomer credits (BAT):', newcomer);
if (!(newcomer >= 7.5 && newcomer <= 8.5)) {
  console.error('Newcomer clamp out of expected range');
  process.exit(2);
}

// Test role pool composites
const fakeHistories = {
  p1: Array(12).fill(30),
  p2: Array(12).fill(40),
  p3: Array(12).fill(35),
};
const pool = buildRolePoolComposites(fakeHistories);
console.log('Pool composites:', pool);
if (pool.length !== 3) {
  console.error('Pool building failed');
  process.exit(3);
}

// Test composite function basic
const comp = compositeScore(50, 10);
console.log('Composite(50,10)=', comp);

console.log('Credits tests passed');
