import { describe, expect, it } from 'vitest';
import { parseEspnStandings } from './espnParser';

describe('parseEspnStandings', () => {
  it('interpreta JSON padrão da ESPN e ordena pelos critérios da CBF', () => {
    const raw = {
      children: [
        {
          season: { year: 2026 },
          standings: {
            seasonDisplayName: 'Brasileirão 2026',
            entries: [
              {
                team: {
                  id: '10',
                  displayName: 'Clube B',
                  shortDisplayName: 'Clube B',
                  abbreviation: 'CLB',
                  logos: [{ href: 'https://example.com/b.png' }],
                },
                stats: [
                  { name: 'gamesPlayed', value: 10 },
                  { name: 'wins', value: 4 },
                  { name: 'ties', value: 3 },
                  { name: 'losses', value: 3 },
                  { name: 'pointsFor', value: 12 },
                  { name: 'pointsAgainst', value: 10 },
                  { name: 'pointDifferential', value: 2 },
                  { name: 'points', value: 15 },
                ],
              },
              {
                team: {
                  id: '20',
                  displayName: 'Clube A',
                  shortDisplayName: 'Clube A',
                  abbreviation: 'CLA',
                  logos: [{ href: 'https://example.com/a.png' }],
                },
                stats: [
                  { name: 'matchesPlayed', value: 10 },
                  { name: 'wins', value: 5 },
                  { name: 'draws', value: 0 },
                  { name: 'losses', value: 5 },
                  { name: 'goalsFor', value: 14 },
                  { name: 'goalsAgainst', value: 13 },
                  { name: 'goalDifference', value: 1 },
                  { name: 'points', value: 15 },
                ],
              },
            ],
          },
        },
      ],
    };

    const parsed = parseEspnStandings(raw, '2026');
    expect(parsed.source).toBe('espn');
    expect(parsed.season).toBe('2026');
    expect(parsed.teams).toHaveLength(2);
    // Mesmo com 15 pontos, Clube A tem 5 vitórias contra 4 de Clube B
    expect(parsed.teams[0].name).toBe('Clube A');
    expect(parsed.teams[0].rank).toBe(1);
    expect(parsed.teams[1].name).toBe('Clube B');
    expect(parsed.teams[1].rank).toBe(2);
  });

  it('lança erro quando a tabela vem vazia', () => {
    expect(() => parseEspnStandings({ children: [{ standings: { entries: [] } }] })).toThrow();
  });
});
