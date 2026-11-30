import { ArrowUpDown, Search, SlidersHorizontal } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { TeamRelegationAnalysis } from '../types/standings';
import { formatProbabilityPtBr } from '../utils/relegationCalculator';
import { RISK_STYLES } from './riskStyles';
import { TeamCrest } from './TeamCrest';

interface RelegationTableProps {
  teams: TeamRelegationAnalysis[];
  selectedTeamId: string;
  onSelectTeam: (teamId: string) => void;
  onOpenSimulator: (teamId: string) => void;
}

type FilterMode = 'all' | 'at_risk' | 'z4' | 'safe';
type SortMode = 'rank' | 'risk_desc' | 'points_to_45';

function getZoneStripe(rank: number, totalTeams: number): string {
  if (rank <= 4) return 'border-l-emerald-500';
  if (rank <= 6) return 'border-l-sky-500';
  if (rank <= 12) return 'border-l-amber-400';
  if (rank > totalTeams - 4) return 'border-l-red-500';
  return 'border-l-slate-700';
}

export function RelegationTable({
  teams,
  selectedTeamId,
  onSelectTeam,
  onOpenSimulator,
}: RelegationTableProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [sortBy, setSortBy] = useState<SortMode>('rank');

  const filteredTeams = useMemo(() => {
    const query = search.trim().toLowerCase();
    const z4Start = Math.max(1, teams.length - 3);

    const list = teams.filter((team) => {
      if (
        query &&
        !team.name.toLowerCase().includes(query) &&
        !team.shortName.toLowerCase().includes(query) &&
        !team.abbreviation.toLowerCase().includes(query)
      ) {
        return false;
      }

      if (filter === 'at_risk') {
        return team.relegationProbability >= 5 && !team.isMathematicallySafe;
      }
      if (filter === 'z4') {
        return team.rank >= z4Start;
      }
      if (filter === 'safe') {
        return team.isMathematicallySafe || team.relegationProbability < 1;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'risk_desc') {
        if (b.relegationProbability !== a.relegationProbability) {
          return b.relegationProbability - a.relegationProbability;
        }
        return b.rank - a.rank;
      }
      if (sortBy === 'points_to_45') {
        if (b.pointsTo45 !== a.pointsTo45) {
          return b.pointsTo45 - a.pointsTo45;
        }
        return b.rank - a.rank;
      }
      return a.rank - b.rank;
    });
  }, [teams, search, filter, sortBy]);

  const filterButtons: Array<{ id: FilterMode; label: string }> = [
    { id: 'all', label: 'Todos (20)' },
    { id: 'at_risk', label: 'Em Risco' },
    { id: 'z4', label: 'Z-4 Atual' },
    { id: 'safe', label: 'Seguros' },
  ];

  return (
    <section
      aria-label="Tabela do Brasileirão e Cálculo de Rebaixamento"
      className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 shadow-lg"
    >
      <div className="flex flex-col gap-3 border-b border-slate-800 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-base font-bold text-white sm:text-lg">
            Classificação &amp; Probabilidade de Rebaixamento
          </h2>
          <p className="text-xs text-slate-400">
            Clique em um clube para ver o raio-x detalhado ou abra o simulador de rodadas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar clube..."
              aria-label="Buscar clube na tabela"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 py-1.5 pr-3 pl-9 text-sm text-slate-100 placeholder:text-slate-500 outline-none focus:border-emerald-500 sm:w-48"
            />
          </div>

          <div className="flex flex-wrap gap-1 rounded-xl border border-slate-800 bg-slate-950 p-1">
            {filterButtons.map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFilter(btn.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  filter === btn.id
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-400">
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
            <select
              aria-label="Ordenar tabela"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortMode)}
              className="bg-transparent font-medium text-slate-200 outline-none"
            >
              <option value="rank" className="bg-slate-900">
                Ordem: Classificação
              </option>
              <option value="risk_desc" className="bg-slate-900">
                Ordem: Maior Risco Z-4
              </option>
              <option value="points_to_45" className="bg-slate-900">
                Ordem: Mais pts p/ 45
              </option>
            </select>
          </label>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <th className="py-3 pr-2 pl-4 text-center">#</th>
              <th className="px-3 py-3">Clube</th>
              <th className="px-2.5 py-3 text-center">P</th>
              <th className="px-2 py-3 text-center">J</th>
              <th className="px-2 py-3 text-center">V</th>
              <th className="px-2 py-3 text-center">E</th>
              <th className="px-2 py-3 text-center">D</th>
              <th className="px-2.5 py-3 text-center">SG</th>
              <th className="px-2.5 py-3 text-center" title="Aproveitamento atual">
                Apr%
              </th>
              <th className="px-2.5 py-3 text-center" title="Jogos restantes">
                Rest.
              </th>
              <th className="px-2.5 py-3 text-center" title="Pontuação máxima possível">
                Máx.
              </th>
              <th className="px-2.5 py-3 text-center" title="Pontos que faltam para 45">
                p/ 45
              </th>
              <th className="px-2.5 py-3 text-center" title="Pontuação final projetada">
                Proj.
              </th>
              <th className="px-3 py-3">Chance de Rebaixamento</th>
              <th className="py-3 pr-4 pl-2 text-right">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {filteredTeams.length === 0 ? (
              <tr>
                <td colSpan={15} className="px-4 py-10 text-center text-sm text-slate-400">
                  Nenhum clube encontrado com os filtros atuais.
                </td>
              </tr>
            ) : (
              filteredTeams.map((team) => {
                const isSelected = team.id === selectedTeamId;
                const style = RISK_STYLES[team.riskLevel];
                const probText = formatProbabilityPtBr(
                  team.relegationProbability,
                  team.hasAnyRelegationOutcome,
                  team.isMathematicallySafe,
                  team.isMathematicallyRelegated,
                );
                const isZ4Zone = team.rank > teams.length - 4;
                const barWidth = Math.min(
                  100,
                  Math.max(team.relegationProbability > 0 ? 3 : 0, team.relegationProbability),
                );

                return (
                  <tr
                    key={team.id}
                    onClick={() => onSelectTeam(team.id)}
                    className={`cursor-pointer border-l-4 transition-colors ${getZoneStripe(
                      team.rank,
                      teams.length,
                    )} ${
                      isSelected
                        ? 'bg-emerald-500/10 hover:bg-emerald-500/15'
                        : isZ4Zone
                          ? 'bg-red-950/15 hover:bg-red-950/25'
                          : 'hover:bg-slate-800/45'
                    }`}
                  >
                    <td className="font-mono-num py-3 pr-2 pl-3 text-center font-bold text-slate-300">
                      {team.rank}
                    </td>

                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <TeamCrest
                          logo={team.logo}
                          name={team.name}
                          abbreviation={team.abbreviation}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-semibold text-white">
                              {team.shortName}
                            </span>
                            <span
                              className={`hidden rounded-full border px-2 py-0.5 text-[10px] font-semibold sm:inline-block ${style.badge}`}
                            >
                              {team.statusLabel}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="font-mono-num px-2.5 py-3 text-center font-extrabold text-white">
                      {team.points}
                    </td>
                    <td className="font-mono-num px-2 py-3 text-center text-slate-300">
                      {team.played}
                    </td>
                    <td className="font-mono-num px-2 py-3 text-center text-slate-300">
                      {team.wins}
                    </td>
                    <td className="font-mono-num px-2 py-3 text-center text-slate-400">
                      {team.draws}
                    </td>
                    <td className="font-mono-num px-2 py-3 text-center text-slate-400">
                      {team.losses}
                    </td>
                    <td
                      className={`font-mono-num px-2.5 py-3 text-center font-medium ${
                        team.goalDiff > 0
                          ? 'text-emerald-400'
                          : team.goalDiff < 0
                            ? 'text-red-400'
                            : 'text-slate-400'
                      }`}
                    >
                      {team.goalDiff > 0 ? `+${team.goalDiff}` : team.goalDiff}
                    </td>
                    <td className="font-mono-num px-2.5 py-3 text-center text-slate-300">
                      {team.currentEfficiency.toFixed(0)}%
                    </td>
                    <td className="font-mono-num px-2.5 py-3 text-center text-slate-300">
                      {team.remainingGames}
                    </td>
                    <td className="font-mono-num px-2.5 py-3 text-center text-slate-300">
                      {team.maxPossiblePoints}
                    </td>
                    <td className="font-mono-num px-2.5 py-3 text-center">
                      {team.pointsTo45 === 0 ? (
                        <span className="text-xs font-semibold text-emerald-400">OK</span>
                      ) : team.requiredEfficiencyFor45 === null ? (
                        <span
                          title="Não atinge mais 45 pontos"
                          className="text-xs font-semibold text-red-400"
                        >
                          —
                        </span>
                      ) : (
                        <span className="font-semibold text-slate-200">
                          +{team.pointsTo45}
                        </span>
                      )}
                    </td>
                    <td className="font-mono-num px-2.5 py-3 text-center text-slate-300">
                      {team.projectedPoints.toFixed(0)}
                    </td>

                    <td className="px-3 py-3">
                      <div className="flex min-w-[140px] items-center gap-2.5">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full rounded-full ${style.bar}`}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                        <span
                          className={`font-mono-num w-14 text-right text-xs font-bold ${style.text}`}
                        >
                          {probText}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 pr-4 pl-2 text-right">
                      <button
                        type="button"
                        disabled={team.remainingGames === 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectTeam(team.id);
                          onOpenSimulator(team.id);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-200 transition hover:border-emerald-500/60 hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <SlidersHorizontal className="h-3 w-3" />
                        <span>Simular</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-800 bg-slate-950/50 px-4 py-3 text-xs text-slate-400 sm:px-5">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
          1º–4º Libertadores
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" />
          5º–6º Pré-Libertadores
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
          7º–12º Sul-Americana
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-red-500" />
          17º–20º Rebaixamento (Z-4)
        </span>
      </div>
    </section>
  );
}
