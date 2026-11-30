import { BookOpen, Cpu, Scale, Trophy } from 'lucide-react';
import { MAGIC_NUMBER, MONTE_CARLO_ITERATIONS } from '../utils/relegationCalculator';

export function MethodologySection() {
  const items = [
    {
      icon: Cpu,
      title: `${MONTE_CARLO_ITERATIONS.toLocaleString('pt-BR')} Simulações Monte Carlo`,
      text: 'Cada rodada restante dos 20 clubes é simulada milhares de vezes com probabilidades ajustadas por suavização Bayesiana do aproveitamento atual.',
    },
    {
      icon: Scale,
      title: 'Critérios Oficiais da CBF',
      text: 'Todos os empates na tabela e nas simulações respeitam exatamente a ordem da CBF: Pontos, Vitórias, Saldo de Gols e Gols Pró.',
    },
    {
      icon: Trophy,
      title: `Marca Histórica dos ${MAGIC_NUMBER} Pontos`,
      text: 'Nos pontos corridos com 20 clubes, 45 pontos garantem permanência na grande maioria das edições. O painel mostra quantos pontos e qual aproveitamento ainda faltam.',
    },
    {
      icon: BookOpen,
      title: 'Salvo / Rebaixado Matemático',
      text: 'Quando 4 rivais não podem mais alcançar a pontuação máxima do clube, ele é marcado como Salvo (0%). Quando o clube não alcança mais o 16º lugar, aparece como Rebaixado (100%).',
    },
  ];

  return (
    <section
      aria-label="Metodologia do cálculo"
      className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5 sm:p-6"
    >
      <h2 className="text-base font-bold text-white sm:text-lg">
        Como o cálculo de rebaixamento funciona?
      </h2>
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-4"
            >
              <Icon className="h-5 w-5 text-emerald-400" />
              <h3 className="mt-2.5 text-sm font-semibold text-white">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{item.text}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
