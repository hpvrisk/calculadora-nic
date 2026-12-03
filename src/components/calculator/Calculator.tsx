// Ilha interativa da calculadora. Todo o cálculo acontece aqui, no navegador: nada é enviado,
// registrado ou guardado (sem localStorage, cookies ou parâmetros na URL).
import { useMemo, useState } from 'preact/hooks';
import type { Dictionary } from '../../i18n/dictionary';
import { fill, formatProbability } from '../../i18n/format';
import type { Locale } from '../../i18n/routes';
import type { Mode, ModelSet, Outcome } from '../../lib/model-types';
import {
  calculateRisk,
  CYTOLOGY_OPTIONS,
  DEFAULT_INPUT,
  EXTENDED_CHANNELS,
  type Cytology,
  type ExtendedChannel,
  type PartialChannel,
  type PatientInput,
  type RiskResult,
} from '../../lib/risk';
import { checkField, COHORT_RANGE, type FieldCheck, type NumericField } from '../../lib/validation';

export type CalculatorProps = {
  locale: Locale;
  /** Cada página de calculadora tem um desfecho fixo, como no app de referência. */
  outcome: Outcome;
  models: ModelSet;
  dict: Dictionary['calc'];
  /** Nome do desfecho no idioma da página ("NIC2+" ou "CIN2+"). */
  outcomeLabel: string;
};

type FormState = Omit<PatientInput, 'age' | 'parity'> & { ageText: string; parityText: string };

const INITIAL_FORM: FormState = {
  ...DEFAULT_INPUT,
  ageText: String(DEFAULT_INPUT.age),
  parityText: String(DEFAULT_INPUT.parity),
};

const CHANNEL_LABELS: Record<ExtendedChannel, string> = {
  HPV16: 'HPV16',
  HPV18: 'HPV18',
  HPV31: 'HPV31',
  HPV45: 'HPV45',
  HPV51: 'HPV51',
  HPV52: 'HPV52',
  HPV33_58: 'HPV33/58',
  HPV56_59_66: 'HPV56/59/66',
  HPV35_39_68: 'HPV35/39/68',
};

