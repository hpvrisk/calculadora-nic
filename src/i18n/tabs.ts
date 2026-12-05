// Abas da calculadora, na ordem do app de referência. Os títulos são os do app, bilíngues e
// iguais nos dois idiomas.
import { FIGURES, type Figure } from '../lib/model-types.ts';

export type TabKey = 'patient' | Figure | 'about';

export const TABS: readonly TabKey[] = ['patient', ...FIGURES, 'about'];

export const TAB_TITLES: Record<TabKey, string> = {
  patient: '🩺 Paciente / Patient',
  Tabela_Risco_HPV: '📋 Tabela de Risco HPV / HPV Risk Table',
  Nomograma_Modelo_B: '📈 Nomograma / Nomogram',
  Curva_Calibracao: '📊 Calibração / Calibration',
  Decision_Curve: '📉 Curva de Decisão / Decision Curve',
  about: 'ℹ️ Sobre / About',
};

/** Identificador HTML (id) de cada aba, sem acentos nem sublinhado. */
export const TAB_IDS: Record<TabKey, string> = {
  patient: 'paciente',
  Tabela_Risco_HPV: 'tabela-hpv',
  Nomograma_Modelo_B: 'nomograma',
  Curva_Calibracao: 'calibracao',
  Decision_Curve: 'curva-decisao',
  about: 'sobre',
};
