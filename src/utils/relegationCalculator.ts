import type {
  RelegationSummary,
  RiskLevel,
  ScenarioResult,
  TeamRelegationAnalysis,
  TeamStanding,
} from '../types/standings';

export const TOTAL_ROUNDS = 38;
export const MAGIC_NUMBER = 45;
export const RELEGATION_SPOTS = 4;
export const MONTE_CARLO_ITERATIONS = 4000;
export const SCENARIO_ITERATIONS = 2000;

interface SimTeamState {
  id: string;
  name: string;
  points: number;
  wins: number;
  goalDiff: number;
  goalsFor: number;
  remainingGames: number;
  pWin: number;
  pDraw: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function deriveSeed(teams: TeamStanding[], extra = ''): number {
  const signature =
    teams
      .map((t) => `${t.id}:${t.played}:${t.points}:${t.wins}:${t.goalDiff}`)
      .join('|') + (extra ? `|${extra}` : '');

  let hash = 2166136261;
  for (let i = 0; i < signature.length; i += 1) {
    hash ^= signature.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function compareTeamsCbf(
  a: Pick<TeamStanding, 'points' | 'wins' | 'goalDiff' | 'goalsFor' | 'name'>,
  b: Pick<TeamStanding, 'points' | 'wins' | 'goalDiff' | 'goalsFor' | 'name'>,
): number {
  if (b.points !== a.points) return b.points - a.points;
  if (b.wins !== a.wins) return b.wins - a.wins;
  if (b.goalDiff !== a.goalDiff) return b.goalDiff - a.goalDiff;
  if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
  return a.name.localeCompare(b.name, 'pt-BR');
}

function getRemainingGames(team: TeamStanding): number {
  return Math.max(0, TOTAL_ROUNDS - team.played);
}

export function checkMathematicallyRelegated(
  team: TeamStanding,
  teams: TeamStanding[],
): boolean {
  const safeCutoffCount = Math.max(0, teams.length - RELEGATION_SPOTS);
  const allFinished = teams.every((t) => getRemainingGames(t) === 0);
  if (allFinished) {
    return team.rank > safeCutoffCount;
  }

  const remaining = getRemainingGames(team);
  const maxPts = team.points + remaining * 3;
  const maxWins = team.wins + remaining;

  let unreachableAhead = 0;
  for (const other of teams) {
    if (other.id === team.id) continue;
    if (
      other.points > maxPts ||
      (other.points === maxPts && other.wins > maxWins)
    ) {
      unreachableAhead += 1;
    }
  }

  return unreachableAhead >= safeCutoffCount;
}

export function checkMathematicallySafe(
  team: TeamStanding,
  teams: TeamStanding[],
): boolean {
  const safeCutoffCount = Math.max(0, teams.length - RELEGATION_SPOTS);
  const allFinished = teams.every((t) => getRemainingGames(t) === 0);
  if (allFinished) {
    return team.rank <= safeCutoffCount;
  }

  let permanentlyBehind = 0;
  for (const other of teams) {
    if (other.id === team.id) continue;
    const otherRemaining = getRemainingGames(other);
    const otherMaxPts = other.points + otherRemaining * 3;
    const otherMaxWins = other.wins + otherRemaining;

    if (
      otherMaxPts < team.points ||
      (otherMaxPts === team.points && otherMaxWins < team.wins)
    ) {
      permanentlyBehind += 1;
    }
  }

  return permanentlyBehind >= RELEGATION_SPOTS;
}

function getMatchProbabilities(team: TeamStanding): {
  pWin: number;
  pDraw: number;
  smoothedPpg: number;
} {
  // Suavização Bayesiana (prior equivalente a 6 jogos com aproveitamento médio ~45%)
  const smoothedPpg = clamp((team.points + 6 * 1.36) / (team.played + 6), 0.55, 2.35);
  const pDraw = 0.27;
  const pWin = clamp((smoothedPpg - pDraw) / 3, 0.08, 0.72);
  return { pWin, pDraw, smoothedPpg };
}

function simulateGamesForTeam(
  state: {
    points: number;
    wins: number;
    goalDiff: number;
    goalsFor: number;
  },
  gamesCount: number,
  pWin: number,
  pDraw: number,
  rand: () => number,
): void {
  for (let g = 0; g < gamesCount; g += 1) {
    const roll = rand();
    if (roll < pWin) {
      state.points += 3;
      state.wins += 1;
      state.goalDiff += 1.35;
      state.goalsFor += 1.8;
    } else if (roll < pWin + pDraw) {
      state.points += 1;
      state.goalsFor += 0.9;
    } else {
      state.goalDiff -= 1.35;
      state.goalsFor += 0.6;
    }
  }
}

function classifyRisk(
  probability: number,
  isMathematicallySafe: boolean,
  isMathematicallyRelegated: boolean,
): { riskLevel: RiskLevel; statusLabel: string } {
  if (isMathematicallyRelegated) {
    return { riskLevel: 'relegated', statusLabel: 'Rebaixado' };
  }
  if (isMathematicallySafe) {
    return { riskLevel: 'safe', statusLabel: 'Salvo' };
  }
  if (probability < 0.5) {
    return { riskLevel: 'safe', statusLabel: 'Seguro' };
  }
  if (probability >= 60) {
    return { riskLevel: 'critical', statusLabel: 'Risco Crítico' };
  }
  if (probability >= 30) {
    return { riskLevel: 'high', statusLabel: 'Risco Alto' };
  }
  if (probability >= 10) {
    return { riskLevel: 'moderate', statusLabel: 'Atenção' };
  }
  return { riskLevel: 'low', statusLabel: 'Risco Baixo' };
}

function buildVerdictText(
  team: TeamStanding,
  remainingGames: number,
  pointsTo45: number,
  requiredEfficiencyFor45: number | null,
  isMathematicallyRelegated: boolean,
  isMathematicallySafe: boolean,
  probability: number,
): string {
  if (isMathematicallyRelegated) {
    return remainingGames === 0
      ? `Encerrou o campeonato em ${team.rank}º lugar com ${team.points} pontos, dentro do Z-4.`
      : `Mesmo vencendo todos os ${remainingGames} jogos restantes, não alcança mais o 16º colocado.`;
  }

  if (isMathematicallySafe) {
    return remainingGames === 0
      ? `Permaneceu na Série A ao terminar em ${team.rank}º lugar com ${team.points} pontos.`
      : `Matematicamente garantido na Série A: pelo menos 4 clubes não conseguem mais ultrapassá-lo.`;
  }

  if (pointsTo45 === 0) {
    return `Já atingiu a marca histórica de ${MAGIC_NUMBER} pontos. Chance residual de queda de ${probability.toFixed(1).replace('.', ',')}%.`;
  }

  if (requiredEfficiencyFor45 === null) {
    return `Não alcança mais os ${MAGIC_NUMBER} pontos (teto de ${team.points + remainingGames * 3} pts); depende de tropeços dos rivais do Z-4.`;
  }

  return `Falta${pointsTo45 === 1 ? '' : 'm'} ${pointsTo45} ponto${pointsTo45 === 1 ? '' : 's'} para ${MAGIC_NUMBER} pts (exige ${Math.round(requiredEfficiencyFor45)}% de aproveitamento nos ${remainingGames} jogos restantes).`;
}

export function formatProbabilityPtBr(
  probability: number,
  hasAnyRelegationOutcome: boolean,
  isMathematicallySafe: boolean,
  isMathematicallyRelegated: boolean,
): string {
  if (isMathematicallyRelegated) return '100%';
  if (isMathematicallySafe) return '0%';
  if (!hasAnyRelegationOutcome || probability === 0) return '0%';
  if (probability < 0.1) return '< 0,1%';
  if (probability > 99.9) return '> 99,9%';
  return `${probability.toFixed(1).replace('.', ',')}%`;
}

export function calculateRelegationTable(teams: TeamStanding[]): {
  analysis: TeamRelegationAnalysis[];
  summary: RelegationSummary;
} {
  if (teams.length === 0) {
    return {
      analysis: [],
      summary: {
        projectedCutoff16th: MAGIC_NUMBER,
        projectedCutoff17th: MAGIC_NUMBER - 1,
        teamsAtRiskCount: 0,
        averageRound: 0,
        remainingRoundsMax: TOTAL_ROUNDS,
        highestRiskTeamId: null,
        seasonFinished: false,
      },
    };
  }

  const sortedTeams = [...teams].sort(compareTeamsCbf).map((t, idx) => ({
    ...t,
    rank: idx + 1,
  }));

  const simBase: SimTeamState[] = sortedTeams.map((team) => {
    const { pWin, pDraw } = getMatchProbabilities(team);
    return {
      id: team.id,
      name: team.name,
      points: team.points,
      wins: team.wins,
      goalDiff: team.goalDiff,
      goalsFor: team.goalsFor,
      remainingGames: getRemainingGames(team),
      pWin,
      pDraw,
    };
  });

  const relegationCounts = new Map<string, number>();
  const finalPointsTotals = new Map<string, number>();
  for (const t of sortedTeams) {
    relegationCounts.set(t.id, 0);
    finalPointsTotals.set(t.id, 0);
  }

  const allFinished = simBase.every((t) => t.remainingGames === 0);
  const safeCutoffIndex = Math.max(0, sortedTeams.length - RELEGATION_SPOTS);
  const rand = mulberry32(deriveSeed(sortedTeams));

  let sum16thPoints = 0;
  let sum17thPoints = 0;

  if (allFinished) {
    for (let i = 0; i < sortedTeams.length; i += 1) {
      const team = sortedTeams[i];
      finalPointsTotals.set(team.id, team.points);
      if (i >= safeCutoffIndex) {
        relegationCounts.set(team.id, MONTE_CARLO_ITERATIONS);
      }
    }
    sum16thPoints = (sortedTeams[safeCutoffIndex - 1]?.points ?? MAGIC_NUMBER) * MONTE_CARLO_ITERATIONS;
    sum17thPoints = (sortedTeams[safeCutoffIndex]?.points ?? MAGIC_NUMBER - 1) * MONTE_CARLO_ITERATIONS;
  } else {
    for (let iter = 0; iter < MONTE_CARLO_ITERATIONS; iter += 1) {
      const iterTable = simBase.map((t) => ({
        id: t.id,
        name: t.name,
        points: t.points,
        wins: t.wins,
        goalDiff: t.goalDiff,
        goalsFor: t.goalsFor,
      }));

      for (let i = 0; i < simBase.length; i += 1) {
        const base = simBase[i];
        if (base.remainingGames > 0) {
          simulateGamesForTeam(
            iterTable[i],
            base.remainingGames,
            base.pWin,
            base.pDraw,
            rand,
          );
        }
      }

      iterTable.sort(compareTeamsCbf);

      for (let pos = 0; pos < iterTable.length; pos += 1) {
        const row = iterTable[pos];
        finalPointsTotals.set(
          row.id,
          (finalPointsTotals.get(row.id) ?? 0) + row.points,
        );
        if (pos >= safeCutoffIndex) {
          relegationCounts.set(row.id, (relegationCounts.get(row.id) ?? 0) + 1);
        }
      }

      sum16thPoints += iterTable[safeCutoffIndex - 1]?.points ?? MAGIC_NUMBER;
      sum17thPoints += iterTable[safeCutoffIndex]?.points ?? MAGIC_NUMBER - 1;
    }
  }

  const analysis: TeamRelegationAnalysis[] = sortedTeams.map((team) => {
    const remainingGames = getRemainingGames(team);
    const maxPossiblePoints = team.points + remainingGames * 3;
    const maxPossibleWins = team.wins + remainingGames;
    const currentEfficiency =
      team.played > 0 ? Math.round((team.points / (team.played * 3)) * 1000) / 10 : 0;

    const pointsTo45 = Math.max(0, MAGIC_NUMBER - team.points);
    const requiredEfficiencyFor45 =
      pointsTo45 === 0
        ? 0
        : remainingGames > 0 && pointsTo45 <= remainingGames * 3
          ? Math.round((pointsTo45 / (remainingGames * 3)) * 1000) / 10
          : null;

    const { smoothedPpg } = getMatchProbabilities(team);
    const simulatedAvgPoints =
      (finalPointsTotals.get(team.id) ?? team.points * MONTE_CARLO_ITERATIONS) /
      MONTE_CARLO_ITERATIONS;
    const projectedPoints =
      remainingGames === 0
        ? team.points
        : Math.round((simulatedAvgPoints * 0.75 + (team.points + remainingGames * smoothedPpg) * 0.25) * 10) /
          10;

    const isMathematicallyRelegated = checkMathematicallyRelegated(team, sortedTeams);
    const isMathematicallySafe =
      !isMathematicallyRelegated && checkMathematicallySafe(team, sortedTeams);

    const relCount = relegationCounts.get(team.id) ?? 0;
    const hasAnyRelegationOutcome = relCount > 0;

    let relegationProbability: number;
    if (isMathematicallyRelegated) {
      relegationProbability = 100;
    } else if (isMathematicallySafe) {
      relegationProbability = 0;
    } else if (relCount === 0) {
      relegationProbability = 0;
    } else {
      const rawPct = (relCount / MONTE_CARLO_ITERATIONS) * 100;
      relegationProbability = Math.max(0.1, Math.round(rawPct * 10) / 10);
    }

    const { riskLevel, statusLabel } = classifyRisk(
      relegationProbability,
      isMathematicallySafe,
      isMathematicallyRelegated,
    );

    const verdictText = buildVerdictText(
      team,
      remainingGames,
      pointsTo45,
      requiredEfficiencyFor45,
      isMathematicallyRelegated,
      isMathematicallySafe,
      relegationProbability,
    );

    return {
      ...team,
      remainingGames,
      maxPossiblePoints,
      maxPossibleWins,
      currentEfficiency,
      pointsTo45,
      requiredEfficiencyFor45,
      projectedPoints,
      relegationProbability,
      hasAnyRelegationOutcome,
      isMathematicallySafe,
      isMathematicallyRelegated,
      riskLevel,
      statusLabel,
      verdictText,
    };
  });

  const teamsAtRiskCount = analysis.filter(
    (t) => t.relegationProbability >= 10 && !t.isMathematicallySafe,
  ).length;

  const averageRound =
    Math.round(
      (sortedTeams.reduce((sum, t) => sum + t.played, 0) / sortedTeams.length) * 10,
    ) / 10;

  const remainingRoundsMax = Math.max(
    ...sortedTeams.map((t) => getRemainingGames(t)),
  );

  const highestRiskTeam =
    [...analysis].sort((a, b) => {
      if (b.relegationProbability !== a.relegationProbability) {
        return b.relegationProbability - a.relegationProbability;
      }
      return b.rank - a.rank;
    })[0] ?? null;

  return {
    analysis,
    summary: {
      projectedCutoff16th: Math.round(sum16thPoints / MONTE_CARLO_ITERATIONS),
      projectedCutoff17th: Math.round(sum17thPoints / MONTE_CARLO_ITERATIONS),
      teamsAtRiskCount,
      averageRound,
      remainingRoundsMax,
      highestRiskTeamId: highestRiskTeam?.id ?? null,
      seasonFinished: allFinished,
    },
  };
}

export function simulateTeamScenario(
  teamId: string,
  teams: TeamStanding[],
  wins: number,
  draws: number,
  losses: number,
): ScenarioResult {
  const sortedTeams = [...teams].sort(compareTeamsCbf).map((t, idx) => ({
    ...t,
    rank: idx + 1,
  }));
  const target = sortedTeams.find((t) => t.id === teamId);

  if (!target) {
    return {
      finalPoints: 0,
      finalWins: 0,
      relegationProbability: 0,
      hasAnyRelegationOutcome: false,
      projectedRank: 0,
      reachesMagic45: false,
      verdict: 'Clube não encontrado para simulação.',
    };
  }

  const remaining = getRemainingGames(target);
  const safeWins = clamp(Math.floor(wins), 0, remaining);
  const safeDraws = clamp(Math.floor(draws), 0, remaining - safeWins);
  const safeLosses = clamp(Math.floor(losses), 0, remaining - safeWins - safeDraws);
  const unallocated = Math.max(0, remaining - safeWins - safeDraws - safeLosses);

  const baseTargetPts = target.points + safeWins * 3 + safeDraws;
  const baseTargetWins = target.wins + safeWins;
  const baseTargetGd = target.goalDiff + safeWins * 1.35 - safeLosses * 1.35;
  const baseTargetGf =
    target.goalsFor + safeWins * 1.8 + safeDraws * 0.9 + safeLosses * 0.6;

  if (remaining === 0) {
    const relegated = target.rank > sortedTeams.length - RELEGATION_SPOTS;
    return {
      finalPoints: target.points,
      finalWins: target.wins,
      relegationProbability: relegated ? 100 : 0,
      hasAnyRelegationOutcome: relegated,
      projectedRank: target.rank,
      reachesMagic45: target.points >= MAGIC_NUMBER,
      verdict: relegated
        ? 'Temporada encerrada dentro da zona de rebaixamento.'
        : 'Temporada encerrada fora do Z-4.',
    };
  }

  const simOthers = sortedTeams.map((team) => {
    const { pWin, pDraw } = getMatchProbabilities(team);
    return {
      id: team.id,
      name: team.name,
      points: team.points,
      wins: team.wins,
      goalDiff: team.goalDiff,
      goalsFor: team.goalsFor,
      remainingGames: getRemainingGames(team),
      pWin,
      pDraw,
    };
  });

  const safeCutoffIndex = Math.max(0, sortedTeams.length - RELEGATION_SPOTS);
  const rand = mulberry32(
    deriveSeed(sortedTeams, `${teamId}:${safeWins}-${safeDraws}-${safeLosses}`),
  );

  let relegatedCount = 0;
  let rankSum = 0;
  let finalPtsSum = 0;
  let finalWinsSum = 0;

  for (let iter = 0; iter < SCENARIO_ITERATIONS; iter += 1) {
    const iterTable = simOthers.map((t) => {
      if (t.id === teamId) {
        return {
          id: t.id,
          name: t.name,
          points: baseTargetPts,
          wins: baseTargetWins,
          goalDiff: baseTargetGd,
          goalsFor: baseTargetGf,
        };
      }
      return {
        id: t.id,
        name: t.name,
        points: t.points,
        wins: t.wins,
        goalDiff: t.goalDiff,
        goalsFor: t.goalsFor,
      };
    });

    for (let i = 0; i < simOthers.length; i += 1) {
      const base = simOthers[i];
      if (base.id === teamId) {
        if (unallocated > 0) {
          simulateGamesForTeam(
            iterTable[i],
            unallocated,
            base.pWin,
            base.pDraw,
            rand,
          );
        }
        finalPtsSum += iterTable[i].points;
        finalWinsSum += iterTable[i].wins;
      } else if (base.remainingGames > 0) {
        simulateGamesForTeam(
          iterTable[i],
          base.remainingGames,
          base.pWin,
          base.pDraw,
          rand,
        );
      }
    }

    iterTable.sort(compareTeamsCbf);
    const pos = iterTable.findIndex((t) => t.id === teamId);
    rankSum += pos + 1;
    if (pos >= safeCutoffIndex) {
      relegatedCount += 1;
    }
  }

  const finalPoints = Math.round(finalPtsSum / SCENARIO_ITERATIONS);
  const finalWins = Math.round(finalWinsSum / SCENARIO_ITERATIONS);
  const projectedRank = Math.round(rankSum / SCENARIO_ITERATIONS);
  const hasAnyRelegationOutcome = relegatedCount > 0;
  const rawPct = (relegatedCount / SCENARIO_ITERATIONS) * 100;
  const relegationProbability =
    relegatedCount === 0
      ? 0
      : relegatedCount === SCENARIO_ITERATIONS
        ? 100
        : Math.max(0.1, Math.round(rawPct * 10) / 10);

  const reachesMagic45 = finalPoints >= MAGIC_NUMBER;

  let verdict: string;
  if (relegationProbability === 0) {
    verdict = `Cenário excelente! Com ${finalPoints} pontos, o ${target.shortName} escapa do rebaixamento em 100% das simulações.`;
  } else if (relegationProbability < 10) {
    verdict = `Cenário muito favorável: ${finalPoints} pontos garantem permanência quase certa (${relegationProbability.toFixed(1).replace('.', ',')}% de risco).`;
  } else if (relegationProbability < 40) {
    verdict = `Cenário apertado: com ${finalPoints} pontos, o ${target.shortName} ainda corre risco moderado (${relegationProbability.toFixed(1).replace('.', ',')}%).`;
  } else if (relegationProbability < 100) {
    verdict = `Cenário perigoso: ${finalPoints} pontos deixam o ${target.shortName} com alta chance de cair (${relegationProbability.toFixed(1).replace('.', ',')}%).`;
  } else {
    verdict = `Com essa sequência (${finalPoints} pts), o ${target.shortName} termina no Z-4 em todas as simulações.`;
  }

  return {
    finalPoints,
    finalWins,
    relegationProbability,
    hasAnyRelegationOutcome,
    projectedRank,
    reachesMagic45,
    verdict,
  };
}
