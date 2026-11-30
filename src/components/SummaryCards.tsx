import { AlertTriangle, Calendar, ShieldCheck, TrendingDown } from 'lucide-react';
import type { RelegationSummary, TeamRelegationAnalysis } from '../types/standings';
import { formatProbabilityPtBr, MAGIC_NUMBER } from '../utils/relegationCalculator';

interface SummaryCardsProps {
  summary: RelegationSummary;
  analysis: TeamRelegationAnalysis[];
}

export function SummaryCards({ summary, analysis }: SummaryCardsProps) {
  const highestRiskTeam =
    analysis.find((t) => t.id === summary.highestRiskTeamId) ?? null;

  const formattedHighestRisk = highestRiskTeam
    ? formatProbabilityPtBr(
        highestRiskTeam.relegationProbability,
        highestRiskTeam.hasAnyRelegationOutcome,
        highestRiskTeam.isMathematicallySafe,
        highestRiskTeam.isMathematicallyRelegated,
      )
    : '0%';

  return (
    <section
      aria-label="Resumo do rebaixamento"
      className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4"
    >
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-sm">
        <div className="flex items-center justify-between text-xs font-medium text-slate-400">
          <span>Corte Projetado (16º)</span>
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-mono-num text-2xl font-bold text-white">
            {summary.projectedCutoff16th} pts
          </span>
          <span className="text-xs text-slate-400">
            meta segura: {MAGIC_NUMBER} pts
          </span>
        </div>
        <p className="mt-1.5 text-xs text-slate-400">
          17º lugar projetado com{' '}
          <span className="font-semibold text-slate-200">
            {summary.projectedCutoff17th} pts
          </span>
        </p>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-sm">
        <div className="flex items-center justify-between text-xs font-medium text-slate-400">
          <span>Clubes Ameaçados (≥ 10%)</span>
          <AlertTriangle className="h-4 w-4 text-amber-400" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-mono-num text-2xl font-bold text-white">
            {summary.teamsAtRiskCount}
          </span>
          <span className="text-xs text-slate-400">de {analysis.length} clubes</span>
        </div>
        <p className="mt-1.5 text-xs text-slate-400">
          4 clubes caem para a Série B ao fim da 38ª rodada
        </p>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-sm">
        <div className="flex items-center justify-between text-xs font-medium text-slate-400">
          <span>Maior Risco Atual</span>
          <TrendingDown className="h-4 w-4 text-red-400" />
        </div>
        <div className="mt-2 flex items-baseline justify-between gap-2">
          <span className="truncate text-lg font-bold text-white">
            {highestRiskTeam ? highestRiskTeam.shortName : '—'}
          </span>
          <span className="font-mono-num text-2xl font-bold text-red-400">
            {formattedHighestRisk}
          </span>
        </div>
        <p className="mt-1.5 text-xs text-slate-400">
          {highestRiskTeam
            ? `${highestRiskTeam.rank}º lugar · ${highestRiskTeam.points} pts em ${highestRiskTeam.played} jogos`
            : 'Sem dados'}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-sm">
        <div className="flex items-center justify-between text-xs font-medium text-slate-400">
          <span>Estágio do Campeonato</span>
          <Calendar className="h-4 w-4 text-sky-400" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-mono-num text-2xl font-bold text-white">
            Rodada {summary.averageRound.toFixed(0)}
          </span>
          <span className="text-xs text-slate-400">de 38</span>
        </div>
        <p className="mt-1.5 text-xs text-slate-400">
          {summary.seasonFinished
            ? 'Temporada encerrada (tabela definitiva)'
            : `Até ${summary.remainingRoundsMax} jogo${summary.remainingRoundsMax === 1 ? '' : 's'} restante${summary.remainingRoundsMax === 1 ? '' : 's'}`}
        </p>
      </div>
    </section>
  );
}
