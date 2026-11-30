# Meu Time Vai Ser Rebaixado? — Brasileirão Série A (Z-4)

Aplicação web em **React + TypeScript + Vite + Tailwind CSS**, preparada para deploy na **Vercel**, que busca a classificação atualizada do **Campeonato Brasileiro Série A** e calcula as probabilidades matemáticas e estatísticas de rebaixamento para cada clube.

## Funcionalidades

- **Tabela ao vivo do Brasileirão Série A** via Serverless Function da Vercel (`/api/standings`) consultando os dados públicos da ESPN (`bra.1`), com fallback automático no cliente e tabela offline de demonstração.
- **Raio-X do Clube**: escolha qualquer time para ver posição, pontuação, aproveitamento, distância para os **45 pontos**, aproveitamento exigido nos jogos restantes, teto máximo e projeção final.
- **Cálculo de Rebaixamento (Z-4)**:
  - Verificação matemática exata de **Salvo** (`0%`) e **Rebaixado** (`100%`).
  - Simulação de **Monte Carlo (4.000 cenários)** respeitando rigorosamente os critérios de desempate da CBF (**Pontos > Vitórias > Saldo de Gols > Gols Pró**).
- **Simulador de Rodadas**: teste combinações personalizadas de vitórias, empates e derrotas para os jogos restantes do seu time e veja o impacto na probabilidade de queda.
- **Filtros e ordenação**: filtre por *Todos*, *Em Risco*, *Z-4 Atual* ou *Seguros*, busque pelo nome e ordene por classificação, risco de rebaixamento ou pontos para 45.

## Tecnologias

- React 19 + TypeScript
- Vite 6 + Tailwind CSS v4
- Lucide React (ícones)
- Vitest (testes unitários)
- Vercel Serverless Functions (`api/standings.js`)

## Como rodar localmente

```bash
npm install
npm run dev
```

Para executar os testes unitários e o build de produção:

```bash
npm test
npm run build
```

## Deploy na Vercel

1. Suba este repositório para o GitHub (ou GitLab/Bitbucket).
2. Importe o projeto na [Vercel](https://vercel.com) — o arquivo `vercel.json` e a pasta `api/` já estão configurados automaticamente para Vite + Serverless Function (`/api/standings`).
3. Ou faça deploy direto via CLI:

```bash
npx vercel --prod
```
