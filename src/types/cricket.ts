// Cricket data types based on the problem specification

export interface MatchInfo {
  teams: string[];
  players: Record<string, string[]>;
  registry: {
    people: Record<string, string>; // name -> player_id
  };
  dates: string[];
  venue?: string;
  match_type?: string;
  competition?: string;
}

export interface Delivery {
  batter: string;
  bowler: string;
  non_striker: string;
  runs: {
    batter: number;
    extras: number;
    total: number;
  };
  wickets?: Array<{
    kind: string;
    player_out: string;
    fielders?: Array<{ name: string; substitute?: boolean }>;
  }>;
  extras?: {
    wides?: number;
    noballs?: number;
    legbyes?: number;
    byes?: number;
  };
}

export interface Over {
  over: number;
  deliveries: Delivery[];
}

export interface Innings {
  team: string;
  overs: Over[];
}

export interface MatchData {
  meta?: any;
  info: MatchInfo;
  innings: Innings[];
}

export type Role = 'WK' | 'BAT' | 'AR' | 'BOWL';

export interface Player {
  player_id: string;
  name: string;
  team: string;
  role: Role;
  credits: number;
  predicted_fp: number;
  actual_fp?: number;
  compositeScore?: number;
}

export interface TeamConstraints {
  wk: { min: number; max: number };
  bat: { min: number; max: number };
  ar: { min: number; max: number };
  bowl: { min: number; max: number };
  maxFromOneTeam: number;
  totalBudget: number;
  teamSize: number;
}

export interface SelectedXI {
  players: Player[];
  totalCredits: number;
  totalPredictedFP: number;
  roleCounts: Record<Role, number>;
  teamSplit: Record<string, number>;
}

export type Team = SelectedXI;

export type SolverResult = 
  | { success: true; team: Team; constraints: TeamConstraints }
  | { success: false; error: string; constraints: TeamConstraints };

export interface Attribution {
  feature: string;
  value: number; // The feature's value
  attribution: number; // The SHAP/LIME value
}

export interface PlayerWithAttribution extends Player {
  attributions: Attribution[];
}
