import { RefreshCw, ShieldAlert } from 'lucide-react';

interface HeaderProps {
  season: string;
  seasonDisplayName: string;
  source: 'espn' | 'fallback';
  updatedAt: string;
  loading: boolean;
  onSeasonChange: (season: string) => void;
  onRefresh: () => void;
}

const SEASON_OPTIONS = [
  { value: '', label: 'Temporada Atual' },
  { value: '2026', label: 'Brasileirão 2026' },
  { value: '2025', label: 'Brasileirão 2025' },
  { value: '2024', label: 'Brasileirão 2024' },
];

function formatUpdatedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'agora';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function Header({
  season,
  seasonDisplayName,
  source,
  updatedAt,
  loading,
  onSeasonChange,
  onRefresh,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-red-500/30 bg-gradient-to-br from-red-500/20 to-amber-500/10 text-red-400 shadow-lg shadow-red-950/30">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                Meu Time Vai Ser Rebaixado?
              </h1>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                Série A
              </span>
            </div>
            <p className="text-xs text-slate-400 sm:text-sm">
              {seasonDisplayName} · Cálculo matemático do Z-4 e projeção de permanência
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium ${
              source === 'espn'
                ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/25 bg-amber-500/10 text-amber-300'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                source === 'espn' ? 'animate-pulse bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span>
              {source === 'espn' ? 'Dados ao vivo (ESPN)' : 'Modo demonstração'}
            </span>
            <span className="text-slate-400">· {formatUpdatedAt(updatedAt)}</span>
          </div>

          <select
            aria-label="Selecionar temporada"
            value={season}
            onChange={(e) => onSeasonChange(e.target.value)}
            disabled={loading}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 outline-none transition hover:border-slate-600 focus:border-emerald-500 disabled:opacity-60 sm:text-sm"
          >
            {SEASON_OPTIONS.map((opt) => (
              <option key={opt.value || 'current'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Atualizar</span>
          </button>
        </div>
      </div>
    </header>
  );
}
