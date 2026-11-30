import { AlertCircle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Header } from './components/Header';
import { MethodologySection } from './components/MethodologySection';
import { MyTeamChecker } from './components/MyTeamChecker';
import { RelegationTable } from './components/RelegationTable';
import { ScenarioSimulatorModal } from './components/ScenarioSimulatorModal';
import { SummaryCards } from './components/SummaryCards';
import { fetchBrasileiraoStandings } from './services/standingsApi';
import type { StandingsResponse } from './types/standings';
import { calculateRelegationTable } from './utils/relegationCalculator';

export function App() {
  const [season, setSeason] = useState<string>('');
  const [data, setData] = useState<StandingsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [simulatorTeamId, setSimulatorTeamId] = useState<string | null>(null);

  const loadStandings = useCallback(async (targetSeason: string) => {
    setLoading(true);
    try {
      const result = await fetchBrasileiraoStandings(targetSeason || undefined);
      setData(result);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStandings(season);
  }, [season, loadStandings]);

  const { analysis, summary } = useMemo(() => {
    return calculateRelegationTable(data?.teams ?? []);
  }, [data]);

  useEffect(() => {
    if (analysis.length === 0) return;
    setSelectedTeamId((current) => {
      if (current && analysis.some((t) => t.id === current)) {
        return current;
      }
      const seventeenth = analysis.find((t) => t.rank === 17);
      return seventeenth?.id ?? analysis[0].id;
    });
  }, [analysis]);

  const simulatorTeam = useMemo(
    () => analysis.find((t) => t.id === simulatorTeamId) ?? null,
    [analysis, simulatorTeamId],
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Header
        season={season}
        seasonDisplayName={data?.seasonDisplayName ?? 'Brasileirão Série A'}
        source={data?.source ?? 'espn'}
        updatedAt={data?.updatedAt ?? new Date().toISOString()}
        loading={loading}
        onSeasonChange={setSeason}
        onRefresh={() => void loadStandings(season)}
      />

      <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        {data?.warning && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>{data.warning}</span>
          </div>
        )}

        {loading && !data ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-28 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/70"
                />
              ))}
            </div>
            <div className="h-56 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/70" />
            <div className="h-96 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/70" />
          </div>
        ) : (
          <>
            <SummaryCards summary={summary} analysis={analysis} />

            <MyTeamChecker
              teams={analysis}
              selectedTeamId={selectedTeamId}
              onSelectTeam={setSelectedTeamId}
              onOpenSimulator={setSimulatorTeamId}
            />

            <RelegationTable
              teams={analysis}
              selectedTeamId={selectedTeamId}
              onSelectTeam={setSelectedTeamId}
              onOpenSimulator={setSimulatorTeamId}
            />

            <MethodologySection />
          </>
        )}
      </main>

      <footer className="border-t border-slate-900 py-6 text-center text-xs text-slate-500">
        Brasileirão Série A · Monitor de Rebaixamento (Z-4) · Pronto para deploy na Vercel
      </footer>

      <ScenarioSimulatorModal
        team={simulatorTeam}
        allTeams={data?.teams ?? []}
        onClose={() => setSimulatorTeamId(null)}
      />
    </div>
  );
}

export default App;
