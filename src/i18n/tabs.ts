// Abas da calculadora, na ordem do app de referência. Os títulos ficam nos dicionários
// (tabs.titles), no idioma ativo e sem emojis.
import { FIGURES, type Figure } from '../lib/model-types.ts';

export type TabKey = 'patient' | Figure | 'about';

export const TABS: readonly TabKey[] = ['patient', ...FIGURES, 'about'];


/** Identificador HTML (id) de cada aba, sem acentos nem sublinhado. */
export const TAB_IDS: Record<TabKey, string> = {
  patient: 'paciente',
  Tabela_Risco_HPV: 'tabela-hpv',
  Nomograma_Modelo_B: 'nomograma',
  Curva_Calibracao: 'calibracao',
  Decision_Curve: 'curva-decisao',
  about: 'sobre',
};
