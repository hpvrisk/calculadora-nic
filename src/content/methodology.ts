// Conteúdo numérico da página "Como o modelo foi desenvolvido" e dos cartões da tela inicial.
//
// Cada valor é copiado da origem indicada, com todas as casas; o arredondamento é feito só na
// exibição (src/i18n/format.ts). Os arquivos de origem ficam no pipeline local (fora deste
// repositório, porque as pastas do pipeline também têm dados de paciente) e não podem ser
// trazidos para cá: veja scripts/data-guard.ts. Depois de um retreino, atualize estes valores
// e as origens anotadas (README, "Atualizar os modelos após um retreino").
//
// Os pontos de corte NÃO estão aqui: vêm de src/generated/models.json, os mesmos da calculadora.
// Valores sem origem encontrada ficam null e aparecem como "[a definir]".
import models from '../generated/models.json';
import type { ModelSet, Outcome } from '../lib/model-types';

/** Coorte de desenvolvimento. Origem: Documentacao_Calculadora_NIC2_NIC3_v4.pdf, p. 13 (NIC2+) e p. 19 (NIC3+). */
export const COHORT = {
  size: 1689,
  cases: { nic2: 597, nic3: 517 } satisfies Record<Outcome, number>,
  /** Prevalência em %, como no PDF: "597 (35.3%)" e "517 (30.6%)". */
  prevalence: { nic2: 35.3, nic3: 30.6 } satisfies Record<Outcome, number>,
} as const;

/** Sem origem nos arquivos do projeto: exibidos como "[a definir]". */
export const STUDY_PERIOD: string | null = null;
export const CANDIDATE_PREDICTORS: number | null = null;
export const CITATION: string | null = null;

export type OutcomeMetrics = {
  /** AUC no próprio conjunto de desenvolvimento. */
  aucApparent: number;
  /** AUC média da validação cruzada (5 folds). */
  aucCrossValidated: number;
  /** AUC corrigida pelo otimismo (bootstrap, 1000 reamostragens), quando disponível. */
  aucBootstrapCorrected: number | null;
  /** Brier aparente, quando disponível. */
  brier: number | null;
  /**
   * Versão do pipeline em que as métricas foram estimadas, quando difere da do modelo publicado.
   * O NIC2+ publicado é o v2.3, reajustado sem a variável álcool; as métricas são do v2.1.
   */
  estimatedOnVersion: string | null;
};

export const METRICS: Record<Outcome, OutcomeMetrics> = {
  nic2: {
    // nomograma_calc_nic2_DCA_v2/nomograma_calc_nic2_DCA_v2/Modelo_B_metricas.csv:2, coluna AUC (v2.1)
    aucApparent: 0.8557063400028224,
    // nomograma_calc_nic2_DCA_v2/nomograma_calc_nic2_DCA_v2/Resumo_Final_Validacao.csv:2, coluna Média (v2.1)
    aucCrossValidated: 0.8446607100173236,
    aucBootstrapCorrected: null,
    brier: null,
    estimatedOnVersion: '2.1',
  },
  nic3: {
    // nomograma_calc_nic3_DCA_v2/nomograma_calc_nic3_DCA_v2/Modelo_B_metricas.csv:2, coluna AUC
    aucApparent: 0.8514590938797605,
    // nomograma_calc_nic3_DCA_v2/nomograma_calc_nic3_DCA_v2/Resumo_Final_Validacao.csv:2, coluna Média
    aucCrossValidated: 0.840572555727085,
    // nomograma_calc_nic3_DCA_v2/nomograma_calc_nic3_DCA_v2/Resumo_Bootstrap_NIC3.csv:2, coluna Corrigido
    aucBootstrapCorrected: 0.8433778482166912,
    // nomograma_calc_nic3_DCA_v2/nomograma_calc_nic3_DCA_v2/Resumo_Bootstrap_NIC3.csv:3, coluna Aparente
    brier: 0.14135197549795442,
    estimatedOnVersion: null,
  },
};

const MODELS = models as ModelSet;

/** Ponto de corte de Youden do modelo estendido: o mesmo usado pela calculadora. */
export const cutoff = (outcome: Outcome): number => MODELS[outcome].extended.cutoff;

/** OR ajustado de uma variável do modelo estendido (exp do coeficiente). */
export const oddsRatio = (outcome: Outcome, variable: string): number => {
  const beta = MODELS[outcome].extended.coefficients[variable];
  if (beta === undefined) throw new Error(`variável ${variable} ausente do modelo ${outcome}`);
  return Math.exp(beta);
};

/** Variáveis do modelo estendido que o formulário pergunta (as fixas, como o álcool do NIC3+ v2.1, ficam de fora). */
export const MODEL_GENOTYPES = ['HPV16', 'HPV18', 'HPV31', 'HPV45', 'HPV51', 'HPV52', 'HPV33_58', 'HPV56_59_66', 'HPV35_39_68'] as const;
export const MODEL_CLINICAL = ['Citologia_risco', 'Idade', 'Paridade_num', 'Tabagismo_bin', 'Nao_utiliza_contraceptivo', 'Menopausa'] as const;

export interface GenotypeRisk {
  /** Rótulo do genótipo, igual nos dois idiomas. */
  genotype: string;
  /** Proporção (%) de NIC2+ entre as mulheres positivas para o genótipo. */
  cin2: number;
  /** Proporção (%) de NIC3+ entre as mulheres positivas para o genótipo. */
  cin3: number;
}

/**
 * Risco observado por genótipo na coorte. Coinfecções contam em mais de uma linha.
 * NIC2+: nomograma_calc_nic2_DCA_v2/nomograma_calc_nic2_DCA_v2/Tabela_Risco_HPV.csv:2-10, coluna "NIC2+ Risk (%)".
 * NIC3+: nomograma_calc_nic3_DCA_v2/nomograma_calc_nic3_DCA_v2/Tabela_Risco_HPV_NIC3.csv:2-10, coluna "NIC3+ Risk (%)".
 * Na ordem dos arquivos; a página ordena pelo risco de NIC2+.
 */
export const GENOTYPE_RISK: readonly GenotypeRisk[] = [
  { genotype: 'HPV16', cin2: 73.31189710610933, cin3: 66.55948553054662 },
  { genotype: 'HPV18', cin2: 67.85714285714286, cin3: 66.07142857142857 },
  { genotype: 'HPV45', cin2: 47.69230769230769, cin3: 35.38461538461539 },
  { genotype: 'HPV33/58', cin2: 54.973821989528794, cin3: 50.261780104712045 },
  { genotype: 'HPV31', cin2: 67.21311475409836, cin3: 60.65573770491803 },
  { genotype: 'HPV52', cin2: 50.53763440860215, cin3: 43.01075268817204 },
  { genotype: 'HPV35/39/68', cin2: 48.57142857142857, cin3: 36.666666666666664 },
  { genotype: 'HPV51', cin2: 52.94117647058823, cin3: 36.76470588235294 },
  { genotype: 'HPV56/59/66', cin2: 35.88235294117647, cin3: 27.647058823529413 },
];

/** Genótipos ordenados do maior para o menor risco de NIC2+. */
export const genotypeRiskSorted = (): GenotypeRisk[] => [...GENOTYPE_RISK].sort((a, b) => b.cin2 - a.cin2);
