// Textos em português. Os textos de telas, campos, resultado, abas e aviso legal são os do app de
// referência v2.3; os demais (validação, privacidade, acessibilidade) são do site.
// "**texto**" marca negrito, como no app (veja src/i18n/rich.ts).
export const pt = {
  meta: {
    siteTitle: 'Calculadora de Risco de Câncer do Colo do Útero',
    siteDescription:
      'Calculadora de risco para previsão de NIC2+/NIC3+ entre mulheres atendidas em ambulatório de colposcopia, considerando variáveis clínicas e laboratoriais.',
  },
  nav: {
    back: '← Voltar',
    switchTo: 'English',
    switchToLabel: 'Ver esta tela em inglês',
    skipToContent: 'Pular para o conteúdo',
  },
  outcome: {
    nic2: 'NIC2+',
    nic3: 'NIC3+',
  },
  top: {
    title: '🧬 Calculadora de Risco de Câncer do Colo do Útero',
    subtitle: 'Escolha o tipo de avaliação de risco que deseja realizar.',
    diagnosticButton: '▶ Risco de Diagnóstico (NIC2+ / NIC3+)',
    diagnosticDesc: 'Previsão de lesão de alto grau (NIC2+ ou NIC3+) em mulheres atendidas em ambulatório de colposcopia.',
    recurrenceButton: '▶ Risco de Persistência / Recidiva Pós-Tratamento',
    recurrenceDesc: 'Previsão de persistência ou recidiva da lesão após tratamento (em desenvolvimento).',
  },
  diagnostic: {
    pageTitle: 'Risco de Diagnóstico (NIC2+ / NIC3+)',
    subtitle:
      'Calculadora de risco para previsão de NIC2+/NIC3+ entre mulheres atendidas em ambulatório de colposcopia, considerando variáveis clínicas e laboratoriais.',
    choose: 'Escolha qual desfecho você deseja prever:',
    outcomeDesc: {
      nic2: 'Lesão de alto grau (NIC2 ou pior)',
      nic3: 'Lesão de alto grau (NIC3 ou pior)',
    },
    open: '▶ Abrir Calculadora {outcome}',
  },
  recurrence: {
    title: '🟠 Risco de Persistência / Recidiva Pós-Tratamento',
    pageTitle: 'Risco de Persistência / Recidiva Pós-Tratamento',
    status: '🚧 Em desenvolvimento',
    message:
      'Esta calculadora ainda está sendo construída a partir da base de pacientes com seguimento pós-tratamento. Assim que o modelo estiver validado, ele será disponibilizado aqui.',
  },
  calc: {
    header: 'Calculadora {outcome}',
    subtitle:
      'Calculadora de risco para previsão de {outcome} entre mulheres atendidas em ambulatório de colposcopia, considerando variáveis clínicas e laboratoriais.',
    clinicalData: 'Dados Clínicos',
    age: 'Idade',
    parity: 'Paridade',
    cytology: 'Citologia',
    cytologyOptions: {
      NEGATIVE: 'Negativo',
      'ASC-US': 'ASC-US',
      LSIL: 'LSIL',
      'ASC-H': 'ASC-H',
      HSIL: 'HSIL',
      AGC: 'AGC',
    },
    smoking: 'Tabagismo',
    menopause: 'Menopausa',
    contraceptive: 'Usa contraceptivo?',
    yes: 'Sim',
    no: 'Não',
    genotyping: 'Genotipagem de HPV',
    mode: 'Genotipagem',
    modeExtended: 'Estendida',
    modePartial: 'Parcial (16/18)',
    hpvPositive: 'Canais de HPV positivos',
    partialOthers: 'Outros HPVs (não 16/18)',
    result: 'Resultado da Predição',
    estimatedRisk: 'Risco Estimado de {outcome}',
    classification: 'Classificação de Risco',
    scale: 'Escala de Risco',
    interpretation: 'Risco Estimado — Interpretação',
    high: 'ALTO RISCO ({outcome})',
    low: 'BAIXO RISCO ({outcome})',
    above: 'Probabilidade acima do ponto de corte do modelo.',
    below: 'Probabilidade abaixo do ponto de corte do modelo.',
    cutoff: 'Ponto de corte',
    scaleLabel: 'Escala de 0 a 100%: paciente em {value}, ponto de corte em {cutoff}',
    invalid: 'Preencha idade e paridade com números iguais ou maiores que zero para ver o resultado.',
    invalidAge: 'Informe a idade em anos (número igual ou maior que zero).',
    invalidParity: 'Informe a paridade (número igual ou maior que zero).',
    outOfRange:
      'Atenção: {field} fora da faixa usada no desenvolvimento do modelo ({min} a {max}). O resultado é uma extrapolação.',
    fieldAge: 'idade',
    fieldParity: 'paridade',
    privacy: 'Os dados digitados ficam apenas neste navegador: não são enviados nem salvos.',
  },
  tabs: {
    label: 'Seções da calculadora {outcome}',
    openOriginal: 'Abrir a figura em tamanho original (PNG)',
    figureAlt: {
      Tabela_Risco_HPV: 'Tabela de risco HPV do {outcome}',
      Nomograma_Modelo_B: 'Nomograma do modelo estendido do {outcome}',
      Curva_Calibracao: 'Curva de calibração do {outcome}',
      Decision_Curve: 'Curva de decisão do {outcome}',
    },
  },
  about: {
    title: 'Calculadora de Risco {outcome}',
    model: 'Modelo',
    pipeline: 'Pipeline',
    outputs: 'Saídas',
    output1: 'Risco estimado de {outcome}',
    output2: 'Classificação de Risco',
    output3: 'Nomograma',
    output4: 'Calibração',
    output5: 'Análise da Curva de Decisão',
  },
  disclaimer:
    '⚠️ **Aviso legal:** os riscos apresentados foram calculados a partir de uma população restrita, atendida em serviços de referência em colposcopia, e podem não ser generalizáveis a outras populações. Esta ferramenta é um instrumento de apoio à decisão clínica e **não substitui a avaliação médica**, **não constituindo diagnóstico**.',
  footer: {
    version: 'Modelos do pipeline v{version}',
    published: 'Publicado em {date}',
  },
};
