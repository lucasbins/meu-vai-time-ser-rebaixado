import { FALLBACK_STANDINGS } from '../data/fallbackStandings';
import type { StandingsResponse } from '../types/standings';
import { parseEspnStandings } from './espnParser';

const ESPN_DIRECT_URL =
  'https://site.api.espn.com/apis/v2/sports/soccer/bra.1/standings?lang=pt';

export async function fetchBrasileiraoStandings(
  season?: string,
): Promise<StandingsResponse> {
  const query = season ? `?season=${encodeURIComponent(season)}` : '';

  // 1. Tenta primeiro o endpoint serverless (/api/standings) da Vercel / Vite dev server
  try {
    const response = await fetch(`/api/standings${query}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) {
      const data = (await response.json()) as StandingsResponse;
      if (Array.isArray(data?.teams) && data.teams.length > 0) {
        return data;
      }
    }
  } catch {
    // Continua para tentativa direta na ESPN
  }

  // 2. Fallback: consulta direta à API pública da ESPN no navegador
  try {
    const directUrl = season
      ? `${ESPN_DIRECT_URL}&season=${encodeURIComponent(season)}`
      : ESPN_DIRECT_URL;
    const response = await fetch(directUrl, {
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) {
      const raw = await response.json();
      return parseEspnStandings(raw, season);
    }
  } catch {
    // Continua para os dados offline de demonstração
  }

  // 3. Fallback final offline para manter o simulador utilizável
  return {
    ...FALLBACK_STANDINGS,
    updatedAt: new Date().toISOString(),
  };
}
