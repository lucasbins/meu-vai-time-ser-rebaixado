const ESPN_STANDINGS_URL =
  'https://site.api.espn.com/apis/v2/sports/soccer/bra.1/standings?lang=pt';

const SEASON_REGEX = /^20(1[5-9]|2[0-9]|30)$/;

function readNumericStat(stats, candidateNames) {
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

function compareTeamsCbf(a, b) {
  if (b.points !== a.points) return b.points - a.points;
  if (b.wins !== a.wins) return b.wins - a.wins;
  if (b.goalDiff !== a.goalDiff) return b.goalDiff - a.goalDiff;
  if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
  return a.name.localeCompare(b.name, 'pt-BR');
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');

  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    return res.status(204).end();
  }

  const rawSeason = typeof req.query?.season === 'string' ? req.query.season.trim() : '';
  const validSeason = SEASON_REGEX.test(rawSeason) ? rawSeason : '';
  const targetUrl = validSeason
    ? `${ESPN_STANDINGS_URL}&season=${encodeURIComponent(validSeason)}`
    : ESPN_STANDINGS_URL;

  try {
    const response = await fetch(targetUrl, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'MeuTimeVaiSerRebaixado/1.0 (Brasileirao Z4 Monitor)',
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      return res.status(502).json({
        error: `Falha ao consultar a API da ESPN (HTTP ${response.status}).`,
      });
    }

    const data = await response.json();
    const standingsGroup = data?.children?.[0]?.standings ?? data?.standings;
    const entries = standingsGroup?.entries ?? [];

    if (!Array.isArray(entries) || entries.length === 0) {
      return res.status(502).json({
        error: 'A API da ESPN retornou uma tabela vazia para a temporada solicitada.',
      });
    }

    const teams = entries
      .map((entry) => {
        const team = entry?.team ?? {};
        const stats = entry?.stats ?? [];

        const played = readNumericStat(stats, ['gamesPlayed', 'matchesPlayed', 'GP']);
        const wins = readNumericStat(stats, ['wins', 'W']);
        const draws = readNumericStat(stats, ['ties', 'draws', 'D', 'T']);
        const losses = readNumericStat(stats, ['losses', 'L']);
        const goalsFor = readNumericStat(stats, ['pointsFor', 'goalsFor', 'GF', 'F']);
        const goalsAgainst = readNumericStat(stats, ['pointsAgainst', 'goalsAgainst', 'GA', 'A']);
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
          note: entry?.note?.description ?? null,
        };
      })
      .sort(compareTeamsCbf)
      .map((team, index) => ({
        ...team,
        rank: index + 1,
      }));

    const season = String(
      validSeason ||
        standingsGroup?.season ||
        data?.children?.[0]?.season?.year ||
        new Date().getFullYear(),
    );
    const seasonDisplayName =
      standingsGroup?.seasonDisplayName ||
      data?.children?.[0]?.standings?.seasonDisplayName ||
      `Brasileirão Série A ${season}`;

    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');

    return res.status(200).json({
      season,
      seasonDisplayName,
      updatedAt: new Date().toISOString(),
      source: 'espn',
      teams,
    });
  } catch (error) {
    return res.status(502).json({
      error:
        error instanceof Error
          ? `Erro ao buscar dados do Brasileirão: ${error.message}`
          : 'Erro inesperado ao buscar dados do Brasileirão.',
    });
  }
}
