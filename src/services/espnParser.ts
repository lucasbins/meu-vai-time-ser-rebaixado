import type { StandingsResponse, TeamStanding } from '../types/standings';

interface EspnStat {
  name?: string;
  type?: string;
  abbreviation?: string;
  value?: number;
  displayValue?: string;
}

interface EspnEntry {
  team?: {
    id?: string | number;
    name?: string;
    displayName?: string;
    shortDisplayName?: string;
    abbreviation?: string;
    logos?: Array<{ href?: string }>;
  };
  stats?: EspnStat[];
  note?: { description?: string };
}

interface EspnPayload {
  children?: Array<{
    season?: { year?: number | string };
    standings?: {
      season?: number | string;
      seasonDisplayName?: string;
      entries?: EspnEntry[];
    };
  }>;
  standings?: {
    season?: number | string;
    seasonDisplayName?: string;
    entries?: EspnEntry[];
  };
}

function readNumericStat(stats: EspnStat[] | undefined, candidateNames: string[]): number {
  if (!Array.isArray(stats)) return 0;
  for (const name of candidateNames) {
    const found = stats.find(
      (s) => s && (s.name === name || s.type === name || s.abbreviation === name),
    );
    if (found && typeof found.value === 'number' && Number.isFinite(found.value)) {
      return found.value;
    }
    if (found && typeof found.displayValue === 'string') {
      const parsed = Number(found.displayValue);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return 0;
}

export function compareStandingsCbf(a: TeamStanding, b: TeamStanding): number {
  if (b.points !== a.points) return b.points - a.points;
  if (b.wins !== a.wins) return b.wins - a.wins;
  if (b.goalDiff !== a.goalDiff) return b.goalDiff - a.goalDiff;
  if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
  return a.name.localeCompare(b.name, 'pt-BR');
}

export function parseEspnStandings(
  rawData: unknown,
  requestedSeason?: string,
): StandingsResponse {
  const payload = (rawData ?? {}) as EspnPayload;
  const standingsGroup = payload.children?.[0]?.standings ?? payload.standings;
  const entries = standingsGroup?.entries ?? [];

  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error('Tabela da ESPN vazia ou em formato inesperado.');
  }

  const teams: TeamStanding[] = entries
    .map((entry) => {
      const team = entry.team ?? {};
      const stats = entry.stats ?? [];

      const played = readNumericStat(stats, ['gamesPlayed', 'matchesPlayed', 'GP']);
      const wins = readNumericStat(stats, ['wins', 'W']);
      const draws = readNumericStat(stats, ['ties', 'draws', 'D', 'T']);
      const losses = readNumericStat(stats, ['losses', 'L']);
      const goalsFor = readNumericStat(stats, ['pointsFor', 'goalsFor', 'GF', 'F']);
      const goalsAgainst = readNumericStat(stats, [
        'pointsAgainst',
        'goalsAgainst',
        'GA',
        'A',
      ]);
      const rawDiff = readNumericStat(stats, [
        'pointDifferential',
        'goalDifference',
        'GD',
      ]);
      const goalDiff =
        rawDiff !== 0 || (goalsFor === 0 && goalsAgainst === 0)
          ? rawDiff
          : goalsFor - goalsAgainst;
      const points = readNumericStat(stats, ['points', 'PTS', 'P']);

      const name = team.displayName || team.name || 'Clube';
      const shortName = team.shortDisplayName || team.name || name;
      const abbreviation =
        team.abbreviation ||
        shortName
          .replace(/[^A-Za-z]/g, '')
          .slice(0, 3)
          .toUpperCase() ||
        'CLB';

      return {
        id: String(team.id ?? abbreviation),
        rank: 0,
        name,
        shortName,
        abbreviation,
        logo: team.logos?.[0]?.href ?? '',
        played,
        wins,
        draws,
        losses,
        goalsFor,
        goalsAgainst,
        goalDiff,
        points,
        note: entry.note?.description ?? null,
      };
    })
    .sort(compareStandingsCbf)
    .map((team, index) => ({
      ...team,
      rank: index + 1,
    }));

  const season = String(
    requestedSeason ||
      standingsGroup?.season ||
      payload.children?.[0]?.season?.year ||
      new Date().getFullYear(),
  );

  const seasonDisplayName =
    standingsGroup?.seasonDisplayName || `Brasileirão Série A ${season}`;

  return {
    season,
    seasonDisplayName,
    updatedAt: new Date().toISOString(),
    source: 'espn',
    teams,
  };
}
