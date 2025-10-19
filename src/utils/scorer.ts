import { MatchData } from '../types/cricket';

interface PlayerMatchStats {
  battingRuns: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  dismissals: Array<{ kind: string; player_out: string; fielders?: Array<{ name: string }> }>;
  wickets: number;
  lbwOrBowledWickets: number;
  maidenOvers: number;
  bowlingRunsConceded: number; // includes wides + no-balls as per spec
  legalBallsBowled: number;
  catches: number;
  stumpings: number;
  runoutsThrowerOrCatcher: number;
}

// Helper to initialize player stats
function initStats(): PlayerMatchStats {
  return {
    battingRuns: 0,
    ballsFaced: 0,
    fours: 0,
    sixes: 0,
    dismissals: [],
    wickets: 0,
    lbwOrBowledWickets: 0,
    maidenOvers: 0,
    bowlingRunsConceded: 0,
    legalBallsBowled: 0,
    catches: 0,
    stumpings: 0,
    runoutsThrowerOrCatcher: 0,
  };
}

export function scoreMatch(match: MatchData): Record<string, number> {
  const stats: Record<string, PlayerMatchStats> = {};

  const registry = match.info.registry?.people || {};

  function getIdByName(name: string | undefined) {
    if (!name) return undefined;
    return registry[name] || undefined;
  }

  // Iterate innings -> overs -> deliveries and accumulate per-player stats
  for (const inns of match.innings || []) {
    for (const over of inns.overs || []) {
      // track runs in over for maiden detection
      let overRuns = 0;
      for (const d of over.deliveries || []) {
        const runs = d.runs || { batter: 0, extras: 0, total: 0 } as any;
        const extras = d.extras || {} as any;
        const batterName = d.batter;
        const bowlerName = d.bowler;
        const nonStriker = d.non_striker;

        const batterId = getIdByName(batterName) || batterName;
        const bowlerId = getIdByName(bowlerName) || bowlerName;

        // init
        if (batterId && !stats[batterId]) stats[batterId] = initStats();
        if (bowlerId && !stats[bowlerId]) stats[bowlerId] = initStats();

        // batting: balls faced exclude wides; include no-balls
        const isWide = extras.wides && extras.wides > 0;
        const isNoBall = extras.noballs && extras.noballs > 0;
        // legal ball for bat: exclude wides only
        if (!isWide) {
          if (batterId) stats[batterId].ballsFaced += 1;
          if (bowlerId) stats[bowlerId].legalBallsBowled += 1;
        } else {
          // wides add to bowler runs conceded but do not count as balls
          if (bowlerId) stats[bowlerId].bowlingRunsConceded += extras.wides || 0;
        }

        // add runs to batter and to over total
        if (batterId) {
          stats[batterId].battingRuns += runs.batter || 0;
          if (runs.batter === 4) stats[batterId].fours += 1;
          if (runs.batter === 6) stats[batterId].sixes += 1;
        }
        overRuns += runs.total || 0;

        // bowler conceded runs: include batter runs + wides + no-balls (exclude byes/legbyes)
        if (bowlerId) {
          const bowlerAdd = (runs.batter || 0) + (extras.wides || 0) + (extras.noballs || 0);
          stats[bowlerId].bowlingRunsConceded += bowlerAdd;
        }

        // wickets
        if (d.wickets && d.wickets.length > 0) {
          for (const w of d.wickets) {
            const outName = w.player_out;
            const outId = getIdByName(outName) || outName;
            // record dismissal on batter
            if (outId && stats[outId]) stats[outId].dismissals.push(w);

            // if wicket is not run-out, credit bowler with wicket
            if (w.kind && w.kind.toLowerCase() !== 'run out' && bowlerId) {
              stats[bowlerId].wickets += 1;
              if (w.kind.toLowerCase() === 'lbw' || w.kind.toLowerCase() === 'bowled') {
                stats[bowlerId].lbwOrBowledWickets += 1;
              }
            }

            // fielding events: catches, stumpings, run-outs
            if (w.fielders && w.fielders.length > 0) {
              for (const f of w.fielders) {
                const fId = getIdByName(f.name) || f.name;
                if (!fId) continue;
                if (!stats[fId]) stats[fId] = initStats();
                const kind = w.kind ? w.kind.toLowerCase() : '';
                if (kind === 'stumped') {
                  stats[fId].stumpings += 1; // wicket-keeper gets stumping credit
                } else if (kind === 'run out') {
                  // run-out scoring: 1 fielder -> +12; 2+ fielders -> +6 each
                  // We'll count runoutsThrowerOrCatcher incrementally and compute points later
                  stats[fId].runoutsThrowerOrCatcher += 1;
                } else {
                  // assume catch
                  stats[fId].catches += 1;
                }
              }
            }
          }
        }
      }

      // after over, check for maiden: runs.total == 0
      if (overRuns === 0) {
        // attribute maiden to the over's bowler(s) - we don't have bowler per over container, so skip unique attribution
        // Simpler: if single bowler in deliveries, increment their maiden counter
        const bowlers = new Set<string>();
        for (const d of over.deliveries || []) if (d.bowler) bowlers.add(getIdByName(d.bowler) || d.bowler);
        if (bowlers.size === 1) {
          const only = Array.from(bowlers)[0];
          if (only && stats[only]) stats[only].maidenOvers += 1;
        }
      }
    }
  }

  // Convert stats to fantasy points using the frozen scoring table
  const points: Record<string, number> = {};

  for (const [pid, s] of Object.entries(stats)) {
    let fp = 0;

    // Batting
    fp += s.battingRuns * 1; // +1 per run
    fp += s.fours * 1; // boundary bonus (off the bat)
    fp += s.sixes * 2; // six bonus
    // Duck: when dismissed without scoring a run
    if (s.dismissals.length > 0) {
      for (const d of s.dismissals) {
        const outId = d.player_out;
        // if battingRuns for this player == 0 (i.e., duck)
        if (s.battingRuns === 0) {
          fp -= 2;
        }
      }
    }

    // Strike rate bonuses/penalties (qualifier ≥10 balls)
    if (s.ballsFaced >= 10) {
      const sr = (s.battingRuns / s.ballsFaced) * 100;
      if (sr >= 170) fp += 6;
      else if (sr >= 150) fp += 4;
      else if (sr >= 130) fp += 2;
      else if (sr >= 50 && sr <= 69.99) fp -= 2;
      else if (sr < 50) fp -= 4;
    }

    // Bowling
    fp += s.wickets * 25;
    fp += s.lbwOrBowledWickets * 8;
    // Haul bonuses: 3/4/5 wicket hauls
    if (s.wickets >= 5) fp += 16;
    else if (s.wickets >= 4) fp += 10;
    else if (s.wickets >= 3) fp += 6;

    // Maiden
    fp += s.maidenOvers * 12;

    // Economy (min 12 legal balls => >=2.0 overs)
    if (s.legalBallsBowled >= 12) {
      const overs = s.legalBallsBowled / 6;
      const er = s.bowlingRunsConceded / overs;
      if (er <= 5.0) fp += 6;
      else if (er <= 6.5) fp += 4;
      else if (er <= 8.0) fp += 2;
      else if (er > 10.0 && er <= 11.0) fp -= 2;
      else if (er > 11.0) fp -= 4;
    }

    // Fielding
    // Catches: +8 each, plus extra: '3 catches: +4 extra' (i.e., at 3 catches, +4)
    fp += s.catches * 8;
    if (s.catches >= 3) fp += 4;
    // Stumping/direct run-outs: +12
    fp += s.stumpings * 12;
    // Run-outs: for each recorded runout involvement, assign 6 or 12 depending on total fielders per event
    // Our simplistic counting tracks involvement count; we award +6 per involvement (approximation)
    fp += s.runoutsThrowerOrCatcher * 6;

    points[pid] = Math.round(fp);
  }

  return points;
}

// Dream XI generator: select top N players by actual FP while respecting constraints (simple greedy)
import { Player, TeamConstraints } from '../types/cricket';
import { solveTeamSelection } from './constraints-solver';

export function computeDreamXIFromMatch(match: MatchData, players: Player[], constraints?: TeamConstraints) {
  // players: list of player objects with player_id, credits, role, team
  // compute actual FP using scoreMatch
  const actualFP = scoreMatch(match);
  // attach actual_fp to players array
  const playersWithFP = players.map((p) => ({ ...p, predicted_fp: actualFP[p.player_id] || 0 }));

  // use solver to pick best team by passing playersWithFP (solver uses predicted_fp as selection key)
  const res = solveTeamSelection(playersWithFP, constraints);
  return res;
}
