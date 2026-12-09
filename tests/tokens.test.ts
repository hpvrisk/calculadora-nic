// Tokens de design: contraste mínimo dos pares de texto/fundo e ausência de cores soltas fora de
// src/styles/tokens.css.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '..');
const tokensCss = readFileSync(join(root, 'src/styles/tokens.css'), 'utf8');

function token(name: string): string {
  const match = tokensCss.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})\\s*;`));
  if (!match) throw new Error(`token --${name} sem cor hexadecimal em tokens.css`);
  return match[1]!;
}

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [
    number,
    number,
    number,
  ];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** Pares de texto (primeiro) sobre fundo (segundo) usados nas telas. */
const PAIRS: [string, string][] = [
  ['ink', 'bg'],
  ['ink', 'surface'],
  ['ink-2', 'surface'],
  ['ink-2', 'bg'],
  ['ink-3', 'surface'],
  ['ink-3', 'bg'],
  ['nic2', 'surface'],
  ['nic2', 'bg'],
  ['nic2', 'nic2-soft'],
  ['nic3', 'bg'],
  ['nic3', 'surface'],
  ['nic3-strong', 'nic3-soft'],
  ['nic3-strong', 'bg'],
  ['ink', 'nic2-soft'],
  ['ink', 'nic3-soft'],
  ['ink-2', 'nic2-soft'],
  ['ink-2', 'nic3-soft'],
  ['on-ink', 'nic2'],
  ['on-ink', 'nic3'],
  ['warn-ink', 'warn-bg'],
  ['error', 'surface'],
  ['band-low-ink', 'band-low-bg'],
  ['band-mid-ink', 'band-mid-bg'],
  ['band-high-ink', 'band-high-bg'],
  ['band-vhigh-ink', 'band-vhigh-bg'],
];

describe('tokens de design', () => {
  it.each(PAIRS)('--%s sobre --%s tem contraste >= 4,5:1', (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5);
  });

  it('NIC2+ e NIC3+ têm as cores da identidade', () => {
    expect(token('nic2').toLowerCase()).toBe('#2c62bc');
    expect(token('nic3').toLowerCase()).toBe('#d23363');
  });

  it('painel de resultado: fundos pedidos pelo hospital', () => {
    expect(token('nic2-soft').toLowerCase()).toBe('#eff2ff');
    expect(token('nic3-soft').toLowerCase()).toBe('#ffeaf0');
  });

  it.each(['nic2-soft', 'nic3-soft'])('contorno, marcador e linha de corte têm contraste >= 3:1 sobre --%s', (bg) => {
    for (const name of ['ink', 'ink-3']) expect(contrast(token(name), token(bg))).toBeGreaterThanOrEqual(3);
  });

  it('nenhum CSS ou componente fora de tokens.css usa cor hexadecimal solta', () => {
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) {
          if (name !== 'generated') walk(path);
          continue;
        }
        if (!/\.(css|astro|tsx)$/.test(name) || path.endsWith('tokens.css')) continue;
        const text = readFileSync(path, 'utf8');
        for (const m of text.matchAll(/#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?\b(?![\w-])/g)) {
          // Âncoras (href="#conteudo") vêm depois de aspas; cores vêm depois de espaço, ':', '(' ou ','.
          const before = text[m.index! - 1] ?? '';
          if (/[\s:(,]/.test(before)) offenders.push(`${path}: ${m[0]}`);
        }
      }
    };
    walk(join(root, 'src'));
    expect(offenders).toEqual([]);
  });
});
