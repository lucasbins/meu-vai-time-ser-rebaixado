export interface TeamStanding {
  id: string;
  rank: number;
  name: string;
  shortName: string;
  abbreviation: string;
  logo: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
  note?: string | null;
}

export interface StandingsResponse {
  season: string;
  seasonDisplayName: string;
  updatedAt: string;
  source: 'espn' | 'fallback';
  teams: TeamStanding[];
  warning?: string;
}

export type RiskLevel =
  | 'relegated'
  | 'critical'
  | 'high'
  | 'moderate'
  | 'low'
  | 'safe';

export interface TeamRelegationAnalysis extends TeamStanding {
  remainingGames: number;
  maxPossiblePoints: number;
  maxPossibleWins: number;
  currentEfficiency: number;
  pointsTo45: number;
  requiredEfficiencyFor45: number | null;
  projectedPoints: number;
  relegationProbability: number;
  hasAnyRelegationOutcome: boolean;
  isMathematicallySafe: boolean;
  isMathematicallyRelegated: boolean;
  riskLevel: RiskLevel;
  statusLabel: string;
  verdictText: string;
}

export interface RelegationSummary {
  projectedCutoff16th: number;
  projectedCutoff17th: number;
  teamsAtRiskCount: number;
  averageRound: number;
  remainingRoundsMax: number;
  highestRiskTeamId: string | null;
  seasonFinished: boolean;
}

export interface ScenarioResult {
  finalPoints: number;
  finalWins: number;
  relegationProbability: number;
  hasAnyRelegationOutcome: boolean;
  projectedRank: number;
  reachesMagic45: boolean;
  verdict: string;
}
