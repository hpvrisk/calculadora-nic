import type { Dictionary } from './dictionary.ts';

// Textos em inglês: os do app de referência v2.3, com o desfecho escrito CIN2+/CIN3+
// (o app usa NIC2+/NIC3+ também em inglês).
export const en: Dictionary = {
  meta: {
    siteTitle: 'Cervical Cancer Risk Calculator',
    siteDescription:
      'Risk calculator for predicting CIN2+/CIN3+ among women seen at a colposcopy outpatient clinic, based on clinical and laboratory variables.',
  },
  nav: {
    back: '← Back',
    switchTo: 'Português',
    switchToLabel: 'View this screen in Portuguese',
    skipToContent: 'Skip to content',
  },
  outcome: {
    nic2: 'CIN2+',
    nic3: 'CIN3+',
  },
  top: {
    title: '🧬 Cervical Cancer Risk Calculator',
    subtitle: 'Choose which risk assessment you would like to perform.',
    diagnosticButton: '▶ Diagnostic Risk (CIN2+ / CIN3+)',
    diagnosticDesc: 'Prediction of high-grade lesion (CIN2+ or CIN3+) in women seen at a colposcopy outpatient clinic.',
    recurrenceButton: '▶ Post-Treatment Persistence / Recurrence Risk',
    recurrenceDesc: 'Prediction of lesion persistence or recurrence after treatment (under development).',
  },
  diagnostic: {
    pageTitle: 'Diagnostic Risk (CIN2+ / CIN3+)',
    subtitle:
      'Risk calculator for predicting CIN2+/CIN3+ among women seen at a colposcopy outpatient clinic, based on clinical and laboratory variables.',
    choose: 'Choose which endpoint you want to predict:',
    outcomeDesc: {
      nic2: 'High-grade lesion (CIN2 or worse)',
      nic3: 'High-grade lesion (CIN3 or worse)',
    },
    open: '▶ Open {outcome} Calculator',
  },
  recurrence: {
    title: '🟠 Post-Treatment Persistence / Recurrence Risk',
    pageTitle: 'Post-Treatment Persistence / Recurrence Risk',
    status: '🚧 Under development',
    message:
      'This calculator is still being built from the post-treatment follow-up patient cohort. Once the model is validated, it will be made available here.',
  },
  calc: {
    header: '{outcome} Calculator',
    subtitle:
      'Risk calculator for predicting {outcome} among women seen at a colposcopy outpatient clinic, based on clinical and laboratory variables.',
    clinicalData: 'Clinical Data',
    age: 'Age',
    parity: 'Parity',
    cytology: 'Cytology',
    cytologyOptions: {
      NEGATIVE: 'Negative',
      'ASC-US': 'ASC-US',
      LSIL: 'LSIL',
      'ASC-H': 'ASC-H',
      HSIL: 'HSIL',
      AGC: 'AGC',
    },
    smoking: 'Smoking',
    menopause: 'Menopause',
    contraceptive: 'Uses contraceptive?',
    yes: 'Yes',
    no: 'No',
    genotyping: 'HPV Genotyping',
    mode: 'Genotyping',
    modeExtended: 'Extended',
    modePartial: 'Partial (16/18)',
    hpvPositive: 'Positive HPV channels',
    partialOthers: 'Other HPVs (not 16/18)',
    result: 'Prediction Result',
    estimatedRisk: 'Estimated {outcome} Risk',
    classification: 'Risk Classification',
    scale: 'Risk Scale',
    interpretation: 'Estimated Risk — Interpretation',
    high: 'HIGH RISK ({outcome})',
    low: 'LOW RISK ({outcome})',
    above: 'Probability above the model cutoff.',
    below: 'Probability below the model cutoff.',
    cutoff: 'Cutoff',
    scaleLabel: 'Scale from 0 to 100%: patient at {value}, cutoff at {cutoff}',
    invalid: 'Enter age and parity as numbers equal to or greater than zero to see the result.',
    invalidAge: 'Enter the age in years (a number equal to or greater than zero).',
    invalidParity: 'Enter the parity (a number equal to or greater than zero).',
    outOfRange:
      'Warning: {field} outside the range used to develop the model ({min} to {max}). The result is an extrapolation.',
    fieldAge: 'age',
    fieldParity: 'parity',
    privacy: 'The data you enter stays in this browser: it is not sent or stored.',
  },
  tabs: {
    label: '{outcome} calculator sections',
    openOriginal: 'Open the figure at full size (PNG)',
    figureAlt: {
      Tabela_Risco_HPV: '{outcome} HPV risk table',
      Nomograma_Modelo_B: '{outcome} extended model nomogram',
      Curva_Calibracao: '{outcome} calibration curve',
      Decision_Curve: '{outcome} decision curve',
    },
  },
  about: {
    title: '{outcome} Risk Calculator',
    model: 'Model',
    pipeline: 'Pipeline',
    outputs: 'Outputs',
    output1: 'Estimated {outcome} risk',
    output2: 'Risk Classification',
    output3: 'Nomogram',
    output4: 'Calibration',
    output5: 'Decision Curve Analysis',
  },
  disclaimer:
    '⚠️ **Legal notice:** the risks shown were calculated from a restricted population seen at referral colposcopy services and may not be generalizable to other populations. This tool is a clinical decision-support instrument and **does not replace medical evaluation**; it **does not constitute a diagnosis**.',
  footer: {
    version: 'Pipeline models v{version}',
    published: 'Published on {date}',
  },
};
