import { Calculator, SlidersHorizontal } from 'lucide-react';
import type { TeamRelegationAnalysis } from '../types/standings';
import { formatProbabilityPtBr, MAGIC_NUMBER } from '../utils/relegationCalculator';
import { RISK_STYLES } from './riskStyles';
import { TeamCrest } from './TeamCrest';

interface MyTeamCheckerProps {
  teams: TeamRelegationAnalysis[];
  selectedTeamId: string;
  onSelectTeam: (teamId: string) => void;
  onOpenSimulator: (teamId: string) => void;
}

export function MyTeamChecker({
  teams,
  selectedTeamId,
  onSelectTeam,
  onOpenSimulator,
}: MyTeamCheckerProps) {
  const selected =
    teams.find((t) => t.id === selectedTeamId) ??
    teams.find((t) => t.rank === 17) ??
    teams[0];

  if (!selected) return null;

  const style = RISK_STYLES[selected.riskLevel];
  const probLabel = formatProbabilityPtBr(
    selected.relegationProbability,
    selected.hasAnyRelegationOutcome,
    selected.isMathematicallySafe,
    selected.isMathematicallyRelegated,
  );
  const barWidth = Math.min(100, Math.max(selected.relegationProbability > 0 ? 2 : 0, selected.relegationProbability));

  return (
    <section
      aria-label="Diagnóstico do seu time"
      className={`rounded-2xl border bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 p-5 shadow-lg ${style.border}`}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <TeamCrest
            logo={selected.logo}
            name={selected.name}
            abbreviation={selected.abbreviation}
            size="lg"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Raio-X do Clube
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.badge}`}
              >
                {selected.statusLabel}
              </span>
            </div>
            <h2 className="mt-1 text-xl font-extrabold text-white sm:text-2xl">
              {selected.rank}º {selected.name}
            </h2>
            <p className="mt-0.5 text-sm text-slate-300">{selected.verdictText}</p>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-slate-400">
            <Calculator className="h-4 w-4 text-emerald-400" />
            <span className="shrink-0 font-medium">Trocar clube:</span>
            <select
              aria-label="Selecione seu time para ver o cálculo"
              value={selected.id}
              onChange={(e) => onSelectTeam(e.target.value)}
              className="bg-transparent text-sm font-semibold text-white outline-none"
            >
              {teams.map((t) => (
                <option key={t.id} value={t.id} className="bg-slate-900 text-white">
                  {t.rank}º {t.name} ({t.points} pts)
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => onOpenSimulator(selected.id)}
            disabled={selected.remainingGames === 0}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>
              {selected.remainingGames === 0
                ? 'Temporada encerrada'
                : 'Simular próximos jogos'}
            </span>
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-800/90 bg-slate-950/60 p-4 lg:col-span-5">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Probabilidade de Rebaixamento
            </span>
            <span className={`font-mono-num text-3xl font-extrabold ${style.text}`}>
              {probLabel}
            </span>
          </div>
          <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-500 ${style.bar}`}
              style={{ width: `${barWidth}%` }}
            />
          </div>
          <div className="mt-2 flex justify-between text-[11px] text-slate-500">
            <span>0% (Salvo)</span>
            <span>50%</span>
            <span>100% (Z-4)</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
          <div className="rounded-xl border border-slate-800/90 bg-slate-950/60 p-3.5">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Pontos / Jogos
            </span>
            <div className="font-mono-num mt-1.5 text-xl font-bold text-white">
              {selected.points} pts
            </div>
            <div className="mt-0.5 text-xs text-slate-400">
              {selected.played}J · {selected.currentEfficiency.toFixed(1).replace('.', ',')}% apr.
            </div>
          </div>

          <div className="rounded-xl border border-slate-800/90 bg-slate-950/60 p-3.5">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Falta p/ {MAGIC_NUMBER} pts
            </span>
            <div className="font-mono-num mt-1.5 text-xl font-bold text-white">
              {selected.pointsTo45 === 0 ? 'Atingiu!' : `${selected.pointsTo45} pts`}
            </div>
            <div className="mt-0.5 text-xs text-slate-400">
              {selected.pointsTo45 === 0
                ? 'Meta histórica batida'
                : selected.requiredEfficiencyFor45 === null
                  ? 'Meta inalcançável'
                  : `Exige ${selected.requiredEfficiencyFor45.toFixed(0)}% nos ${selected.remainingGames}J`}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800/90 bg-slate-950/60 p-3.5">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Teto Máximo
            </span>
            <div className="font-mono-num mt-1.5 text-xl font-bold text-white">
              {selected.maxPossiblePoints} pts
            </div>
            <div className="mt-0.5 text-xs text-slate-400">
              Restam {selected.remainingGames} jogo{selected.remainingGames === 1 ? '' : 's'}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800/90 bg-slate-950/60 p-3.5">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Projeção Final
            </span>
            <div className="font-mono-num mt-1.5 text-xl font-bold text-white">
              {selected.projectedPoints.toFixed(1).replace('.', ',')} pts
            </div>
            <div className="mt-0.5 text-xs text-slate-400">
              Saldo atual: {selected.goalDiff > 0 ? `+${selected.goalDiff}` : selected.goalDiff}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
