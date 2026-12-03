// Regras que impedem dados de paciente de entrarem no repositório público.
// Usadas pelo gancho de pre-commit (arquivos em stage) e pelo CI (árvore inteira).

export const PIPELINE_DIR = 'pipeline-data';

/** Arquivos aceitos em pipeline-data/. Qualquer outro nome é rejeitado. */
export const ALLOWED_PIPELINE_FILES: readonly string[] = [
  'VERSION',
  ...(['NIC2', 'NIC3'] as const).flatMap((d) => [
    `Modelo_B_coeficientes_${d}.csv`,
    `Modelo_B_cutoff_${d}.csv`,
    `Modelo_Parcial_coeficientes_${d}.csv`,
    `Modelo_Parcial_cutoff_${d}.csv`,
    `Decision_Curve_${d}.csv`,
    `Curva_Calibracao_${d}.csv`,
    `Resumo_Final_Validacao_${d}.csv`,
    `Resumo_Calibracao_${d}.csv`,
    `Tabela_Risco_HPV_${d}.csv`,
    `Relatorio_Validacao_${d}.txt`,
    `Nomograma_Modelo_B_${d}.png`,
  ]),
];

/** Nomes de arquivos do pipeline que contêm dados individuais de paciente. */
export const BLOCKED_PATTERNS: readonly RegExp[] = [
  /^dataset_/i,
  /^HPV_Tauana_/i,
  /^Predicoes_/i,
  /^Probabilidades_/i,
  /^Fold_/i,
];

export type Violation = { path: string; reason: 'patient-data' | 'not-allowed' | 'csv-outside-pipeline-data' };

function basename(path: string): string {
  const parts = path.split(/[\\/]/);
  return parts[parts.length - 1] ?? path;
}

/** Verifica uma lista de caminhos relativos à raiz do repositório. */
export function checkPaths(paths: readonly string[]): Violation[] {
  const violations: Violation[] = [];
  for (const raw of paths) {
    const path = raw.replace(/\\/g, '/').replace(/^\.\//, '');
    const name = basename(path);
    if (BLOCKED_PATTERNS.some((re) => re.test(name))) {
      violations.push({ path, reason: 'patient-data' });
      continue;
    }
    if (path.startsWith(`${PIPELINE_DIR}/`)) {
      const rel = path.slice(PIPELINE_DIR.length + 1);
      if (!ALLOWED_PIPELINE_FILES.includes(rel)) {
        violations.push({ path, reason: 'not-allowed' });
      }
      continue;
    }
    if (/\.csv$/i.test(name)) {
      violations.push({ path, reason: 'csv-outside-pipeline-data' });
    }
  }
  return violations;
}

const MESSAGES: Record<Violation['reason'], string> = {
  'patient-data': 'contém dados individuais de paciente e NUNCA pode entrar neste repositório',
  'not-allowed': `não está na lista de arquivos permitidos em ${PIPELINE_DIR}/`,
  'csv-outside-pipeline-data': `arquivos CSV só são aceitos dentro de ${PIPELINE_DIR}/`,
};

export function formatViolations(violations: readonly Violation[]): string {
  return violations.map((v) => `  - ${v.path}: ${MESSAGES[v.reason]}`).join('\n');
}
