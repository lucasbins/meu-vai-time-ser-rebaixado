import { Minus, Plus, RotateCcw, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { TeamRelegationAnalysis, TeamStanding } from '../types/standings';
import {
  formatProbabilityPtBr,
  MAGIC_NUMBER,
  simulateTeamScenario,
} from '../utils/relegationCalculator';
import { TeamCrest } from './TeamCrest';

interface ScenarioSimulatorModalProps {
  team: TeamRelegationAnalysis | null;
  allTeams: TeamStanding[];
  onClose: () => void;
}

export function ScenarioSimulatorModal({
  team,
  allTeams,
  onClose,
}: ScenarioSimulatorModalProps) {
  const remaining = team?.remainingGames ?? 0;

  const [wins, setWins] = useState(0);
  const [draws, setDraws] = useState(0);
  const [losses, setLosses] = useState(0);

  useEffect(() => {
    if (!team) return;
    const rem = team.remainingGames;
    const avgWins = Math.min(
      rem,
      Math.round((team.currentEfficiency / 100) * rem * 0.72),
    );
    const avgDraws = Math.min(rem - avgWins, Math.round(rem * 0.27));
    const avgLosses = Math.max(0, rem - avgWins - avgDraws);
    setWins(avgWins);
    setDraws(avgDraws);
    setLosses(avgLosses);
  }, [team]);

  useEffect(() => {
    if (!team) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [team, onClose]);

  const scenario = useMemo(() => {
    if (!team) return null;
    return simulateTeamScenario(team.id, allTeams, wins, draws, losses);
  }, [team, allTeams, wins, draws, losses]);

  if (!team || !scenario) return null;

  const usedGames = wins + draws + losses;
  const unallocated = Math.max(0, remaining - usedGames);

  const updateCount = (
    kind: 'wins' | 'draws' | 'losses',
    delta: number,
  ): void => {
    if (delta > 0 && usedGames >= remaining) return;
    if (kind === 'wins') {
      setWins((prev) => Math.max(0, Math.min(remaining - draws - losses, prev + delta)));
    } else if (kind === 'draws') {
      setDraws((prev) => Math.max(0, Math.min(remaining - wins - losses, prev + delta)));
    } else {
      setLosses((prev) => Math.max(0, Math.min(remaining - wins - draws, prev + delta)));
    }
  };

  const applyPreset = (preset: 'perfect' | 'magic45' | 'current' | 'worst') => {
    if (preset === 'perfect') {
      setWins(remaining);
      setDraws(0);
      setLosses(0);
      return;
    }
    if (preset === 'worst') {
      setWins(0);
      setDraws(0);
      setLosses(remaining);
      return;
    }
    if (preset === 'magic45') {
      const needed = Math.max(0, MAGIC_NUMBER - team.points);
      const w = Math.min(remaining, Math.ceil(needed / 3));
      const ptsWithW = w * 3;
      let adjW = w;
      let adjD = 0;
      if (ptsWithW - needed >= 2 && adjW > 0) {
        adjW -= 1;
        adjD = Math.min(remaining - adjW, Math.max(0, needed - adjW * 3));
      }
      const adjL = Math.max(0, remaining - adjW - adjD);
      setWins(adjW);
      setDraws(adjD);
      setLosses(adjL);
      return;
    }
    // current
    const avgWins = Math.min(
      remaining,
      Math.round((team.currentEfficiency / 100) * remaining * 0.72),
    );
    const avgDraws = Math.min(remaining - avgWins, Math.round(remaining * 0.27));
    setWins(avgWins);
    setDraws(avgDraws);
    setLosses(Math.max(0, remaining - avgWins - avgDraws));
  };

  const probFormatted = formatProbabilityPtBr(
    scenario.relegationProbability,
    scenario.hasAnyRelegationOutcome,
    scenario.relegationProbability === 0 && !scenario.hasAnyRelegationOutcome,
    scenario.relegationProbability === 100,
  );

  const deltaRisk = scenario.relegationProbability - team.relegationProbability;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="simulator-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <TeamCrest
              logo={team.logo}
              name={team.name}
              abbreviation={team.abbreviation}
              size="md"
            />
            <div>
              <h3 id="simulator-modal-title" className="text-lg font-bold text-white">
                Simulador: {team.name}
              </h3>
              <p className="text-xs text-slate-400">
                {team.rank}º lugar · {team.points} pts atuais · {remaining} jogo
                {remaining === 1 ? '' : 's'} restante{remaining === 1 ? '' : 's'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar simulador"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>Defina os resultados dos próximos jogos:</span>
            <span className="font-mono-num font-semibold text-slate-200">
              Alocados: {usedGames}/{remaining}
              {unallocated > 0 ? ` (${unallocated} simulado${unallocated === 1 ? '' : 's'} pela IA)` : ''}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => applyPreset('perfect')}
              className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
            >
              Campanha Perfeita
            </button>
            <button
              type="button"
              onClick={() => applyPreset('magic45')}
              className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-xs font-semibold text-sky-300 hover:bg-sky-500/20"
            >
              Buscar {MAGIC_NUMBER} pts
            </button>
            <button
              type="button"
              onClick={() => applyPreset('current')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              <RotateCcw className="h-3 w-3" />
              Ritmo Atual
            </button>
            <button
              type="button"
              onClick={() => applyPreset('worst')}
              className="rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-300 hover:bg-red-500/20"
            >
              Pior Cenário
            </button>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3">
            {[
              {
                key: 'wins' as const,
                label: 'Vitórias (+3)',
                value: wins,
                accent: 'text-emerald-400',
              },
              {
                key: 'draws' as const,
                label: 'Empates (+1)',
                value: draws,
                accent: 'text-amber-300',
              },
              {
                key: 'losses' as const,
                label: 'Derrotas (0)',
                value: losses,
                accent: 'text-red-400',
              },
            ].map((item) => (
              <div
                key={item.key}
                className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-center"
              >
                <div className="text-xs font-medium text-slate-400">{item.label}</div>
                <div className={`font-mono-num my-2 text-2xl font-extrabold ${item.accent}`}>
                  {item.value}
                </div>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    aria-label={`Diminuir ${item.label}`}
                    onClick={() => updateCount(item.key, -1)}
                    disabled={item.value <= 0}
                    className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700 disabled:opacity-40"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Aumentar ${item.label}`}
                    onClick={() => updateCount(item.key, 1)}
                    disabled={usedGames >= remaining}
                    className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700 disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/80 p-4">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-slate-400">
                Pontos Finais
              </span>
              <div className="font-mono-num mt-1 text-xl font-extrabold text-white">
                {scenario.finalPoints} pts
              </div>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-slate-400">
                Posição Média
              </span>
              <div className="font-mono-num mt-1 text-xl font-extrabold text-white">
                {scenario.projectedRank}º
              </div>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-slate-400">
                Nova Chance Z-4
              </span>
              <div
                className={`font-mono-num mt-1 text-xl font-extrabold ${
                  scenario.relegationProbability >= 50
                    ? 'text-red-400'
                    : scenario.relegationProbability >= 15
                      ? 'text-amber-300'
                      : 'text-emerald-400'
                }`}
              >
                {probFormatted}
              </div>
            </div>
          </div>

          <div className="mt-3 border-t border-slate-800 pt-3 text-xs leading-relaxed text-slate-300">
            <p>{scenario.verdict}</p>
            <p className="mt-1 text-slate-400">
              Variação em relação à projeção atual:{' '}
              <span
                className={`font-mono-num font-semibold ${
                  deltaRisk < 0
                    ? 'text-emerald-400'
                    : deltaRisk > 0
                      ? 'text-red-400'
                      : 'text-slate-300'
                }`}
              >
                {deltaRisk > 0 ? '+' : ''}
                {deltaRisk.toFixed(1).replace('.', ',')} p.p.
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
