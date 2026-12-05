// Ilha interativa da calculadora. Todo o cálculo acontece aqui, no navegador: nada é enviado,
// registrado ou guardado (sem localStorage, cookies ou parâmetros na URL).
import { useMemo, useState } from 'preact/hooks';
import type { Dictionary } from '../../i18n/dictionary';
import { fill, formatProbability } from '../../i18n/format';
import type { Locale } from '../../i18n/routes';
import { BAND_LOWER_BOUND, BANDS, readingBand, type Band } from '../../lib/bands';
import type { ModelSet, Outcome } from '../../lib/model-types';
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
  /** Cada página de calculadora tem um desfecho fixo; o seletor de desfecho troca de página. */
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

  const band = result ? readingBand(result.probability * 100) : null;
  const position = result ? (result.classification === 'HIGH' ? d.above : d.below) : '';
  const partial = form.mode === 'partial';

  return (
    <div class="calc">
      <div class="calc-grid">
        <form class="calc-form card" onSubmit={(e) => e.preventDefault()} noValidate>
          <fieldset class="group">
            <legend>{partial ? d.genotypingPartial : d.genotypingExtended}</legend>
            {partial ? (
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
            ) : (
              <>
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
                <p class="note group-note" data-probe-note>
                  {d.probeNote}
                </p>
              </>
            )}
            <label class="mode-switch" for="genotipagem-parcial">
              <input
                id="genotipagem-parcial"
                type="checkbox"
                checked={partial}
                onChange={(e) => update('mode', (e.currentTarget as HTMLInputElement).checked ? 'partial' : 'extended')}
              />
              <span>{d.noExtended}</span>
            </label>
          </fieldset>

          <fieldset class="group">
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

          <div class="form-actions">
            <button type="button" class="button" onClick={() => setForm(INITIAL_FORM)} data-clear>
              {d.clear}
            </button>
          </div>
        </form>

        <section class="calc-result" id="resultado" aria-labelledby="resultado-titulo">
          <h2 id="resultado-titulo" class="result-label">
            {fill(d.resultLabel, { outcome: label })}
          </h2>
          <div aria-live="polite" aria-atomic="true">
            {result && band ? (
              <ResultView result={result} band={band} position={position} {...props} age={age} parity={parity} />
            ) : (
              <p class="result-invalid" data-result-invalid>
                {d.invalid}
              </p>
            )}
          </div>
        </section>
      </div>

      <a class="sticky-summary" href="#resultado" data-sticky-summary data-class={result?.classification ?? 'NONE'}>
        {result && band ? (
          <>
            <span class="sticky-value">{formatProbability(locale, result.probability)}</span>
            <span class="sticky-class">
              {d.bands[band]} · {position}
            </span>
          </>
        ) : (
          <span class="sticky-class">{d.invalid}</span>
        )}
      </a>

      <p class="privacy note" data-privacy>
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <rect x="5" y="10.5" width="14" height="10" rx="2" />
          <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
        </svg>
        {d.privacy}
      </p>
    </div>
  );
}

const pct = (v: number) => Math.min(100, Math.max(0, v));

/** Início e fim (%) de cada faixa na barra. */
const bandSpan = (index: number): [number, number] => {
  const from = BAND_LOWER_BOUND[BANDS[index]!];
  const next = BANDS[index + 1];
  return [from, next ? BAND_LOWER_BOUND[next] : 100];
};

function ResultView(
  props: CalculatorProps & { result: RiskResult; band: Band; position: string; age: FieldCheck; parity: FieldCheck },
) {
  const { result, band, position, locale, dict: d } = props;
  const value = formatProbability(locale, result.probability);
  const cutoff = formatProbability(locale, result.cutoff);
  const high = result.classification === 'HIGH';
  const markerAt = pct(result.probability * 100);
  const cutoffAt = pct(result.cutoff * 100);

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

  return (
    <div class="result" data-classification={result.classification} data-band={band}>
      <p class="result-value" data-probability>
        {value}
      </p>

      <div
        class="scale"
        role="img"
        aria-label={fill(d.scaleLabel, { value, band: d.bands[band], position, cutoff })}
        data-scale
      >
        <div class="scale-track">
          {BANDS.map((b, i) => {
            const [from, to] = bandSpan(i);
            return (
              <span
                class={`scale-band band-${b}${b === band ? ' is-current' : ''}`}
                style={{ left: `${from}%`, width: `${to - from}%` }}
                data-band-segment={b}
              />
            );
          })}
          <span class="scale-cutoff" style={{ left: `${cutoffAt}%` }} data-cutoff-mark />
          <span class={`scale-marker ${high ? 'is-high' : 'is-low'}`} style={{ left: `${markerAt}%` }} data-marker />
        </div>
        <div class="scale-labels" aria-hidden="true">
          {BANDS.map((b, i) => {
            const [from, to] = bandSpan(i);
            return (
              <span class={b === band ? 'is-current' : undefined} style={{ left: `${from}%`, width: `${to - from}%` }}>
                {d.bands[b]}
              </span>
            );
          })}
        </div>
        <div class="scale-cutoff-label" aria-hidden="true" style={{ left: `${cutoffAt}%` }}>
          {d.cutoff} {cutoff}
        </div>
      </div>

      <p class="result-band" data-band-text>
        {d.bandLabel}: <strong>{d.bands[band]}</strong> ·{' '}
        <span class="result-position" data-position>
          <span aria-hidden="true">{high ? '▲ ' : '▼ '}</span>
          {position}
        </span>
        .
      </p>
      <p class="result-cutoff" data-cutoff>
        {d.cutoff}: {cutoff}
      </p>
      <p class="result-interpret" data-interpretation>
        {d.interpret}
      </p>
      <p class="result-bands-note" data-bands-note>
        {d.bandsNote}
      </p>

      {warnings.map((w) => (
        <p class="warning" role="note" data-warning>
          {w}
        </p>
      ))}
    </div>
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