export default function Calculator(props: CalculatorProps) {
  const { locale, dict: d, outcomeLabel: label, outcome } = props;
  const [form, setForm] = useState<FormState>(INITIAL_FORM);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));
  const toggleExtended = (channel: ExtendedChannel) =>
    setForm((f) => ({ ...f, extended: { ...f.extended, [channel]: !f.extended[channel] } }));
  const togglePartial = (channel: PartialChannel) =>
    setForm((f) => ({ ...f, partial: { ...f.partial, [channel]: !f.partial[channel] } }));

  const age = checkField('age', form.ageText);
  const parity = checkField('parity', form.parityText);

  const result = useMemo<RiskResult | null>(() => {
    if (age.status === 'invalid' || parity.status === 'invalid') return null;
    const { ageText: _a, parityText: _p, ...rest } = form;
    return calculateRisk(props.models, outcome, { ...rest, age: age.value, parity: parity.value });
  }, [form, outcome, props.models, age, parity]);

  const classText = result ? fill(result.classification === 'HIGH' ? d.high : d.low, { outcome: label }) : '';

  return (
    <div class="calc" data-outcome={outcome}>
      <div class="calc-grid">
        <form class="calc-form" onSubmit={(e) => e.preventDefault()} noValidate>
          <fieldset class="card">
            <legend>{d.clinicalData}</legend>
            <div class="field-row">
              <NumberField
                id="idade"
                label={d.age}
                value={form.ageText}
                check={age}
                invalidText={d.invalidAge}
                onInput={(v) => update('ageText', v)}
              />
              <NumberField
                id="paridade"
                label={d.parity}
                value={form.parityText}
                check={parity}
                invalidText={d.invalidParity}
                onInput={(v) => update('parityText', v)}
              />
            </div>

            <label class="field" for="citologia">
              <span class="field-label">{d.cytology}</span>
              <select
                id="citologia"
                value={form.cytology}
                onChange={(e) => update('cytology', (e.currentTarget as HTMLSelectElement).value as Cytology)}
              >
                {CYTOLOGY_OPTIONS.map((c) => (
                  <option value={c}>{d.cytologyOptions[c]}</option>
                ))}
              </select>
            </label>

            <div class="toggles">
              <Toggle id="tabagismo" label={d.smoking} checked={form.smoking} onChange={(v) => update('smoking', v)} />
              <Toggle id="menopausa" label={d.menopause} checked={form.menopause} onChange={(v) => update('menopause', v)} />
            </div>

            <fieldset class="segmented" role="radiogroup">
              <legend>{d.contraceptive}</legend>
              <Segment
                name="contraceptivo"
                value="sim"
                label={d.yes}
                checked={form.usesContraceptive}
                onSelect={() => update('usesContraceptive', true)}
              />
              <Segment
                name="contraceptivo"
                value="nao"
                label={d.no}
                checked={!form.usesContraceptive}
                onSelect={() => update('usesContraceptive', false)}
              />
            </fieldset>
          </fieldset>

          <fieldset class="card">
            <legend>{d.genotyping}</legend>
            <fieldset class="segmented" role="radiogroup">
              <legend>{d.mode}</legend>
              {(['extended', 'partial'] as Mode[]).map((m) => (
                <Segment
                  name="genotipagem"
                  value={m}
                  label={m === 'extended' ? d.modeExtended : d.modePartial}
                  checked={form.mode === m}
                  onSelect={() => update('mode', m)}
                />
              ))}
            </fieldset>

            <fieldset class="channels">
              <legend class="sr-only">{d.hpvPositive}</legend>
              {form.mode === 'extended' ? (
                <div class="chip-grid" data-mode="extended">
                  {EXTENDED_CHANNELS.map((c) => (
                    <Chip
                      id={`hpv-${c}`}
                      label={CHANNEL_LABELS[c]}
                      checked={form.extended[c]}
                      onChange={() => toggleExtended(c)}
                    />
                  ))}
                </div>
              ) : (
                <div class="chip-grid" data-mode="partial">
                  <Chip id="hpvp-16" label="HPV16" checked={form.partial.HPV16} onChange={() => togglePartial('HPV16')} />
                  <Chip id="hpvp-18" label="HPV18" checked={form.partial.HPV18} onChange={() => togglePartial('HPV18')} />
                  <Chip
                    id="hpvp-outros"
                    label={d.partialOthers}
                    checked={form.partial.OTHERS}
                    onChange={() => togglePartial('OTHERS')}
                    wide
                  />
                </div>
              )}
            </fieldset>
          </fieldset>
        </form>

        <section class="calc-result card" id="resultado" aria-labelledby="resultado-titulo">
          <h2 id="resultado-titulo">{d.result}</h2>
          <div aria-live="polite" aria-atomic="true">
            {result ? (
              <ResultView result={result} {...props} age={age} parity={parity} />
            ) : (
              <p class="result-invalid" data-result-invalid>
                {d.invalid}
              </p>
            )}
          </div>
        </section>
      </div>

      <a class="sticky-summary" href="#resultado" data-sticky-summary data-class={result?.classification ?? 'NONE'}>
        {result ? (
          <>
            <span class="sticky-value">{formatProbability(locale, result.probability)}</span>
            <span class="sticky-class">
              <span aria-hidden="true">{result.classification === 'HIGH' ? '▲ ' : '▼ '}</span>
              {classText}
            </span>
          </>
        ) : (
          <span class="sticky-class">{d.invalid}</span>
        )}
      </a>

      <p class="privacy note" data-privacy>
        <span aria-hidden="true">🔒 </span>
        {d.privacy}
      </p>
    </div>
  );
}

