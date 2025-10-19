import { Player, Team, TeamConstraints, SolverResult, Role } from '../types/cricket';

const DEFAULT_CONSTRAINTS: TeamConstraints = {
  wk: { min: 1, max: 4 },
  bat: { min: 3, max: 6 },
  ar: { min: 1, max: 4 },
  bowl: { min: 3, max: 6 },
  maxFromOneTeam: 7,
  totalBudget: 100,
  teamSize: 11,
};

function countRoles(team: Player[]): Record<Role, number> {
  const counts: Record<Role, number> = { WK: 0, BAT: 0, AR: 0, BOWL: 0 };
  team.forEach(player => {
    if (counts[player.role] !== undefined) {
      counts[player.role]++;
    }
  });
  return counts;
}

function countTeams(team: Player[]): Record<string, number> {
  const counts: Record<string, number> = {};
  team.forEach(player => {
    counts[player.team] = (counts[player.team] || 0) + 1;
  });
  return counts;
}

function calculateTotalCredits(team: Player[]): number {
  return team.reduce((sum, player) => sum + player.credits, 0);
}

function calculateTotalFP(team: Player[]): number {
  return team.reduce((sum, player) => sum + player.predicted_fp, 0);
}

function isValid(team: Player[], constraints: TeamConstraints): boolean {
  const totalCredits = calculateTotalCredits(team);
  if (totalCredits > constraints.totalBudget) return false;

  const roleCounts = countRoles(team);
  for (const r of Object.keys(roleCounts)) {
    const role = r as Role;
    const constraintKey = role.toLowerCase() as keyof Omit<TeamConstraints, 'maxFromOneTeam' | 'totalBudget' | 'teamSize'>;
    const roleConstraint = constraints[constraintKey];
    if (roleConstraint && roleCounts[role] > roleConstraint.max) return false;
  }

  const teamCounts = countTeams(team);
  for (const teamName of Object.keys(teamCounts)) {
    if (teamCounts[teamName] > constraints.maxFromOneTeam) return false;
  }

  if (team.length === constraints.teamSize) {
    for (const r of Object.keys(roleCounts)) {
      const role = r as Role;
      const constraintKey = role.toLowerCase() as keyof Omit<TeamConstraints, 'maxFromOneTeam' | 'totalBudget' | 'teamSize'>;
      const roleConstraint = constraints[constraintKey];
      if (roleConstraint && roleCounts[role] < roleConstraint.min) return false;
    }
  }

  return true;
}

export function solveTeamSelection(
  players: Player[],
  constraints: TeamConstraints = {
    wk: { min: 1, max: 4 },
    bat: { min: 3, max: 6 },
    ar: { min: 1, max: 4 },
    bowl: { min: 3, max: 6 },
    maxFromOneTeam: 7,
    totalBudget: 100,
    teamSize: 11,
  }
): SolverResult {
  // Sort players by predicted fantasy points in descending order
  const sortedPlayers = [...players].sort((a, b) => b.predicted_fp - a.predicted_fp);

  let bestTeam: Player[] = [];
  let maxFP = -1;

  // Two-phase greedy approach
  // Phase 1: Ensure minimum role requirements are met with top players
  let phase1Team: Player[] = [];
  const availablePlayers = [...sortedPlayers];

  for (const role of ['WK', 'BAT', 'AR', 'BOWL']) {
    const roleKey = role.toLowerCase() as 'wk' | 'bat' | 'ar' | 'bowl';
    const min = constraints[roleKey]!.min;
    const playersOfRole = availablePlayers.filter(p => p.role === role);
    
    for (let i = 0; i < min; i++) {
      if (playersOfRole.length > i) {
        const player = playersOfRole[i];
        if (!phase1Team.find(p => p.player_id === player.player_id)) {
          phase1Team.push(player);
          // Remove from available
          const index = availablePlayers.findIndex(p => p.player_id === player.player_id);
          if (index > -1) availablePlayers.splice(index, 1);
        }
      }
    }
  }

  // Phase 2: Fill remaining spots greedily
  let currentTeam = [...phase1Team];
  
  for (const player of availablePlayers) {
    if (currentTeam.length >= constraints.teamSize) break;
    
    const tempTeam = [...currentTeam, player];
    if (isValid(tempTeam, constraints)) {
      currentTeam.push(player);
    }
  }

  // Check if the greedy approach found a valid team
  if (currentTeam.length === constraints.teamSize && isValid(currentTeam, constraints)) {
    bestTeam = currentTeam;
    maxFP = calculateTotalFP(bestTeam);
  } else {
    // Fallback to a second pass with cheaper players if the first pass failed
    const cheaperPlayers = [...players].sort((a, b) => a.credits - b.credits);
    let cheaperTeam: Player[] = [];

    for (const player of cheaperPlayers) {
        if (cheaperTeam.length >= constraints.teamSize) break;
        const tempTeam = [...cheaperTeam, player];
        if (isValid(tempTeam, constraints)) {
            cheaperTeam.push(player);
        }
    }
    if (cheaperTeam.length === constraints.teamSize && isValid(cheaperTeam, constraints)) {
        bestTeam = cheaperTeam;
        maxFP = calculateTotalFP(bestTeam);
    }
  }


  if (bestTeam.length === constraints.teamSize) {
    const finalTeam: Team = {
      players: bestTeam,
      totalCredits: calculateTotalCredits(bestTeam),
      totalPredictedFP: maxFP,
      roleCounts: countRoles(bestTeam),
      teamSplit: countTeams(bestTeam),
    };
    return { success: true, team: finalTeam, constraints };
  }

  return {
    success: false,
    error: `Could not select ${constraints.teamSize} players. Only found ${bestTeam.length} valid players.`,
    constraints
  };
}
