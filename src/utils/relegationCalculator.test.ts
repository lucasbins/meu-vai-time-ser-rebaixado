import { describe, expect, it } from 'vitest';
import { FALLBACK_STANDINGS } from '../data/fallbackStandings';
import type { TeamStanding } from '../types/standings';
import {
  calculateRelegationTable,
  simulateTeamScenario,
} from './relegationCalculator';

describe('calculateRelegationTable', () => {
  it('mantém a soma das probabilidades próxima de 400% em uma tabela de 20 clubes', () => {
    const { analysis } = calculateRelegationTable(FALLBACK_STANDINGS.teams);
    expect(analysis).toHaveLength(20);

    const sum = analysis.reduce((acc, t) => acc + t.relegationProbability, 0);
    expect(sum).toBeGreaterThanOrEqual(395);
    expect(sum).toBeLessThanOrEqual(405);
  });

  it('marca corretamente clube matematicamente salvo e clube matematicamente rebaixado', () => {
    const customTeams: TeamStanding[] = FALLBACK_STANDINGS.teams.map((t, idx) => {
      if (idx === 0) {
        return { ...t, played: 36, points: 80, wins: 25 };
      }
      if (idx >= 16 && idx < 19) {
        return { ...t, played: 36, points: 36, wins: 9 };
      }
      if (idx === 19) {
        // Restam 2 jogos (máx 6 pts -> teto 28 pts), enquanto 16º tem 40 pts
        return { ...t, played: 36, points: 22, wins: 5 };
      }
      return { ...t, played: 36, points: 40 + (15 - idx), wins: 11 };
    });

    const { analysis } = calculateRelegationTable(customTeams);
    const leader = analysis[0];
    const last = analysis[19];

    expect(leader.isMathematicallySafe).toBe(true);
    expect(leader.relegationProbability).toBe(0);
    expect(leader.riskLevel).toBe('safe');

    expect(last.isMathematicallyRelegated).toBe(true);
    expect(last.relegationProbability).toBe(100);
    expect(last.riskLevel).toBe('relegated');
  });

  it('retorna 0% para 1º–16º e 100% para 17º–20º quando os 38 jogos terminaram', () => {
    const finishedTeams: TeamStanding[] = FALLBACK_STANDINGS.teams.map((t) => ({
      ...t,
      played: 38,
    }));

    const { analysis, summary } = calculateRelegationTable(finishedTeams);
    expect(summary.seasonFinished).toBe(true);

    for (const team of analysis) {
      if (team.rank <= 16) {
        expect(team.relegationProbability).toBe(0);
        expect(team.isMathematicallySafe).toBe(true);
      } else {
        expect(team.relegationProbability).toBe(100);
        expect(team.isMathematicallyRelegated).toBe(true);
      }
    }
  });
});

describe('simulateTeamScenario', () => {
  it('reduz a chance de rebaixamento quando o time vence todos os jogos restantes vs. perde todos', () => {
    const target = FALLBACK_STANDINGS.teams[16]; // 17º lugar
    const remaining = 38 - target.played;

    const bestCase = simulateTeamScenario(
      target.id,
      FALLBACK_STANDINGS.teams,
      remaining,
      0,
      0,
    );
    const worstCase = simulateTeamScenario(
      target.id,
      FALLBACK_STANDINGS.teams,
      0,
      0,
      remaining,
    );

    expect(bestCase.finalPoints).toBe(target.points + remaining * 3);
    expect(worstCase.finalPoints).toBe(target.points);
    expect(bestCase.relegationProbability).toBeLessThan(
      worstCase.relegationProbability,
    );
  });
});
