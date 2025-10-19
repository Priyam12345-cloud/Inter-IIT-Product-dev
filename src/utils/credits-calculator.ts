import { Role } from '../types/cricket';

// Compute composite score per spec: composite = 0.7 * mu + 0.3 * (mu - std)
export function compositeScore(mu: number, std: number): number {
  return 0.7 * mu + 0.3 * (mu - std);
}

// Percentile mapping helpers
export function percentileRank(sortedValues: number[], value: number): number {
  // sortedValues must be ascending
  if (sortedValues.length === 0) return 50;
  let less = 0;
  for (const v of sortedValues) if (v < value) less++;
  // percentile 0-100
  return (less / sortedValues.length) * 100;
}

// Map percentile to credits according to bands
export function percentileToCredits(percentile: number): number {
  // clamp
  const p = Math.max(0, Math.min(100, percentile));

  // Bands:
  // Top 10%: 90-100 -> credits 10.5 to 11.0
  // Next 20%: 70-90 -> credits 9.0 to 10.0
  // Middle 40%: 30-70 -> credits 7.0 to 8.5
  // Bottom 30%: 0-30 -> credits 4.0 to 6.5

  let credits = 7.5; // fallback
  if (p >= 90) {
    const pos = (p - 90) / 10; // 0..1
    credits = 10.5 + pos * (11.0 - 10.5);
  } else if (p >= 70) {
    const pos = (p - 70) / 20; // 0..1
    credits = 9.0 + pos * (10.0 - 9.0);
  } else if (p >= 30) {
    const pos = (p - 30) / 40; // 0..1
    credits = 7.0 + pos * (8.5 - 7.0);
  } else {
    const pos = p / 30; // 0..1
    credits = 4.0 + pos * (6.5 - 4.0);
  }

  // round to 2 decimals and clamp
  const r = Math.round(credits * 100) / 100;
  return Math.max(4.0, Math.min(11.0, r));
}

// Given a player's recent FPs (chronological ascending), compute credits per spec
// historyFPs: array of prior fantasy points (strictly before match date), newest last
// rolePoolComposites: array of composite scores for players in same role with >=10 prior appearances
export function calculateCredits(
  historyFPs: number[],
  role: Role,
  rolePoolComposites?: number[],
  roleMedian?: number
): number {
  const n = historyFPs.length;
  if (n === 0) {
    // no history -> newcomer median fallback if provided else clamp to 7.5
    const median = roleMedian ?? { WK: 8.5, BAT: 8.0, AR: 7.8, BOWL: 7.5 }[role];
    return Math.round(Math.max(4.0, Math.min(11.0, median)) * 100) / 100;
  }

  // compute mu and std over last up to 10 matches
  const slice = historyFPs.slice(Math.max(0, n - 10));
  const len = slice.length;
  const mu = slice.reduce((s, v) => s + v, 0) / len;
  let std = 0;
  if (len <= 1) std = 0; else std = Math.sqrt(slice.reduce((s, v) => s + (v - mu) * (v - mu), 0) / (len - 1));

  const composite = compositeScore(mu, std);

  if (len < 10) {
    // newcomer: apply clamp role_median ±0.5
    const median = roleMedian ?? { WK: 8.5, BAT: 8.0, AR: 7.8, BOWL: 7.5 }[role];
    const clamped = Math.max(median - 0.5, Math.min(median + 0.5, median));
    return Math.round(clamped * 100) / 100;
  }

  // len >= 10: need rolePoolComposites to compute percentile
  if (!rolePoolComposites || rolePoolComposites.length === 0) {
    // fallback to median mapping
    const median = roleMedian ?? { WK: 8.5, BAT: 8.0, AR: 7.8, BOWL: 7.5 }[role];
    return Math.round(median * 100) / 100;
  }

  // compute percentile rank of composite in rolePool
  const sorted = [...rolePoolComposites].sort((a, b) => a - b);
  const pct = percentileRank(sorted, composite);
  return percentileToCredits(pct);
}

// Export small helper to build composite pool from players' histories
export function buildRolePoolComposites(roleHistories: Record<string, number[]>) {
  // roleHistories: map player_id -> historyFPs
  const composites: number[] = [];
  for (const hs of Object.values(roleHistories)) {
    if (hs.length >= 10) {
      const slice = hs.slice(Math.max(0, hs.length - 10));
      const mu = slice.reduce((s, v) => s + v, 0) / slice.length;
      let std = 0;
      if (slice.length > 1) std = Math.sqrt(slice.reduce((s, v) => s + (v - mu) * (v - mu), 0) / (slice.length - 1));
      composites.push(compositeScore(mu, std));
    }
  }
  return composites;
}

// Lightweight role detection fallback (keeps previous behavior for tests)
export function detectPlayerRole(name: string) {
  const n = (name || '').toLowerCase();
  if (n.includes('kishan') || n.includes('dhoni') || n.includes('pant') || n.includes('karthik') || n.includes('samson') || n.includes('billings')) return 'WK';
  if (n.includes('hardik') || n.includes('krunal') || n.includes('jadeja') || n.includes('dube') || n.includes('bravo') || n.includes('stoinis') || n.includes('russell') || n.includes('stokes')) return 'AR';
  if (n.includes('bumrah') || n.includes('chahar') || n.includes('chawla') || n.includes('madhwal') || n.includes('theekshana') || n.includes('deshpande') || n.includes('pathirana') || n.includes('behrendorff') || n.includes('kartikeya') || n.includes('shami') || n.includes('siraj') || n.includes('archer')) return 'BOWL';
  return 'BAT';
}