function ResultView(props: CalculatorProps & { result: RiskResult; age: FieldCheck; parity: FieldCheck }) {
  const { result, locale, dict: d, outcomeLabel: label } = props;
  const value = formatProbability(locale, result.probability);
  const cutoff = formatProbability(locale, result.cutoff);
  const high = result.classification === 'HIGH';
  const position = Math.min(100, Math.max(0, result.probability * 100));
  const cutoffPosition = result.cutoff * 100;

  const warnings: string[] = [];
  for (const [field, check] of [
    ['age', props.age],
    ['parity', props.parity],
  ] as [NumericField, FieldCheck][]) {
    if (check.status === 'out-of-range') {
      warnings.push(
        fill(d.outOfRange, {
          field: field === 'age' ? d.fieldAge : d.fieldParity,
          min: COHORT_RANGE[field].min,
          max: COHORT_RANGE[field].max,
        }),
      );
    }
  }

  // Os 4 itens do resultado do app de referência, com os mesmos rótulos.
  return (
    <dl class="result" data-classification={result.classification}>
      <div class="result-item">
        <dt>{fill(d.estimatedRisk, { outcome: label })}</dt>
        <dd class="result-value" data-probability>
          {value}
        </dd>
      </div>

      <div class="result-item">
        <dt>{d.classification}</dt>
        <dd>
          <span class={`badge ${high ? 'badge-high' : 'badge-low'}`} data-badge>
            <span aria-hidden="true">{high ? '▲' : '▼'}</span> {fill(high ? d.high : d.low, { outcome: label })}
          </span>
        </dd>
      </div>

      <div class="result-item">
        <dt>{d.scale}</dt>
        <dd>
          <div class="scale" role="img" aria-label={fill(d.scaleLabel, { value, cutoff })}>
            <div class="scale-track" style={{ '--cut': `${cutoffPosition}%` }}>
              <span class="scale-cutoff" style={{ left: `${cutoffPosition}%` }} />
              <span class={`scale-marker ${high ? 'is-high' : 'is-low'}`} style={{ left: `${position}%` }} />
            </div>
            <div class="scale-axis" aria-hidden="true">
              <span>0%</span>
              <span class="scale-cutoff-label" style={{ left: `${cutoffPosition}%` }}>
                {d.cutoff} {cutoff}
              </span>
              <span>100%</span>
            </div>
          </div>
          <p class="note" data-cutoff>
            {d.cutoff}: {cutoff}
          </p>
        </dd>
      </div>

      <div class="result-item">
        <dt>{d.interpretation}</dt>
        <dd data-interpretation>{high ? d.above : d.below}</dd>
      </div>

      {warnings.map((w) => (
        <p class="warning" role="note" data-warning>
          {w}
        </p>
      ))}
    </dl>
  );
}

function NumberField(props: {
  id: string;
  label: string;
  value: string;
  check: FieldCheck;
  invalidText: string;
  onInput: (value: string) => void;
}) {
  const invalid = props.check.status === 'invalid';
  return (
    <label class="field" for={props.id}>
      <span class="field-label">{props.label}</span>
      <input
        id={props.id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={props.value}
        aria-invalid={invalid}
        aria-describedby={invalid ? `${props.id}-erro` : undefined}
        onInput={(e) => props.onInput((e.currentTarget as HTMLInputElement).value)}
      />
      {invalid && (
        <span class="field-error" id={`${props.id}-erro`}>
          {props.invalidText}
        </span>
      )}
    </label>
  );
}

function Toggle(props: { id: string; label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label class="toggle" for={props.id}>
      <input
        id={props.id}
        type="checkbox"
        checked={props.checked}
        onChange={(e) => props.onChange((e.currentTarget as HTMLInputElement).checked)}
      />
      <span>{props.label}</span>
    </label>
  );
}

function Chip(props: { id: string; label: string; checked: boolean; onChange: () => void; wide?: boolean }) {
  return (
    <label class={`chip${props.wide ? ' chip-wide' : ''}`} for={props.id}>
      <input id={props.id} type="checkbox" checked={props.checked} onChange={props.onChange} />
      <span>{withBreakHint(props.label)}</span>
    </label>
  );
}

/** "HPV56/59/66" só pode quebrar depois da primeira barra ("HPV56/" + "59/66"), nunca no meio do número. */
function withBreakHint(label: string) {
  const slash = label.indexOf('/');
  if (slash < 0) return label;
  return (
    <>
      {label.slice(0, slash + 1)}
      <wbr />
      {label.slice(slash + 1)}
    </>
  );
}

function Segment(props: { name: string; value: string; label: string; checked: boolean; onSelect: () => void }) {
  const id = `${props.name}-${props.value}`;
  return (
    <label class="segment" for={id}>
      <input id={id} type="radio" name={props.name} value={props.value} checked={props.checked} onChange={props.onSelect} />
      <span>{props.label}</span>
    </label>
  );
}
