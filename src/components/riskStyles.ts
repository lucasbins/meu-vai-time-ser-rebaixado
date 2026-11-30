import type { RiskLevel } from '../types/standings';

export interface RiskStyleConfig {
  badge: string;
  bar: string;
  text: string;
  border: string;
}

export const RISK_STYLES: Record<RiskLevel, RiskStyleConfig> = {
  relegated: {
    badge: 'border-red-500/40 bg-red-500/20 text-red-200',
    bar: 'bg-red-500',
    text: 'text-red-400',
    border: 'border-red-500/30',
  },
  critical: {
    badge: 'border-red-500/35 bg-red-500/15 text-red-300',
    bar: 'bg-red-500',
    text: 'text-red-400',
    border: 'border-red-500/25',
  },
  high: {
    badge: 'border-orange-500/35 bg-orange-500/15 text-orange-300',
    bar: 'bg-orange-500',
    text: 'text-orange-400',
    border: 'border-orange-500/25',
  },
  moderate: {
    badge: 'border-amber-500/35 bg-amber-500/15 text-amber-300',
    bar: 'bg-amber-400',
    text: 'text-amber-300',
    border: 'border-amber-500/25',
  },
  low: {
    badge: 'border-sky-500/30 bg-sky-500/15 text-sky-300',
    bar: 'bg-sky-400',
    text: 'text-sky-300',
    border: 'border-sky-500/25',
  },
  safe: {
    badge: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
    bar: 'bg-emerald-500',
    text: 'text-emerald-400',
    border: 'border-emerald-500/25',
  },
};
